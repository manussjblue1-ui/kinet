/**
 * Shell visual de un control segmentado (ej. "Hoy / Esta semana / Este mes",
 * "Ambos / Ingresos / Egresos"). No impone navegación ni estado: cada ítem puede
 * ser un <button onClick> (estado en cliente) o un <Link> (filtro por querystring) —
 * lo importante es reutilizar siempre `claseItemSegmentado` para que luzcan idénticos.
 */
export function ControlSegmentado({ children }: { children: React.ReactNode }) {
  return (
    <div role="tablist" className="flex gap-1 rounded-xl bg-slate-100 p-1">
      {children}
    </div>
  );
}

export function claseItemSegmentado(activo: boolean): string {
  return `flex min-h-[40px] flex-1 items-center justify-center whitespace-nowrap rounded-lg px-2 text-sm font-medium transition-colors ${
    activo ? "bg-white text-marino shadow-sm" : "text-texto-secundario hover:text-marino"
  }`;
}
