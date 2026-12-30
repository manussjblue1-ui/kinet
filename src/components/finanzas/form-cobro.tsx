"use client";

import { useRef, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { cobroSchema } from "@/lib/validaciones/finanzas";

export interface CobroValores {
  montoGs: number;
  fecha: string;
  medio: string;
  nroFactura: string;
  cuentaId?: string;
}

export interface CuentaOpcion {
  id: string;
  nombre: string;
}

export function FormCobro({
  servicioId,
  cobroId,
  valores,
  cuentas = [],
  onListo,
}: {
  servicioId?: string;
  cobroId?: string;
  valores?: CobroValores;
  cuentas?: CuentaOpcion[];
  onListo: () => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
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
    const fila = {
      monto_gs: parseo.data.montoGs,
      fecha: parseo.data.fecha,
      medio: parseo.data.medio || null,
      nro_factura: parseo.data.nroFactura || null,
      cuenta_id: parseo.data.cuentaId ?? null,
    };
    // Al crear, insert "a ciegas": el operador puede cargar cobros pero no tiene permiso de
    // leerlos (RLS), así que nunca pedimos .select() acá. Editar/borrar ya es solo para admin.
    const { error: errorDb } = cobroId
      ? await supabase.from("cobros").update(fila).eq("id", cobroId)
      : await supabase.from("cobros").insert({ ...fila, servicio_id: servicioId as string });
    setEnviando(false);

    if (errorDb) return setError("No se pudo guardar el cobro");

    formRef.current?.reset();
    if (cobroId) {
      onListo();
    } else {
      setOk(true);
      setTimeout(onListo, 800);
    }
  }

  if (ok) return <p className="rounded-lg bg-green-50 p-3 text-xs font-medium text-green-700">Cobro registrado.</p>;

  return (
    <form ref={formRef} onSubmit={manejarEnvio} className="space-y-2 rounded-lg bg-slate-50 p-3">
      <div className="grid grid-cols-2 gap-2">
        <input
          name="montoGs"
          type="number"
          min="1"
          step="1"
          required
          placeholder="Monto (Gs.)"
          defaultValue={valores?.montoGs ?? ""}
          className="h-10 rounded-lg border border-slate-200 px-2 text-sm"
        />
        <input
          name="fecha"
          type="date"
          required
          defaultValue={valores?.fecha ?? new Date().toISOString().slice(0, 10)}
          className="h-10 rounded-lg border border-slate-200 px-2 text-sm"
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <input
          name="medio"
          placeholder="Medio (efectivo, transferencia...)"
          defaultValue={valores?.medio ?? ""}
          className="h-10 rounded-lg border border-slate-200 px-2 text-sm"
        />
        <input
          name="nroFactura"
          placeholder="N° de factura"
          defaultValue={valores?.nroFactura ?? ""}
          className="h-10 rounded-lg border border-slate-200 px-2 text-sm"
        />
      </div>

      {cuentas.length > 0 && (
        <select name="cuentaId" defaultValue={valores?.cuentaId ?? ""} className="h-10 w-full rounded-lg border border-slate-200 px-2 text-sm">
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
          className="h-9 rounded-lg bg-marino px-4 text-xs font-semibold text-white disabled:opacity-60"
        >
          {enviando ? "Guardando..." : cobroId ? "Guardar cambios" : "Guardar cobro"}
        </button>
        <button type="button" onClick={onListo} className="h-9 rounded-lg px-3 text-xs font-medium text-texto-secundario">
          Cancelar
        </button>
      </div>
    </form>
  );
}
