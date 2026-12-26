import Link from "next/link";
import Image from "next/image";
import type { ContactoEmpresa } from "./tipos";

export function Pie({ contacto }: { contacto: ContactoEmpresa }) {
  const anioActual = new Date().getFullYear();

  return (
    <footer className="bg-marino-700 py-10 text-white/80">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <div className="flex flex-col gap-8 sm:flex-row sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Image src="/icons/marca.png" alt="" width={28} height={22} aria-hidden="true" />
              <span className="text-base font-bold text-white">
                KINET <span className="text-amarillo">EAS</span>
              </span>
            </div>
            <p className="mt-2 max-w-xs text-sm">Generadores, transferencias y sistemas eléctricos.</p>
          </div>

          <div className="text-sm">
            <p className="font-semibold text-white">Contacto</p>
            <ul className="mt-2 space-y-1">
              <li>
                <a href={`tel:${contacto.telefono}`} className="hover:text-white">
                  {contacto.telefono}
                </a>
              </li>
              <li>
                <a href={`mailto:${contacto.correo}`} className="hover:text-white">
                  {contacto.correo}
                </a>
              </li>
              {contacto.direccion && <li>{contacto.direccion}</li>}
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col-reverse items-center gap-3 border-t border-white/10 pt-6 text-xs sm:flex-row sm:justify-between">
          <p>© {anioActual} {contacto.nombre}. Todos los derechos reservados.</p>
          <Link href="/login" className="text-white/60 hover:text-white">
            Acceso interno
          </Link>
        </div>
      </div>
    </footer>
  );
}
