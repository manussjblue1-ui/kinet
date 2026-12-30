import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { obtenerPerfilActual } from "@/lib/auth";
import { formatearGs } from "@/lib/calculo/formato";
import { saludoSegunHora } from "@/lib/calculo/fechas";
import { BotonEliminarCotizacion } from "./boton-eliminar-cotizacion";
import { BannerTitulo } from "@/components/banner-titulo";
import { Icono } from "@/components/nav-links";
import { Buscador } from "@/components/ui/buscador";
import { TarjetaResumen } from "@/components/ui/tarjeta-resumen";
import { EstadoVacio } from "@/components/ui/estado-vacio";

const POR_PAGINA = 20;

const ESTADOS = ["borrador", "enviada", "aceptada", "rechazada"] as const;
type Estado = (typeof ESTADOS)[number];

const ESTILO_ESTADO: Record<Estado, string> = {
  borrador: "bg-slate-100 text-slate-600",
  enviada: "bg-blue-100 text-blue-700",
  aceptada: "bg-green-100 text-green-700",
  rechazada: "bg-red-100 text-red-700",
};

const ETIQUETA_ESTADO: Record<Estado, string> = {
  borrador: "Borrador",
  enviada: "Enviada",
  aceptada: "Aceptada",
  rechazada: "Rechazada",
};

const ICONO_ESTADO: Record<Estado, string> = {
  borrador: "M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z M14.5 5.5l3 3",
  enviada: "M12 7v5l3 2 M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z",
  aceptada: "M20 6 9 17l-5-5",
  rechazada: "M18 6 6 18 M6 6l12 12",
};

/** Color de la tarjeta de resumen de cada estado (distinto del badge, pensado para fondo blanco). */
const COLOR_RESUMEN: Record<Estado, "marino" | "info" | "exito" | "error"> = {
  borrador: "marino",
  enviada: "info",
  aceptada: "exito",
  rechazada: "error",
};

function construirHref(partes: { estado?: Estado; q?: string; pagina?: number }): string {
  const params = new URLSearchParams();
  if (partes.estado) params.set("estado", partes.estado);
  if (partes.q) params.set("q", partes.q);
  if (partes.pagina && partes.pagina > 1) params.set("pagina", String(partes.pagina));
  const qs = params.toString();
  return `/cotizaciones${qs ? `?${qs}` : ""}`;
}

export default async function PaginaCotizaciones({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string; estado?: string; q?: string }>;
}) {
  const { pagina: paginaParam, estado: estadoParam, q } = await searchParams;
  const pagina = Math.max(1, Number(paginaParam) || 1);
  const desde = (pagina - 1) * POR_PAGINA;
  const hasta = desde + POR_PAGINA - 1;
  const estado = ESTADOS.find((e) => e === estadoParam);
  const qLimpio = q?.replace(/"/g, "").trim() || undefined;

  const [perfil, supabase] = await Promise.all([obtenerPerfilActual(), createClient()]);
  const esAdmin = perfil?.rol === "admin";

  // Clientes cuyo nombre coincide con la búsqueda — permite buscar por código O por cliente
  // sin modificar el esquema ni hacer un join costoso (dos consultas livianas en paralelo).
  const [{ data: clientesCoincidentes }, { data: filasEstado }] = await Promise.all([
    qLimpio
      ? supabase.from("clientes").select("id").ilike("nombre", `%${qLimpio}%`).limit(200)
      : Promise.resolve({ data: [] as { id: string }[] }),
    supabase.from("cotizaciones").select("estado"),
  ]);

  const conteoPorEstado = ESTADOS.reduce(
    (acc, e) => ({ ...acc, [e]: 0 }),
    {} as Record<Estado, number>,
  );
  for (const fila of filasEstado ?? []) {
    if (fila.estado in conteoPorEstado) conteoPorEstado[fila.estado as Estado]++;
  }
  const totalCotizaciones = (filasEstado ?? []).length;

  let consulta = supabase
    .from("cotizaciones")
    .select("id, codigo, fecha, estado, total_gs, cliente_id, creado_por, creado_en, actualizado_por, actualizado_en", {
      count: "exact",
    })
    .order("fecha", { ascending: false })
    .order("numero", { ascending: false })
    .range(desde, hasta);

  if (estado) consulta = consulta.eq("estado", estado);
  if (qLimpio) {
    const idsCliente = (clientesCoincidentes ?? []).map((c) => c.id);
    const filtroCliente = idsCliente.length > 0 ? `,cliente_id.in.(${idsCliente.join(",")})` : "";
    consulta = consulta.or(`codigo.ilike."%${qLimpio}%"${filtroCliente}`);
  }

  const { data: cotizaciones, count, error } = await consulta;
  const totalPaginas = Math.max(1, Math.ceil((count ?? 0) / POR_PAGINA));

  const idsCliente = [...new Set((cotizaciones ?? []).map((c) => c.cliente_id))];
  const { data: clientes } =
    idsCliente.length > 0
      ? await supabase.from("clientes").select("id, nombre").in("id", idsCliente)
      : { data: [] };
  const nombreCliente = new Map((clientes ?? []).map((c) => [c.id, c.nombre]));

  // "Creado por" / "Modificado por" en cada presupuesto — se prioriza el dato de
  // modificación si existe (más reciente/relevante), si no se muestra quién lo creó.
  const idsPerfil = [
    ...new Set(
      (cotizaciones ?? []).flatMap((c) => [c.creado_por, c.actualizado_por]).filter((id): id is string => !!id),
    ),
  ];
  const { data: perfilesCotizaciones } =
    idsPerfil.length > 0 ? await supabase.from("perfiles").select("id, nombre").in("id", idsPerfil) : { data: [] };
  const nombrePerfil = new Map((perfilesCotizaciones ?? []).map((p) => [p.id, p.nombre]));

  function atribucion(cot: { creado_por: string | null; creado_en: string; actualizado_por: string | null; actualizado_en: string }) {
    if (cot.actualizado_por && nombrePerfil.has(cot.actualizado_por)) {
      return `Modificado por ${nombrePerfil.get(cot.actualizado_por)} · ${new Date(cot.actualizado_en).toLocaleString("es-PY", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}`;
    }
    if (cot.creado_por && nombrePerfil.has(cot.creado_por)) {
      return `Creado por ${nombrePerfil.get(cot.creado_por)} · ${new Date(cot.creado_en).toLocaleString("es-PY", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}`;
    }
    return null;
  }

  return (
    <div className="mx-auto max-w-3xl p-4 md:p-6">
      {perfil && (
        <p className="mb-3 text-sm font-medium text-texto-secundario">
          {saludoSegunHora()}, {perfil.nombre}!
        </p>
      )}

      <div className="mb-4 grid grid-cols-2 gap-2 md:grid-cols-4">
        {ESTADOS.map((e) => (
          <TarjetaResumen
            key={e}
            valor={conteoPorEstado[e]}
            etiqueta={ETIQUETA_ESTADO[e]}
            color={COLOR_RESUMEN[e]}
            activa={estado === e}
            href={construirHref({ estado: e, q: qLimpio })}
            hrefActivo={construirHref({ q: qLimpio })}
            icono={
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3 shrink-0">
                <path d={ICONO_ESTADO[e]} />
              </svg>
            }
          />
        ))}
      </div>

      <div className="mb-4">
        <BannerTitulo
          icono={
            <Icono>
              <path d="M7 3h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z M13 3v5h5 M9 13h6 M9 17h6" />
            </Icono>
          }
        >
          Presupuestos
        </BannerTitulo>
      </div>

      <Link
        href="/cotizaciones/nueva"
        className="mb-4 flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg bg-amarillo px-4 text-sm font-semibold text-marino shadow-sm transition active:scale-[0.99]"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
          <path d="M12 5v14 M5 12h14" />
        </svg>
        Nuevo presupuesto
      </Link>

      <form className="mb-3">
        <Buscador name="q" valorInicial={qLimpio ?? ""} placeholder="Buscar por código o cliente..." />
      </form>

      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        <PestañaEstado estado={undefined} actual={estado} q={qLimpio}>
          Todas
        </PestañaEstado>
        {ESTADOS.map((e) => (
          <PestañaEstado key={e} estado={e} actual={estado} q={qLimpio}>
            {ETIQUETA_ESTADO[e]}
          </PestañaEstado>
        ))}
      </div>

      {error ? (
        <EstadoVacio
          variante="error"
          titulo="No se pudieron cargar los presupuestos"
          descripcion="Hubo un problema de conexión con el servidor. Probá recargar la página."
          icono={
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
              <path d="M12 9v4 M12 17h.01 M10.3 3.9 2 18a1 1 0 0 0 .9 1.5h18.2a1 1 0 0 0 .9-1.5L13.7 3.9a1 1 0 0 0-1.7 0Z" />
            </svg>
          }
        />
      ) : !cotizaciones || cotizaciones.length === 0 ? (
        totalCotizaciones === 0 ? (
          <EstadoVacio
            titulo="Todavía no hay presupuestos"
            descripcion="Creá el primero para empezar a enviar ofertas a tus clientes."
            icono={
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
                <path d="M7 3h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z M13 3v5h5 M9 13h6 M9 17h6" />
              </svg>
            }
            accion={
              <Link href="/cotizaciones/nueva" className="flex min-h-[44px] items-center rounded-lg bg-amarillo px-4 text-sm font-semibold text-marino">
                Crear el primer presupuesto
              </Link>
            }
          />
        ) : qLimpio ? (
          <EstadoVacio
            titulo="Sin resultados"
            descripcion={`No encontramos presupuestos que coincidan con "${qLimpio}".`}
            icono={
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
                <circle cx="11" cy="11" r="7" />
                <path d="m21 21-4.3-4.3" />
              </svg>
            }
          />
        ) : (
          <EstadoVacio
            titulo="Sin presupuestos en este estado"
            descripcion="Probá con otro filtro para ver más resultados."
            icono={
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
                <path d="M4 6h16 M4 12h10 M4 18h6" />
              </svg>
            }
          />
        )
      ) : (
        <ul className="space-y-2">
          {cotizaciones.map((cot) => (
            <li key={cot.id} className="flex items-center gap-1 overflow-hidden rounded-xl border-l-4 border-amarillo bg-white shadow-sm">
              <Link
                href={`/cotizaciones/${cot.id}`}
                className="flex min-h-[56px] min-w-0 flex-1 items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-marino">
                    {cot.codigo} · {nombreCliente.get(cot.cliente_id) ?? "Cliente"}
                  </p>
                  <p className="flex items-center gap-1 text-xs text-texto-secundario">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5 shrink-0">
                      <rect x="3" y="5" width="18" height="16" rx="2" />
                      <path d="M3 10h18 M8 3v4 M16 3v4" />
                    </svg>
                    {new Date(cot.fecha).toLocaleDateString("es-PY")}
                  </p>
                  {atribucion(cot) && <p className="mt-0.5 text-[11px] text-texto-secundario">{atribucion(cot)}</p>}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <div className="flex flex-col items-end gap-1">
                    <span className="font-semibold text-marino">{formatearGs(cot.total_gs)}</span>
                    <span className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${ESTILO_ESTADO[cot.estado]}`}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3">
                        <path d={ICONO_ESTADO[cot.estado]} />
                      </svg>
                      {ETIQUETA_ESTADO[cot.estado]}
                    </span>
                  </div>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-4 w-4 shrink-0 text-slate-300"
                    aria-hidden="true"
                  >
                    <path d="m9 18 6-6-6-6" />
                  </svg>
                </div>
              </Link>
              {esAdmin && <BotonEliminarCotizacion id={cot.id} codigo={cot.codigo} />}
            </li>
          ))}
        </ul>
      )}

      {!error && totalPaginas > 1 && (
        <div className="mt-6 flex items-center justify-center gap-2">
          <EnlacePagina pagina={pagina - 1} deshabilitado={pagina <= 1} estado={estado} q={qLimpio}>
            Anterior
          </EnlacePagina>
          <span className="text-sm text-texto-secundario">
            {pagina} / {totalPaginas}
          </span>
          <EnlacePagina pagina={pagina + 1} deshabilitado={pagina >= totalPaginas} estado={estado} q={qLimpio}>
            Siguiente
          </EnlacePagina>
        </div>
      )}
    </div>
  );
}

function PestañaEstado({
  estado,
  actual,
  q,
  children,
}: {
  estado?: Estado;
  actual?: Estado;
  q?: string;
  children: string;
}) {
  const activa = estado === actual;
  return (
    <Link
      href={construirHref({ estado, q })}
      aria-current={activa ? "true" : undefined}
      className={`flex min-h-[44px] shrink-0 items-center rounded-full px-4 text-sm font-medium transition ${
        activa ? "bg-marino text-white" : "bg-white text-texto-secundario hover:bg-slate-100"
      }`}
    >
      {children}
    </Link>
  );
}

function EnlacePagina({
  pagina,
  deshabilitado,
  estado,
  q,
  children,
}: {
  pagina: number;
  deshabilitado: boolean;
  estado?: Estado;
  q?: string;
  children: string;
}) {
  if (deshabilitado) {
    return <span className="flex min-h-[44px] items-center rounded-lg px-4 text-sm text-slate-300">{children}</span>;
  }
  return (
    <Link
      href={construirHref({ estado, q, pagina })}
      className="flex min-h-[44px] items-center rounded-lg px-4 text-sm font-medium text-marino hover:bg-slate-100"
    >
      {children}
    </Link>
  );
}
