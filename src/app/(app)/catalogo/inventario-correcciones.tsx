"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { confirmarEliminar } from "@/lib/ui/confirmar";

const CAMPO = "campo-inventario";

export function InventarioCorrecciones({
  materialId, activo, valoracionIncompleta, movimientos,
}: {
  materialId: string; activo: boolean; valoracionIncompleta: boolean;
  movimientos: { id: string; tipo: string; cantidad: number; fecha: string; esFinanciero: boolean; tieneReversion: boolean }[];
}) {
  const [modo, setModo] = useState<"ajuste" | "regularizar" | "revertir" | null>(null);
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const clave = useRef<string | null>(null);
  const hoy = new Date().toISOString().slice(0, 10);

  async function rpc(nombre: "registrar_movimiento_inventario" | "regularizar_costo_inventario" | "revertir_movimiento_inventario", datos: Record<string, unknown>) {
    clave.current ??= crypto.randomUUID(); setEnviando(true); setError(null);
    const { error: errorDb } = await createClient().rpc(nombre, { ...datos, p_clave_idempotencia: clave.current } as never);
    setEnviando(false);
    if (errorDb) {
      const mensaje = errorDb.message.startsWith("INV_") ? errorDb.message : "No se pudo registrar la corrección";
      setError(mensaje); toast.error(mensaje); return false;
    }
    toast.success("Corrección registrada");
    router.refresh(); setModo(null); clave.current = null; return true;
  }
  async function ajustar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault(); const form = new FormData(evento.currentTarget); const direccion = String(form.get("direccion"));
    const cantidad = Number(form.get("cantidad")); const costo = String(form.get("costo") ?? "").trim(); const motivo = String(form.get("motivo") ?? "").trim();
    if (!cantidad || cantidad <= 0 || !motivo) return setError("Indicá cantidad y motivo.");
    if (direccion === "entrada" && costo === "") return setError("La entrada por ajuste requiere costo conocido.");
    await rpc("registrar_movimiento_inventario", { p_material_id: materialId, p_tipo: "ajuste", p_cantidad: cantidad, p_costo_unitario_gs: direccion === "entrada" ? Number(costo) : null, p_fecha_efectiva: form.get("fecha"), p_observaciones: motivo });
  }
  async function regularizar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault(); const form = new FormData(evento.currentTarget); const costo = Number(form.get("costo")); const motivo = String(form.get("motivo") ?? "").trim();
    if (!Number.isFinite(costo) || costo < 0 || !motivo) return setError("Indicá costo y respaldo de la regularización.");
    await rpc("regularizar_costo_inventario", { p_material_id: materialId, p_costo_unitario_gs: costo, p_fecha_efectiva: form.get("fecha"), p_observaciones: motivo });
  }
  async function revertir(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault(); const form = new FormData(evento.currentTarget); const movimiento = String(form.get("movimiento") ?? ""); const motivo = String(form.get("motivo") ?? "").trim();
    if (!movimiento || !motivo) return setError("Elegí el movimiento e indicá el motivo.");
    await rpc("revertir_movimiento_inventario", { p_movimiento_id: movimiento, p_fecha_efectiva: form.get("fecha"), p_observaciones: motivo });
  }
  async function cambiarArchivo() {
    if (activo && !(await confirmarEliminar("El material quedará oculto para nuevas reposiciones; su historial se conserva.", "¿Archivar material?"))) return;
    const { error: errorDb } = await createClient().rpc("archivar_material_inventario", { p_material_id: materialId, p_archivar: activo });
    if (errorDb) {
      const mensaje = errorDb.message.startsWith("INV_") ? errorDb.message : "No se pudo actualizar el material";
      setError(mensaje); toast.error(mensaje); return;
    }
    toast.success(activo ? "Material archivado" : "Material reactivado");
    router.refresh();
  }
  const reversibles = movimientos.filter((m) => !m.tieneReversion && !m.esFinanciero && !["regularizacion_costo", "reversion"].includes(m.tipo));
  return <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="font-semibold text-marino">Correcciones administrativas</h2><p className="text-xs text-texto-secundario">Todas dejan trazabilidad; no modifican movimientos anteriores.</p></div><button onClick={cambiarArchivo} className="min-h-[40px] rounded-lg border border-slate-200 px-3 text-xs font-semibold text-marino">{activo ? "Archivar" : "Reactivar"}</button></div><div className="flex flex-wrap gap-2"><button onClick={() => { setModo(modo === "ajuste" ? null : "ajuste"); setError(null); }} className="min-h-[40px] rounded-lg bg-slate-100 px-3 text-xs font-semibold text-marino">Ajustar existencia</button>{valoracionIncompleta && <button onClick={() => { setModo(modo === "regularizar" ? null : "regularizar"); setError(null); }} className="min-h-[40px] rounded-lg bg-amber-100 px-3 text-xs font-semibold text-amber-900">Regularizar costo</button>}{reversibles.length > 0 && <button onClick={() => { setModo(modo === "revertir" ? null : "revertir"); setError(null); }} className="min-h-[40px] rounded-lg bg-slate-100 px-3 text-xs font-semibold text-marino">Revertir movimiento</button>}</div>{modo === "ajuste" && <form onSubmit={ajustar} className="grid gap-2 border-t border-slate-100 pt-3"><select name="direccion" className={CAMPO}><option value="entrada">Entrada por ajuste</option><option value="salida">Salida por ajuste</option></select><input name="cantidad" required type="number" min="0.001" step="0.001" placeholder="Cantidad" className={CAMPO} /><input name="costo" type="number" min="0" step="0.000001" placeholder="Costo unitario (solo entrada)" className={CAMPO} /><input name="fecha" type="date" required defaultValue={hoy} className={CAMPO} /><textarea name="motivo" required maxLength={1000} placeholder="Motivo y respaldo del ajuste" className={`${CAMPO} h-auto py-2`} /><Acciones enviando={enviando} /> </form>}{modo === "regularizar" && <form onSubmit={regularizar} className="grid gap-2 border-t border-slate-100 pt-3"><input name="costo" required type="number" min="0" step="0.000001" placeholder="Costo unitario documentado (Gs.)" className={CAMPO} /><input name="fecha" type="date" required defaultValue={hoy} className={CAMPO} /><textarea name="motivo" required maxLength={1000} placeholder="Fuente o respaldo del costo" className={`${CAMPO} h-auto py-2`} /><Acciones enviando={enviando} /></form>}{modo === "revertir" && <form onSubmit={revertir} className="grid gap-2 border-t border-slate-100 pt-3"><select name="movimiento" required className={CAMPO}><option value="">Elegí un movimiento…</option>{reversibles.map((movimiento) => <option key={movimiento.id} value={movimiento.id}>{movimiento.fecha} · {movimiento.tipo} · {movimiento.cantidad}</option>)}</select><input name="fecha" type="date" required defaultValue={hoy} className={CAMPO} /><textarea name="motivo" required maxLength={1000} placeholder="Motivo de la reversión" className={`${CAMPO} h-auto py-2`} /><p className="text-xs text-texto-secundario">Los movimientos con egreso vinculado exigen una corrección financiera separada.</p><Acciones enviando={enviando} /></form>}{error && <p role="alert" className="text-xs text-red-600">{error}</p>}</section>;
}

function Acciones({ enviando }: { enviando: boolean }) { return <button disabled={enviando} className="min-h-[44px] w-fit rounded-xl bg-marino px-4 text-sm font-semibold text-white disabled:opacity-60">{enviando ? "Guardando…" : "Registrar corrección"}</button>; }
