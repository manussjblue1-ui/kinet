"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { formatearGs } from "@/lib/calculo/formato";
import { cobroSchema } from "@/lib/validaciones/finanzas";

export interface PresupuestoPendiente {
  cotizacionId: string;
  codigo: string;
  clienteId: string;
  clienteNombre: string;
  ubicacionId: string | null;
  totalGs: number;
  fecha: string;
  servicioExistenteId: string | null;
}

export interface CuentaOpcionPendiente {
  id: string;
  nombre: string;
}

export function PresupuestosPendientes({
  pendientes,
  cuentas = [],
}: {
  pendientes: PresupuestoPendiente[];
  cuentas?: CuentaOpcionPendiente[];
}) {
  const router = useRouter();
  const [abierto, setAbierto] = useState<string | null>(null);

  if (pendientes.length === 0) return null;

  return (
    <section className="space-y-2">
      <h2 className="text-sm font-semibold text-marino">Presupuestos aceptados pendientes de cobro</h2>
      <ul className="space-y-2">
        {pendientes.map((p) =>
          abierto === p.cotizacionId ? (
            <li key={p.cotizacionId}>
              <ConfirmarCobroForm
                pendiente={p}
                cuentas={cuentas}
                onListo={() => {
                  setAbierto(null);
                  router.refresh();
                }}
                onCancelar={() => setAbierto(null)}
              />
            </li>
          ) : (
            <li key={p.cotizacionId} className="rounded-xl bg-white px-4 py-3 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-medium text-marino">
                    {p.codigo} · {p.clienteNombre}
                  </p>
                  <p className="text-xs text-texto-secundario">{new Date(p.fecha).toLocaleDateString("es-PY")}</p>
                </div>
                <span className="shrink-0 font-semibold text-marino">{formatearGs(p.totalGs)}</span>
              </div>
              <button
                type="button"
                onClick={() => setAbierto(p.cotizacionId)}
                className="mt-2 flex min-h-[36px] items-center rounded-lg bg-green-600 px-3 text-xs font-semibold text-white"
              >
                Confirmar cobro
              </button>
            </li>
          ),
        )}
      </ul>
    </section>
  );
}

function ConfirmarCobroForm({
  pendiente,
  cuentas,
  onListo,
  onCancelar,
}: {
  pendiente: PresupuestoPendiente;
  cuentas: CuentaOpcionPendiente[];
  onListo: () => void;
  onCancelar: () => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);

    const formData = new FormData(evento.currentTarget);
    const parseo = cobroSchema.safeParse({
      montoGs: Number(formData.get("montoGs") ?? 0),
      fecha: formData.get("fecha"),
      medio: formData.get("medio") ?? "",
      nroFactura: formData.get("nroFactura") ?? "",
      cuentaId: (formData.get("cuentaId") as string) || undefined,
    });
    if (!parseo.success) {
      setError(parseo.error.issues[0]?.message ?? "Datos inválidos");
      return;
    }

    setEnviando(true);
    const supabase = createClient();

    let servicioId = pendiente.servicioExistenteId;
    if (!servicioId) {
      const { data: servicio, error: errorServicio } = await supabase
        .from("servicios")
        .insert({
          cliente_id: pendiente.clienteId,
          ubicacion_id: pendiente.ubicacionId,
          cotizacion_id: pendiente.cotizacionId,
          tipo: "instalacion",
          estado: "completado",
          fecha: parseo.data.fecha,
          descripcion: `Generado desde el presupuesto ${pendiente.codigo}`,
        })
        .select("id")
        .single();
      if (errorServicio || !servicio) {
        setEnviando(false);
        setError("No se pudo crear el servicio asociado");
        return;
      }
      servicioId = servicio.id;
    }

    const { error: errorCobro } = await supabase.from("cobros").insert({
      servicio_id: servicioId,
      monto_gs: parseo.data.montoGs,
      fecha: parseo.data.fecha,
      medio: parseo.data.medio || null,
      nro_factura: parseo.data.nroFactura || null,
      cuenta_id: parseo.data.cuentaId ?? null,
    });
    setEnviando(false);

    if (errorCobro) {
      setError("No se pudo registrar el cobro");
      return;
    }

    formRef.current?.reset();
    onListo();
  }

  return (
    <form ref={formRef} onSubmit={manejarEnvio} className="space-y-2 rounded-xl bg-white p-4 shadow-sm">
      <p className="text-sm font-medium text-marino">
        Confirmar cobro de {pendiente.codigo} · {pendiente.clienteNombre}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <input
          name="montoGs"
          type="number"
          min="1"
          step="1"
          required
          defaultValue={pendiente.totalGs}
          className="h-10 rounded-lg border border-slate-200 px-2 text-sm"
        />
        <input
          name="fecha"
          type="date"
          required
          defaultValue={new Date().toISOString().slice(0, 10)}
          className="h-10 rounded-lg border border-slate-200 px-2 text-sm"
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <input name="medio" placeholder="Medio (efectivo, transferencia...)" className="h-10 rounded-lg border border-slate-200 px-2 text-sm" />
        <input name="nroFactura" placeholder="N° de factura" className="h-10 rounded-lg border border-slate-200 px-2 text-sm" />
      </div>

      {cuentas.length > 0 && (
        <select name="cuentaId" className="h-10 w-full rounded-lg border border-slate-200 px-2 text-sm">
          <option value="">¿A qué cuenta va? (opcional)</option>
          {cuentas.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre}
            </option>
          ))}
        </select>
      )}

      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={enviando}
          className="h-9 rounded-lg bg-green-600 px-4 text-xs font-semibold text-white disabled:opacity-60"
        >
          {enviando ? "Confirmando..." : "Confirmar ingreso"}
        </button>
        <button type="button" onClick={onCancelar} className="h-9 rounded-lg px-3 text-xs font-medium text-texto-secundario">
          Cancelar
        </button>
      </div>
    </form>
  );
}
