import Image from "next/image";
import { obtenerPerfilActual } from "@/lib/auth";
import { NavBarraInferior, NavLateral } from "@/components/nav-links";
import { MenuCuenta } from "@/components/menu-cuenta";
import { BotonNotificaciones } from "@/components/boton-notificaciones";

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const perfil = await obtenerPerfilActual();
  const esAdmin = perfil?.rol === "admin";

  return (
    <div className="flex min-h-screen flex-1">
      <NavLateral esAdmin={esAdmin} />

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="flex min-h-16 shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-slate-200 bg-white px-4 py-2 md:px-6">
          <span className="flex shrink-0 items-center gap-2">
            <Image src="/icons/marca.png" alt="" width={34} height={27} priority aria-hidden="true" />
            <span className="text-lg font-bold text-marino">
              KINET <span className="text-amarillo">EAS</span>
            </span>
          </span>
          <div className="flex min-w-0 flex-wrap items-center justify-end gap-2">
            <BotonNotificaciones />
            {perfil && <MenuCuenta nombre={perfil.nombre} rol={perfil.rol} />}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto pb-24 md:pb-6">{children}</main>
      </div>

      <NavBarraInferior esAdmin={esAdmin} />
    </div>
  );
}
