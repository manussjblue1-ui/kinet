import { obtenerPerfilActual } from "@/lib/auth";
import { NavBarraInferior, NavLateral } from "@/components/nav-links";
import { BotonSalir } from "@/components/boton-salir";
import { BotonNotificaciones } from "@/components/boton-notificaciones";

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const perfil = await obtenerPerfilActual();
  const esAdmin = perfil?.rol === "admin";

  return (
    <div className="flex min-h-screen flex-1">
      <NavLateral esAdmin={esAdmin} />

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="flex min-h-16 shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-slate-200 bg-white px-4 py-2 md:px-6">
          <span className="shrink-0 text-lg font-bold text-marino">KINET EAS</span>
          <div className="flex min-w-0 flex-wrap items-center justify-end gap-2">
            {perfil && (
              <span className="hidden truncate text-sm text-texto-secundario sm:inline">
                {perfil.nombre} · {perfil.rol === "admin" ? "Administrador" : "Operador"}
              </span>
            )}
            <BotonNotificaciones />
            <BotonSalir />
          </div>
        </header>

        <main className="flex-1 overflow-y-auto pb-20 md:pb-6">{children}</main>
      </div>

      <NavBarraInferior esAdmin={esAdmin} />
    </div>
  );
}
