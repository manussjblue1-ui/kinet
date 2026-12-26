"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import type { ServicioId } from "@/lib/landing/contenido";
import { solicitudPresupuestoSchema, construirEnlaceWhatsApp, construirMensajeSolicitud } from "@/lib/validaciones/landing";
import type { ContactoEmpresa, ContenidoLanding } from "./tipos";

const CAMPO =
  "h-11 w-full rounded-lg border border-slate-200 px-3 text-base text-marino outline-none focus-visible:border-marino focus-visible:ring-2 focus-visible:ring-marino/20";

export function FormularioPresupuesto({
  contacto,
  servicios,
  servicioPreseleccionado,
}: {
  contacto: ContactoEmpresa;
  servicios: ContenidoLanding["servicios"];
  servicioPreseleccionado: ServicioId | null;
}) {
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const tiposServicio = [...servicios.map((s) => ({ id: s.id, etiqueta: s.titulo })), { id: "otro", etiqueta: "Otro / no estoy seguro" }];

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);

    const formData = new FormData(evento.currentTarget);
    const parseo = solicitudPresupuestoSchema.safeParse({
      nombre: formData.get("nombre"),
      telefono: formData.get("telefono"),
      empresa: formData.get("empresa") ?? "",
      tipoServicio: formData.get("tipoServicio"),
      detalle: formData.get("detalle"),
    });
    if (!parseo.success) {
      setError(parseo.error.issues[0]?.message ?? "Revisá los datos del formulario");
      return;
    }

    setEnviando(true);
    const etiquetaServicio = tiposServicio.find((t) => t.id === parseo.data.tipoServicio)?.etiqueta ?? parseo.data.tipoServicio;
    const mensaje = construirMensajeSolicitud(parseo.data, etiquetaServicio);
    const enlace = construirEnlaceWhatsApp(contacto.telefono, mensaje);

    // No se crea ningún registro en el sistema (cliente/presupuesto/finanzas):
    // el único destino de esta solicitud es el WhatsApp oficial de KINET.
    window.open(enlace, "_blank", "noopener,noreferrer");
    setEnviando(false);
    toast.success("Te llevamos a WhatsApp para enviar tu solicitud a KINET EAS.");
    evento.currentTarget.reset();
  }

  return (
    <form onSubmit={manejarEnvio} className="space-y-4 rounded-2xl bg-white p-6 shadow-xl shadow-black/10 sm:p-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="Nombre completo">
          <input name="nombre" required maxLength={120} placeholder="Ej.: Juan Pérez" className={CAMPO} />
        </Campo>
        <Campo etiqueta="Teléfono / WhatsApp">
          <input name="telefono" required type="tel" maxLength={30} placeholder="Ej.: 0981 234 567" className={CAMPO} />
        </Campo>
      </div>

      <Campo etiqueta="Empresa (opcional)">
        <input name="empresa" maxLength={120} placeholder="Nombre de tu empresa" className={CAMPO} />
      </Campo>

      <Campo etiqueta="Tipo de servicio">
        <select name="tipoServicio" required defaultValue={servicioPreseleccionado ?? ""} className={CAMPO}>
          <option value="" disabled>
            Elegí una opción...
          </option>
          {tiposServicio.map((tipo) => (
            <option key={tipo.id} value={tipo.id}>
              {tipo.etiqueta}
            </option>
          ))}
        </select>
      </Campo>

      <Campo etiqueta="Detalle de la necesidad">
        <textarea
          name="detalle"
          required
          rows={4}
          maxLength={1000}
          placeholder="Contanos brevemente qué necesitás, el equipo o la instalación involucrada, y la urgencia."
          className="w-full rounded-lg border border-slate-200 p-3 text-base text-marino outline-none focus-visible:border-marino focus-visible:ring-2 focus-visible:ring-marino/20"
        />
      </Campo>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={enviando}
        className="flex min-h-[48px] w-full items-center justify-center rounded-lg bg-amarillo text-sm font-semibold text-marino shadow-sm transition hover:brightness-95 disabled:opacity-60"
      >
        {enviando ? "Abriendo WhatsApp..." : "Enviar solicitud"}
      </button>
      <p className="text-center text-xs text-texto-secundario">
        Al enviar, se abre WhatsApp con tu solicitud redactada para que la confirmes y nos la envíes.
      </p>
    </form>
  );
}

function Campo({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-marino">{etiqueta}</span>
      {children}
    </label>
  );
}
