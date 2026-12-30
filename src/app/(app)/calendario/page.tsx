import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { hoyParaguay, inicioSemana, sumarDias, sumarMeses, rangoGrillaMes, diasEntre } from "@/lib/calculo/fechas";
import { ETIQUETA_TIPO, ETIQUETA_ESTADO, ESTILO_ESTADO } from "@/app/(app)/clientes/[id]/servicios-section";
import { BotonEliminarServicio } from "@/components/boton-eliminar-servicio";
import type { Database } from "@/lib/supabase/types";

type Vista = "mensual" | "semanal" | "diario";
const VISTAS: Vista[] = ["mensual", "semanal", "diario"];
const ETIQUETA_VISTA: Record<Vista, string> = { mensual: "Mensual", semanal: "Semanal", diario: "Diario" };

type EstadoServicio = Database["public"]["Tables"]["servicios"]["Row"]["estado"];
type TipoServicio = Database["public"]["Tables"]["servicios"]["Row"]["tipo"];

interface TrabajoFila {
  id: string;
  fecha: string;
  tipo: TipoServicio;
  estado: EstadoServicio;
  descripcion: string | null;
  cliente_id: string;
}

const NOMBRES_DIA = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

function colorPunto(estado: EstadoServicio): string {
  return estado === "completado" ? "bg-green-500" : "bg-slate-400";
}

function formatearFechaLarga(fechaIso: string): string {
  return new Date(`${fechaIso}T00:00:00`).toLocaleDateString("es-PY", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

export default async function PaginaCalendario({
  searchParams,
}: {
  searchParams: Promise<{ vista?: string; fecha?: string }>;
}) {
  const { vista: vistaParam, fecha: fechaParam } = await searchParams;
  const vista = VISTAS.find((v) => v === vistaParam) ?? "mensual";
  const hoy = hoyParaguay();
  const fecha = fechaParam && /^\d{4}-\d{2}-\d{2}$/.test(fechaParam) ? fechaParam : hoy;

  const { desde, hasta } =
    vista === "mensual"
      ? rangoGrillaMes(fecha)
      : vista === "semanal"
        ? { desde: inicioSemana(fecha), hasta: sumarDias(inicioSemana(fecha), 6) }
        : { desde: fecha, hasta: fecha };

  const supabase = await createClient();
  const { data: trabajos } = await supabase
    .from("servicios")
    .select("id, fecha, tipo, estado, descripcion, cliente_id")
    .gte("fecha", desde)
    .lte("fecha", hasta)
    .order("fecha");

  const idsCliente = [...new Set((trabajos ?? []).map((t) => t.cliente_id))];
  const { data: clientes } =
    idsCliente.length > 0
      ? await supabase.from("clientes").select("id, nombre").in("id", idsCliente)
      : { data: [] };
  const nombreCliente = new Map((clientes ?? []).map((c) => [c.id, c.nombre]));

  const porDia = new Map<string, TrabajoFila[]>();
  for (const t of trabajos ?? []) {
    const lista = porDia.get(t.fecha) ?? [];
    lista.push(t);
    porDia.set(t.fecha, lista);
  }

  return (
    <div className="mx-auto max-w-3xl p-4 md:p-6">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-bold text-marino">Calendario</h1>
        <div className="flex gap-2">
          {VISTAS.map((v) => (
            <EnlaceVista key={v} vista={v} vistaActual={vista} fecha={fecha}>
              {ETIQUETA_VISTA[v]}
            </EnlaceVista>
          ))}
        </div>
      </div>

      <Navegacion vista={vista} fecha={fecha} hoy={hoy} />

      <div className="mt-4 flex items-center gap-4 text-xs text-texto-secundario">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-green-500" /> Realizado
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-400" /> Pendiente
        </span>
      </div>

      {vista === "diario" ? (
        <VistaDiaria trabajos={porDia.get(fecha) ?? []} nombreCliente={nombreCliente} />
      ) : (
        <VistaGrilla
          dias={diasEntre(desde, hasta)}
          mesDeReferencia={vista === "mensual" ? fecha.slice(0, 7) : null}
          porDia={porDia}
          nombreCliente={nombreCliente}
          compacto={vista === "mensual"}
        />
      )}
    </div>
  );
}

function Navegacion({ vista, fecha, hoy }: { vista: Vista; fecha: string; hoy: string }) {
  const anterior =
    vista === "mensual" ? sumarMeses(fecha, -1) : vista === "semanal" ? sumarDias(fecha, -7) : sumarDias(fecha, -1);
  const siguiente =
    vista === "mensual" ? sumarMeses(fecha, 1) : vista === "semanal" ? sumarDias(fecha, 7) : sumarDias(fecha, 1);

  const titulo =
    vista === "diario"
      ? formatearFechaLarga(fecha)
      : vista === "semanal"
        ? `Semana del ${new Date(`${inicioSemana(fecha)}T00:00:00`).toLocaleDateString("es-PY", { day: "numeric", month: "short" })}`
        : new Date(`${fecha}T00:00:00`).toLocaleDateString("es-PY", { month: "long", year: "numeric" });

  return (
    <div className="mt-3 flex items-center justify-between gap-2">
      <Link
        href={`/calendario?vista=${vista}&fecha=${anterior}`}
        className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-marino hover:bg-slate-100"
        aria-label="Anterior"
      >
        ←
      </Link>
      <div className="flex items-center gap-2">
        <span className="text-sm font-semibold capitalize text-marino">{titulo}</span>
        {fecha !== hoy && (
          <Link
            href={`/calendario?vista=${vista}&fecha=${hoy}`}
            className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-marino hover:bg-slate-200"
          >
            Hoy
          </Link>
        )}
      </div>
      <Link
        href={`/calendario?vista=${vista}&fecha=${siguiente}`}
        className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-marino hover:bg-slate-100"
        aria-label="Siguiente"
      >
        →
      </Link>
    </div>
  );
}

function EnlaceVista({
  vista,
  vistaActual,
  fecha,
  children,
}: {
  vista: Vista;
  vistaActual: Vista;
  fecha: string;
  children: string;
}) {
  const activa = vista === vistaActual;
  return (
    <Link
      href={`/calendario?vista=${vista}&fecha=${fecha}`}
      className={`flex min-h-[44px] items-center rounded-full px-3 text-sm font-medium ${
        activa ? "bg-marino text-white" : "bg-white text-texto-secundario"
      }`}
    >
      {children}
    </Link>
  );
}

function VistaGrilla({
  dias,
  mesDeReferencia,
  porDia,
  nombreCliente,
  compacto,
}: {
  dias: string[];
  mesDeReferencia: string | null;
  porDia: Map<string, TrabajoFila[]>;
  nombreCliente: Map<string, string>;
  compacto: boolean;
}) {
  return (
    <div className="mt-3">
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-texto-secundario">
        {NOMBRES_DIA.map((n) => (
          <span key={n}>{n}</span>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {dias.map((dia) => {
          const trabajosDia = porDia.get(dia) ?? [];
          const fueraDeMes = mesDeReferencia !== null && !dia.startsWith(mesDeReferencia);
          const maximoVisible = compacto ? 2 : trabajosDia.length;
          return (
            <Link
              key={dia}
              href={`/calendario?vista=diario&fecha=${dia}`}
              className={`min-h-[64px] rounded-lg border border-slate-200 p-1 text-left ${
                fueraDeMes ? "bg-slate-50 opacity-50" : "bg-white"
              } hover:border-marino/40`}
            >
              <span className="text-[11px] font-medium text-marino">{Number(dia.slice(8, 10))}</span>
              <div className="mt-0.5 space-y-0.5">
                {trabajosDia.slice(0, maximoVisible).map((t) => (
                  <div key={t.id} className="flex items-center gap-1 truncate text-[10px] text-texto-secundario">
                    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${colorPunto(t.estado)}`} />
                    <span className="truncate">{nombreCliente.get(t.cliente_id) ?? "Cliente"}</span>
                  </div>
                ))}
                {compacto && trabajosDia.length > maximoVisible && (
                  <p className="text-[10px] text-texto-secundario">+{trabajosDia.length - maximoVisible} más</p>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function VistaDiaria({
  trabajos,
  nombreCliente,
}: {
  trabajos: TrabajoFila[];
  nombreCliente: Map<string, string>;
}) {
  if (trabajos.length === 0) {
    return <p className="mt-6 py-12 text-center text-sm text-texto-secundario">No hay trabajos este día.</p>;
  }
  return (
    <ul className="mt-3 space-y-2">
      {trabajos.map((t) => (
        <li key={t.id} className="flex items-center gap-1 overflow-hidden rounded-xl bg-white shadow-sm">
          <Link
            href={`/clientes/${t.cliente_id}/servicios`}
            className="flex min-w-0 flex-1 items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50"
          >
            <div className="min-w-0">
              <p className="truncate font-medium text-marino">
                {nombreCliente.get(t.cliente_id) ?? "Cliente"} · {ETIQUETA_TIPO[t.tipo]}
              </p>
              {t.descripcion && <p className="truncate text-xs text-texto-secundario">{t.descripcion}</p>}
            </div>
            <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${ESTILO_ESTADO[t.estado]}`}>
              {ETIQUETA_ESTADO[t.estado]}
            </span>
          </Link>
          <BotonEliminarServicio servicioId={t.id} />
        </li>
      ))}
    </ul>
  );
}
