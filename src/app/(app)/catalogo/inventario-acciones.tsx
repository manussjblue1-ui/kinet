"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { previsualizarConsumo, previsualizarReposicion } from "@/lib/calculo/inventario";
import { consumoInventarioSchema, reposicionInventarioSchema } from "@/lib/validaciones/inventario";

type CotizacionOpcion = { id: string; codigo: string; cliente: string };
type EgresoOpcion = { id: string; descripcion: string | null; monto_gs: number; fecha: string };

export function InventarioAcciones({
  material, esAdmin, cotizaciones, egresos,
}: {
  material: { id: string; nombre: string; cantidad: number; permiteDecimales: boolean; costoPromedio: number | null };
  esAdmin: boolean;
  cotizaciones: CotizacionOpcion[];
  egresos: EgresoOpcion[];
}) {
  const [modo, setModo] = useState<"reposicion" | "consumo" | null>(null);
  return (
    <section className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
      <div className="flex flex-wrap gap-2">
        {esAdmin && <button onClick={() => setModo(modo === "reposicion" ? null : "reposicion")} className="min-h-[44px] rounded-xl bg-amarillo px-4 text-sm font-semibold text-marino">Reponer</button>}
        <button disabled={material.cantidad <= 0} onClick={() => setModo(modo === "consumo" ? null : "consumo")} className="min-h-[44px] rounded-xl bg-marino px-4 text-sm font-semibold text-white disabled:opacity-40">Registrar uso</button>
      </div>
      {modo === "reposicion" && <FormularioReposicion material={material} egresos={egresos} alListo={() => setModo(null)} />}
      {modo === "consumo" && <FormularioConsumo material={material} cotizaciones={cotizaciones} alListo={() => setModo(null)} />}
    </section>
  );
}

function FormularioReposicion({ material, egresos, alListo }: { material: { id: string; cantidad: number; permiteDecimales: boolean; costoPromedio: number | null }; egresos: EgresoOpcion[]; alListo: () => void }) {
  const router = useRouter();
  const clave = useRef<string | null>(null);
  const [cantidad, setCantidad] = useState("");
  const [costo, setCosto] = useState("");
  const [modo, setModo] = useState<"solo_inventario" | "nuevo_egreso" | "egreso_existente">("solo_inventario");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const preview = useMemo(() => {
    if (!cantidad || !costo || material.costoPromedio === null) return null;
    try { return previsualizarReposicion(material.cantidad, material.costoPromedio, cantidad, costo); } catch { return null; }
  }, [cantidad, costo, material.cantidad, material.costoPromedio]);

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault(); setError(null);
    const form = new FormData(evento.currentTarget);
    const valido = reposicionInventarioSchema.safeParse({
      cantidad: Number(cantidad), costoUnitarioGs: Number(costo), fechaEfectiva: form.get("fechaEfectiva"), proveedor: form.get("proveedor") ?? "",
      observaciones: form.get("observaciones") ?? "", modoFinanciero: modo, egresoId: form.get("egresoId") || undefined, medioEgreso: form.get("medioEgreso") ?? "",
    });
    if (!valido.success) return setError(valido.error.issues[0]?.message ?? "Datos inválidos");
    if (!material.permiteDecimales && !Number.isInteger(valido.data.cantidad)) return setError("Este material solo admite cantidades enteras");
    const total = valido.data.cantidad * valido.data.costoUnitarioGs;
    if (modo !== "solo_inventario" && !Number.isInteger(total)) return setError("El total debe expresarse en guaraníes enteros para vincular un egreso");
    clave.current ??= crypto.randomUUID(); setEnviando(true);
    const { error: errorDb } = await createClient().rpc("registrar_movimiento_inventario", {
      p_material_id: material.id, p_tipo: "reposicion", p_cantidad: valido.data.cantidad, p_costo_unitario_gs: valido.data.costoUnitarioGs,
      p_fecha_efectiva: valido.data.fechaEfectiva, p_proveedor: valido.data.proveedor || null, p_observaciones: valido.data.observaciones || null,
      p_modo_financiero: modo, p_egreso_id: valido.data.egresoId ?? null, p_monto_egreso_gs: modo === "solo_inventario" ? null : total,
      p_medio_egreso: modo === "nuevo_egreso" ? (valido.data.medioEgreso || null) : null, p_clave_idempotencia: clave.current,
    });
    setEnviando(false);
    if (errorDb) {
      const mensaje = errorDb.message.startsWith("INV_") ? errorDb.message : "No se pudo registrar la reposición";
      setError(mensaje); toast.error(mensaje); return;
    }
    toast.success("Reposición registrada");
    router.refresh(); alListo();
  }
  return <form onSubmit={guardar} className="grid gap-3 border-t border-slate-100 pt-3">
    <p className="text-sm font-semibold text-marino">Registrar reposición</p>
    <div className="grid gap-2 sm:grid-cols-2"><Entrada etiqueta="Cantidad" value={cantidad} onChange={setCantidad} step={material.permiteDecimales ? "0.001" : "1"} /><Entrada etiqueta="Costo unitario (Gs.)" value={costo} onChange={setCosto} step="1" /></div>
    <label className="grid gap-1 text-xs font-medium text-texto-secundario">Fecha efectiva<input name="fechaEfectiva" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} className="campo-inventario" /></label>
    <select value={modo} onChange={(e) => setModo(e.target.value as typeof modo)} className="campo-inventario"><option value="solo_inventario">Solo actualizar inventario</option><option value="nuevo_egreso">Registrar también como egreso</option><option value="egreso_existente">Vincular a egreso existente</option></select>
    {modo === "egreso_existente" && <select name="egresoId" required className="campo-inventario"><option value="">Elegí un egreso de material…</option>{egresos.map((egreso) => <option key={egreso.id} value={egreso.id}>{egreso.fecha} · {egreso.descripcion ?? "Egreso"} · {egreso.monto_gs} Gs.</option>)}</select>}
    {modo === "nuevo_egreso" && <input name="medioEgreso" maxLength={60} placeholder="Medio de pago (opcional)" className="campo-inventario" />}
    <input name="proveedor" maxLength={200} placeholder="Proveedor (opcional)" className="campo-inventario" />
    <textarea name="observaciones" rows={2} maxLength={1000} placeholder="Observaciones (opcional)" className="campo-inventario h-auto py-2" />
    {preview ? <p className="rounded-lg bg-slate-50 p-2 text-xs text-texto-secundario">Después: <b>{preview.existenciasPosteriores}</b> · promedio estimado: <b>{preview.costoPromedioGs} Gs.</b></p> : material.costoPromedio === null && <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-800">La valoración seguirá parcial hasta regularizar el saldo histórico sin costo.</p>}
    {error && <p role="alert" className="text-xs text-red-600">{error}</p>}<div className="flex gap-2"><button disabled={enviando} className="min-h-[44px] rounded-xl bg-marino px-4 text-sm font-semibold text-white disabled:opacity-60">{enviando ? "Guardando…" : "Confirmar reposición"}</button><button type="button" onClick={alListo} className="min-h-[44px] px-3 text-sm text-texto-secundario">Cancelar</button></div>
  </form>;
}

function FormularioConsumo({ material, cotizaciones, alListo }: { material: { id: string; cantidad: number; permiteDecimales: boolean }; cotizaciones: CotizacionOpcion[]; alListo: () => void }) {
  const router = useRouter(); const clave = useRef<string | null>(null); const [cantidad, setCantidad] = useState(""); const [error, setError] = useState<string | null>(null); const [enviando, setEnviando] = useState(false);
  const restante = useMemo(() => { try { return cantidad ? previsualizarConsumo(material.cantidad, cantidad) : null; } catch { return null; } }, [cantidad, material.cantidad]);
  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault(); setError(null); const form = new FormData(evento.currentTarget);
    const valido = consumoInventarioSchema.safeParse({ cantidad: Number(cantidad), fechaEfectiva: form.get("fechaEfectiva"), cotizacionId: form.get("cotizacionId") || undefined, observaciones: form.get("observaciones") ?? "" });
    if (!valido.success) return setError(valido.error.issues[0]?.message ?? "Datos inválidos");
    if (!material.permiteDecimales && !Number.isInteger(valido.data.cantidad)) return setError("Este material solo admite cantidades enteras");
    if (valido.data.cantidad > material.cantidad) return setError("No hay existencias suficientes");
    clave.current ??= crypto.randomUUID(); setEnviando(true);
    const { error: errorDb } = await createClient().rpc("registrar_movimiento_inventario", { p_material_id: material.id, p_tipo: "consumo", p_cantidad: valido.data.cantidad, p_costo_unitario_gs: null, p_fecha_efectiva: valido.data.fechaEfectiva, p_cotizacion_id: valido.data.cotizacionId ?? null, p_observaciones: valido.data.observaciones || null, p_clave_idempotencia: clave.current });
    setEnviando(false);
    if (errorDb) {
      const mensaje = errorDb.message.startsWith("INV_") ? errorDb.message : "No se pudo registrar el uso";
      setError(mensaje); toast.error(mensaje); return;
    }
    toast.success("Uso registrado");
    router.refresh(); alListo();
  }
  return <form onSubmit={guardar} className="grid gap-3 border-t border-slate-100 pt-3"><p className="text-sm font-semibold text-marino">Registrar consumo real</p><p className="text-xs text-texto-secundario">Disponible: {material.cantidad}</p><Entrada etiqueta="Cantidad utilizada" value={cantidad} onChange={setCantidad} step={material.permiteDecimales ? "0.001" : "1"} /><label className="grid gap-1 text-xs font-medium text-texto-secundario">Fecha de utilización<input name="fechaEfectiva" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} className="campo-inventario" /></label><select name="cotizacionId" className="campo-inventario"><option value="">Uso interno (sin presupuesto)</option>{cotizaciones.map((cotizacion) => <option key={cotizacion.id} value={cotizacion.id}>{cotizacion.codigo} · {cotizacion.cliente}</option>)}</select><textarea name="observaciones" rows={2} maxLength={1000} placeholder="Observaciones (opcional)" className="campo-inventario h-auto py-2" />{restante && <p className="rounded-lg bg-slate-50 p-2 text-xs text-texto-secundario">Existencias restantes: <b>{restante}</b></p>}{error && <p role="alert" className="text-xs text-red-600">{error}</p>}<div className="flex gap-2"><button disabled={enviando} className="min-h-[44px] rounded-xl bg-marino px-4 text-sm font-semibold text-white disabled:opacity-60">{enviando ? "Guardando…" : "Confirmar uso"}</button><button type="button" onClick={alListo} className="min-h-[44px] px-3 text-sm text-texto-secundario">Cancelar</button></div></form>;
}

function Entrada({ etiqueta, value, onChange, step }: { etiqueta: string; value: string; onChange: (value: string) => void; step: string }) {
  return <label className="grid gap-1 text-xs font-medium text-texto-secundario">{etiqueta}<input type="number" min="0" required step={step} value={value} onChange={(e) => onChange(e.target.value)} className="campo-inventario" /></label>;
}
