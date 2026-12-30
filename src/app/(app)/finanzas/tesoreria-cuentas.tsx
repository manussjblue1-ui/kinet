"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { formatearGs } from "@/lib/calculo/formato";

export interface CuentaConSaldo {
  id: string;
  nombre: string;
  diseno: "azul" | "continental";
  saldoInicialGs: number;
  saldoGs: number;
  actualizadoPorNombre: string | null;
  actualizadoEn: string;
}

function formatearFechaHora(iso: string): string {
  return new Date(iso).toLocaleString("es-PY", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

const ESTILO_DISENO: Record<CuentaConSaldo["diseno"], { fondo: string; acento: string }> = {
  azul: {
    fondo: "linear-gradient(135deg, #0f1f42 0%, #142850 55%, #1d3a6e 100%)",
    acento: "#f5c542",
  },
  continental: {
    fondo: "linear-gradient(135deg, #0a3a7a 0%, #0f4fa0 55%, #1565c0 100%)",
    acento: "#ffd54a",
  },
};

function IconoChip() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-5 w-5 text-white/85">
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="M3 9.5h18 M3 14.5h18 M9 5v14 M15 5v14" />
    </svg>
  );
}

function IconoContactless() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="h-5 w-5 rotate-90 text-white/70">
      <path d="M8.5 7.5a7 7 0 0 1 0 9 M11.5 10a3 3 0 0 1 0 4 M5.5 5a11 11 0 0 1 0 14" />
    </svg>
  );
}

function IconoRayo() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 text-white/80">
      <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" />
    </svg>
  );
}

function TarjetaCuenta({ cuenta }: { cuenta: CuentaConSaldo }) {
  const estilo = ESTILO_DISENO[cuenta.diseno];
  return (
    <div
      className="relative flex aspect-[16/10] w-full flex-col justify-between overflow-hidden rounded-2xl p-5 text-white shadow-lg shadow-black/25"
      style={{ background: estilo.fondo }}
    >
      <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-12 h-48 w-28 rotate-12 opacity-20" style={{ background: estilo.acento }} />
      <div aria-hidden="true" className="pointer-events-none absolute -right-2 -top-6 h-48 w-10 rotate-12 opacity-10" style={{ background: estilo.acento }} />

      <div className="flex items-start justify-between">
        <IconoChip />
        <IconoContactless />
      </div>

      <div>
        <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-white/70">
          <IconoRayo />
          {cuenta.nombre}
        </p>
        <p className="mt-1 text-2xl font-bold tabular-nums">{formatearGs(cuenta.saldoGs)}</p>
      </div>
    </div>
  );
}

function FormularioEditarCuenta({
  cuenta,
  onListo,
  onCancelar,
}: {
  cuenta: CuentaConSaldo;
  onListo: () => void;
  onCancelar: () => void;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);

    const formData = new FormData(evento.currentTarget);
    const nombre = String(formData.get("nombre") ?? "").trim();
    const saldoInicial = Math.round(Number(formData.get("saldoInicialGs") ?? 0));
    if (!nombre) return setError("El nombre es obligatorio");
    if (Number.isNaN(saldoInicial)) return setError("El saldo inicial no es válido");

    setEnviando(true);
    const supabase = createClient();
    const { error: errorDb } = await supabase
      .from("cuentas")
      .update({ nombre, saldo_inicial_gs: saldoInicial })
      .eq("id", cuenta.id);
    setEnviando(false);

    if (errorDb) return setError("No se pudo guardar");

    toast.success("Cuenta actualizada");
    onListo();
    router.refresh();
  }

  return (
    <form onSubmit={guardar} className="space-y-2 rounded-xl bg-white p-3 shadow-sm">
      <label className="block space-y-0.5 text-xs text-texto-secundario">
        Nombre
        <input
          name="nombre"
          required
          defaultValue={cuenta.nombre}
          className="h-10 w-full rounded-lg border border-slate-200 px-2 text-sm text-marino"
        />
      </label>
      <label className="block space-y-0.5 text-xs text-texto-secundario">
        Saldo inicial (Gs.)
        <input
          name="saldoInicialGs"
          type="number"
          step="1"
          defaultValue={cuenta.saldoInicialGs}
          className="h-10 w-full rounded-lg border border-slate-200 px-2 text-sm text-marino"
        />
      </label>
      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" disabled={enviando} className="h-9 rounded-lg bg-marino px-4 text-xs font-semibold text-white disabled:opacity-60">
          {enviando ? "Guardando..." : "Guardar"}
        </button>
        <button type="button" onClick={onCancelar} className="h-9 rounded-lg px-3 text-xs font-medium text-texto-secundario">
          Cancelar
        </button>
      </div>
    </form>
  );
}

export function TesoreriaCuentas({ cuentas }: { cuentas: CuentaConSaldo[] }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [activo, setActivo] = useState(0);
  const [editandoId, setEditandoId] = useState<string | null>(null);

  if (cuentas.length === 0) return null;

  function manejarScroll() {
    const el = scrollerRef.current;
    if (!el) return;
    const indice = Math.round(el.scrollLeft / el.clientWidth);
    setActivo(Math.max(0, Math.min(cuentas.length - 1, indice)));
  }

  function irA(indice: number) {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollTo({ left: indice * el.clientWidth, behavior: "smooth" });
  }

  const cuentaActiva = cuentas[activo];

  return (
    <section className="space-y-2">
      <h2 className="text-sm font-semibold text-marino">Tesorería</h2>

      {/* Carrusel con scroll-snap: arranca mostrando la tarjeta activa con la
          siguiente asomando al costado (w-[88%]); deslizar actualiza "activo"
          vía el scroll, sin ninguna librería extra. */}
      <div
        ref={scrollerRef}
        onScroll={manejarScroll}
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {cuentas.map((c) => (
          <div key={c.id} className="w-[88%] shrink-0 snap-center">
            <TarjetaCuenta cuenta={c} />
          </div>
        ))}
      </div>

      {cuentas.length > 1 && (
        <div className="flex justify-center gap-1.5">
          {cuentas.map((c, i) => (
            <button
              key={c.id}
              type="button"
              onClick={() => irA(i)}
              aria-label={`Ver ${c.nombre}`}
              className={`h-1.5 rounded-full transition-all ${i === activo ? "w-5 bg-marino" : "w-1.5 bg-slate-300"}`}
            />
          ))}
        </div>
      )}

      {editandoId === cuentaActiva.id ? (
        <FormularioEditarCuenta cuenta={cuentaActiva} onListo={() => setEditandoId(null)} onCancelar={() => setEditandoId(null)} />
      ) : (
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setEditandoId(cuentaActiva.id)}
            className="flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-marino hover:underline"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
              <path d="M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
            Editar {cuentaActiva.nombre}
          </button>
          {cuentaActiva.actualizadoPorNombre && (
            <p className="text-[11px] text-texto-secundario">
              Últ. modificación: {cuentaActiva.actualizadoPorNombre} · {formatearFechaHora(cuentaActiva.actualizadoEn)}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
