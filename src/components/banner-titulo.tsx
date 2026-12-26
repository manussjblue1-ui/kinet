import type { ReactNode } from "react";
import { FranjasDiagonales } from "./franjas-diagonales";

export function BannerTitulo({
  icono,
  subtitulo,
  children,
}: {
  icono: ReactNode;
  subtitulo?: string;
  children: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-marino px-5 py-4 shadow-sm">
      <FranjasDiagonales className="absolute inset-y-0 right-0 h-full w-28 opacity-90" />
      <div className="relative flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 text-white">
          {icono}
        </span>
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-white">{children}</h1>
          {subtitulo && <p className="truncate text-xs text-white/70">{subtitulo}</p>}
        </div>
      </div>
    </div>
  );
}
