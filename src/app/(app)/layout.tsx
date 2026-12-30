import Image from "next/image";
import Link from "next/link";
import { obtenerPerfilActual } from "@/lib/auth";
import { NavBarraInferior, NavLateral } from "@/components/nav-links";
import { MenuCuenta } from "@/components/menu-cuenta";
import { BotonNotificaciones } from "@/components/boton-notificaciones";
import { BotonFlotanteCalculadora } from "@/components/calculadora/boton-flotante-calculadora";

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const perfil = await obtenerPerfilActual();
  const esAdmin = perfil?.rol === "admin";

  return (
    <div className="flex min-h-screen flex-1">
      <NavLateral esAdmin={esAdmin} />

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header
          className="flex min-h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 md:px-6"
          style={{ paddingTop: "max(0.5rem, env(safe-area-inset-top))", paddingBottom: "0.5rem" }}
        >
          <Link href="/cotizaciones" className="flex min-w-0 shrink-0 items-center gap-2" aria-label="Ir a Presupuestos">
            <Image src="/icons/marca.png" alt="" width={34} height={27} priority aria-hidden="true" />
            <span className="truncate text-lg font-bold text-marino">
              KINET <span className="text-amarillo">EAS</span>
            </span>
          </Link>
          <div className="flex shrink-0 items-center justify-end gap-1">
            <BotonNotificaciones />
            {perfil && <MenuCuenta nombre={perfil.nombre} rol={perfil.rol} />}
          </div>
        </header>

        {/* pb-40 deja espacio de sobra para que la calculadora flotante (fixed,
            bottom 5.75rem + 56px de alto ≈ 148px desde abajo) nunca tape el
            último ítem de una lista corta — antes con pb-24 se solapaba. */}
        <main className="flex-1 overflow-y-auto pb-40">{children}</main>
      </div>

      <NavBarraInferior esAdmin={esAdmin} />
      <BotonFlotanteCalculadora />
    </div>
  );
}
