import Image from "next/image";
import Link from "next/link";
import { obtenerPerfilActual } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { NavBarraInferior, NavLateral } from "@/components/nav-links";
import { MenuCuenta } from "@/components/menu-cuenta";
import { BotonNotificaciones } from "@/components/boton-notificaciones";
import { BotonFlotanteCalculadora } from "@/components/calculadora/boton-flotante-calculadora";

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const [perfil, supabase] = await Promise.all([obtenerPerfilActual(), createClient()]);
  const esAdmin = perfil?.rol === "admin";
  const { data: clientes } = await supabase.from("clientes").select("id, nombre").eq("activo", true).order("nombre").limit(500);

  return (
    <div className="flex min-h-screen flex-1">
      <NavLateral esAdmin={esAdmin} />

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="flex min-h-16 shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-slate-200 bg-white px-4 py-2 md:px-6">
          <Link href="/cotizaciones" className="flex shrink-0 items-center gap-2" aria-label="Ir a Presupuestos">
            <Image src="/icons/marca.png" alt="" width={34} height={27} priority aria-hidden="true" />
            <span className="text-lg font-bold text-marino">
              KINET <span className="text-amarillo">EAS</span>
            </span>
          </Link>
          <div className="flex min-w-0 flex-wrap items-center justify-end gap-2">
            <BotonNotificaciones />
            {perfil && <MenuCuenta nombre={perfil.nombre} rol={perfil.rol} />}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto pb-24 md:pb-6">{children}</main>
      </div>

      <NavBarraInferior esAdmin={esAdmin} />
      <BotonFlotanteCalculadora clientes={clientes ?? []} />
    </div>
  );
}
