"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { materialInventarioSchema } from "@/lib/validaciones/inventario";

const UNIDADES = ["unidades", "galones", "litros", "kilogramos", "metros", "cajas"] as const;
const CAMPO = "h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-base text-marino";

export function InventarioForm() {
  const router = useRouter();
  const claveRef = useRef<string | null>(null);
  const [permiteDecimales, setPermiteDecimales] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);
    const datos = new FormData(evento.currentTarget);
    const costoTexto = String(datos.get("costoInicialGs") ?? "").trim();
    const validado = materialInventarioSchema.safeParse({
      nombre: datos.get("nombre"), categoria: datos.get("categoria") ?? "", unidad: datos.get("unidad"), permiteDecimales,
      cantidadInicial: Number(datos.get("cantidadInicial") ?? 0), costoInicialGs: costoTexto === "" ? undefined : Number(costoTexto),
      fechaEfectiva: datos.get("fechaEfectiva"), proveedor: datos.get("proveedor") ?? "", observaciones: datos.get("observaciones") ?? "",
    });
    if (!validado.success) return setError(validado.error.issues[0]?.message ?? "Datos inválidos");
    setEnviando(true);
    claveRef.current ??= crypto.randomUUID();
    const supabase = createClient();
    const { data, error: errorDb } = await supabase.rpc("crear_material_inventario", {
      p_nombre: validado.data.nombre, p_categoria: validado.data.categoria || null, p_unidad: validado.data.unidad,
      p_permite_decimales: validado.data.permiteDecimales, p_cantidad_inicial: validado.data.cantidadInicial,
      p_costo_inicial_gs: validado.data.costoInicialGs ?? null, p_fecha_efectiva: validado.data.fechaEfectiva,
      p_proveedor: validado.data.proveedor || null, p_observaciones: validado.data.observaciones || null,
      p_clave_idempotencia: claveRef.current,
    });
    setEnviando(false);
    if (errorDb || !data) {
      const mensaje = errorDb?.message.startsWith("INV_") ? errorDb.message : "No se pudo crear el material";
      setError(mensaje); toast.error(mensaje); return;
    }
    toast.success("Material creado");
    router.push(`/catalogo/inventario/${data}`);
    router.refresh();
  }

  return (
    <form onSubmit={guardar} className="space-y-4 rounded-2xl bg-white p-4 shadow-sm">
      <Campo etiqueta="Nombre"><input name="nombre" required maxLength={200} className={CAMPO} placeholder="Ej.: Aceite para motor" /></Campo>
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo etiqueta="Categoría"><input name="categoria" maxLength={120} className={CAMPO} placeholder="Lubricantes" /></Campo>
        <Campo etiqueta="Unidad"><select name="unidad" className={CAMPO}>{UNIDADES.map((unidad) => <option key={unidad} value={unidad}>{unidad[0]!.toUpperCase() + unidad.slice(1)}</option>)}</select></Campo>
      </div>
      <label className="flex min-h-[44px] items-center gap-2 text-sm text-marino"><input type="checkbox" checked={permiteDecimales} onChange={(e) => setPermiteDecimales(e.target.checked)} className="h-5 w-5" />Permitir cantidades decimales</label>
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo etiqueta="Cantidad inicial"><input name="cantidadInicial" type="number" min="0" step={permiteDecimales ? "0.001" : "1"} defaultValue="0" className={CAMPO} /></Campo>
        <Campo etiqueta="Costo unitario (Gs.)"><input name="costoInicialGs" type="number" min="0" step="1" className={CAMPO} placeholder="Requerido si hay stock" /></Campo>
      </div>
      <Campo etiqueta="Fecha efectiva"><input name="fechaEfectiva" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} className={CAMPO} /></Campo>
      <Campo etiqueta="Proveedor (opcional)"><input name="proveedor" maxLength={200} className={CAMPO} /></Campo>
      <Campo etiqueta="Observaciones"><textarea name="observaciones" rows={3} maxLength={1000} className={`${CAMPO} h-auto py-2`} /></Campo>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <button disabled={enviando} className="min-h-[44px] w-full rounded-xl bg-marino px-4 text-sm font-semibold text-white disabled:opacity-60">{enviando ? "Guardando…" : "Crear material"}</button>
    </form>
  );
}

function Campo({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return <label className="grid gap-1.5 text-sm font-medium text-marino"><span>{etiqueta}</span>{children}</label>;
}
