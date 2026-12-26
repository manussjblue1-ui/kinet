"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { loginSchema } from "@/lib/validaciones/auth";

export default function PaginaLogin() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [mostrarContrasena, setMostrarContrasena] = useState(false);

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);

    const formData = new FormData(evento.currentTarget);
    const parseo = loginSchema.safeParse({
      correo: formData.get("correo"),
      contrasena: formData.get("contrasena"),
    });
    if (!parseo.success) {
      setError(parseo.error.issues[0]?.message ?? "Datos inválidos");
      return;
    }

    setEnviando(true);
    const supabase = createClient();
    const { error: errorAuth } = await supabase.auth.signInWithPassword({
      email: parseo.data.correo,
      password: parseo.data.contrasena,
    });
    setEnviando(false);

    if (errorAuth) {
      setError("Correo o contraseña incorrectos");
      return;
    }

    router.push("/cotizaciones");
    router.refresh();
  }

  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-sm">
        <div className="mb-8 text-center">
          <Image src="/icons/marca.png" alt="" width={72} height={56} priority aria-hidden="true" className="mx-auto" />
          <h1 className="mt-2 text-2xl font-bold text-marino">
            KINET <span className="text-amarillo">EAS</span>
          </h1>
          <p className="mt-1 text-sm text-texto-secundario">Energía y respaldo continuo</p>
        </div>

        <form onSubmit={manejarEnvio} className="space-y-4">
          <div>
            <label htmlFor="correo" className="mb-1 block text-sm font-medium text-marino">
              Correo
            </label>
            <input
              id="correo"
              name="correo"
              type="email"
              autoComplete="username"
              required
              placeholder="tu@correo.com"
              className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base outline-none focus:border-marino focus:ring-2 focus:ring-marino/20"
            />
          </div>

          <div>
            <label htmlFor="contrasena" className="mb-1 block text-sm font-medium text-marino">
              Contraseña
            </label>
            <div className="relative">
              <input
                id="contrasena"
                name="contrasena"
                type={mostrarContrasena ? "text" : "password"}
                autoComplete="current-password"
                required
                placeholder="••••••••"
                className="h-11 w-full rounded-lg border border-slate-200 px-3 pr-11 text-base outline-none focus:border-marino focus:ring-2 focus:ring-marino/20"
              />
              <button
                type="button"
                onClick={() => setMostrarContrasena((v) => !v)}
                aria-label={mostrarContrasena ? "Ocultar contraseña" : "Mostrar contraseña"}
                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-texto-secundario"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-5 w-5"
                  aria-hidden="true"
                >
                  {mostrarContrasena ? (
                    <>
                      <path d="M9.9 4.24A9.1 9.1 0 0 1 12 4c7 0 11 8 11 8a17.4 17.4 0 0 1-3.17 4.36M6.1 6.1C3.3 7.87 1 12 1 12s4 8 11 8a9.3 9.3 0 0 0 4.9-1.36M9.9 9.9a3 3 0 1 0 4.2 4.2" />
                      <path d="M1 1l22 22" />
                    </>
                  ) : (
                    <>
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z" />
                      <circle cx="12" cy="12" r="3" />
                    </>
                  )}
                </svg>
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={enviando}
            className="h-11 w-full rounded-lg bg-marino font-semibold text-white transition hover:bg-marino-700 disabled:opacity-60"
          >
            {enviando ? "Ingresando..." : "Ingresar"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-texto-secundario">
          ¿No tenés cuenta? Pedile al administrador que te cree un usuario.
        </p>
      </div>
    </main>
  );
}
