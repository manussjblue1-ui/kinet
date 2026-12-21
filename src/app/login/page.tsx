"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { loginSchema } from "@/lib/validaciones/auth";

export default function PaginaLogin() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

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

    router.push("/");
    router.refresh();
  }

  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-sm">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-marino">KINET EAS</h1>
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
            <input
              id="contrasena"
              name="contrasena"
              type="password"
              autoComplete="current-password"
              required
              placeholder="••••••••"
              className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base outline-none focus:border-marino focus:ring-2 focus:ring-marino/20"
            />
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
