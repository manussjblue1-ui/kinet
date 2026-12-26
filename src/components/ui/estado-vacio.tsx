import type { ReactNode } from "react";

/** Estado vacío/error reutilizable: icono + título + descripción + acción opcional. */
export function EstadoVacio({
  icono,
  titulo,
  descripcion,
  accion,
  variante = "vacio",
}: {
  icono: ReactNode;
  titulo: string;
  descripcion?: string;
  accion?: ReactNode;
  variante?: "vacio" | "error";
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl bg-white px-6 py-12 text-center shadow-sm">
      <span
        className={`flex h-14 w-14 items-center justify-center rounded-full ${
          variante === "error" ? "bg-error/10 text-error" : "bg-slate-100 text-texto-secundario"
        }`}
        aria-hidden="true"
      >
        {icono}
      </span>
      <div className="space-y-1">
        <p className="font-semibold text-marino">{titulo}</p>
        {descripcion && <p className="text-sm text-texto-secundario">{descripcion}</p>}
      </div>
      {accion}
    </div>
  );
}
