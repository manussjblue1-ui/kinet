export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-slate-200 ${className}`} />;
}

/** Listado con banner de título + (opcional) botón, buscador y pestañas, + N filas tipo tarjeta. */
export function SkeletonPaginaLista({
  conBoton = false,
  conBuscador = false,
  conPestañas = false,
  filas = 6,
}: {
  conBoton?: boolean;
  conBuscador?: boolean;
  conPestañas?: boolean;
  filas?: number;
}) {
  return (
    <div className="mx-auto max-w-3xl p-4 md:p-6">
      <Skeleton className="mb-4 h-[72px] rounded-2xl" />
      {conBoton && <Skeleton className="mb-4 h-11 rounded-lg" />}
      {conBuscador && <Skeleton className="mb-3 h-11 rounded-lg" />}
      {conPestañas && (
        <div className="mb-4 flex gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-20 shrink-0 rounded-full" />
          ))}
        </div>
      )}
      <div className="space-y-2">
        {Array.from({ length: filas }).map((_, i) => (
          <Skeleton key={i} className="h-16 rounded-xl" />
        ))}
      </div>
    </div>
  );
}

/** Formulario simple: título + N pares etiqueta/input dentro de una tarjeta. */
export function SkeletonPaginaFormulario({ campos = 6, conVolver = false }: { campos?: number; conVolver?: boolean }) {
  return (
    <div className="mx-auto max-w-2xl space-y-4 p-4 md:p-6">
      {conVolver && <Skeleton className="h-6 w-20" />}
      <Skeleton className="h-7 w-48" />
      <div className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
        {Array.from({ length: campos }).map((_, i) => (
          <div key={i} className="space-y-1.5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-11 rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Página de detalle con varias secciones (título + lista corta de tarjetas cada una). */
export function SkeletonDetalleConSecciones({ secciones = 3, conVolver = true }: { secciones?: number; conVolver?: boolean }) {
  return (
    <div className="mx-auto max-w-2xl space-y-8 p-4 md:p-6">
      {conVolver && <Skeleton className="h-6 w-20" />}
      <Skeleton className="h-7 w-56" />
      {Array.from({ length: secciones }).map((_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-16 rounded-xl" />
        </div>
      ))}
    </div>
  );
}
