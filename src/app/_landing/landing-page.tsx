"use client";

import { useState } from "react";
import type { ServicioId } from "@/lib/landing/contenido";
import type { ContactoEmpresa, ContenidoLanding } from "./tipos";
import { Encabezado } from "./encabezado";
import { Hero } from "./hero";
import { FranjaBeneficios } from "./franja-beneficios";
import { Servicios } from "./servicios";
import { PorQueConfiar } from "./por-que-confiar";
import { ComoTrabajamos } from "./como-trabajamos";
import { Proyectos } from "./proyectos";
import { SolicitudPresupuesto } from "./solicitud-presupuesto";
import { Pie } from "./pie";
import { BotonWhatsAppFlotante } from "./boton-whatsapp-flotante";

export function LandingPage({ contenido, contacto }: { contenido: ContenidoLanding; contacto: ContactoEmpresa }) {
  const [servicioSeleccionado, setServicioSeleccionado] = useState<ServicioId | null>(null);

  function elegirServicio(id: ServicioId) {
    setServicioSeleccionado(id);
    document.getElementById("contacto")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-white">
      <Encabezado />
      <main>
        <Hero contenido={contenido} contacto={contacto} />
        <FranjaBeneficios beneficios={contenido.beneficios} />
        <Servicios servicios={contenido.servicios} onElegirServicio={elegirServicio} />
        <PorQueConfiar atributos={contenido.atributosConfianza} />
        <ComoTrabajamos pasos={contenido.pasosTrabajo} imagenUrl={contenido.comoTrabajamosImagenUrl} />
        <Proyectos descripcion={contenido.proyectosDescripcion} imagenesUrls={contenido.proyectosImagenesUrls} />
        <SolicitudPresupuesto contacto={contacto} servicios={contenido.servicios} servicioPreseleccionado={servicioSeleccionado} />
      </main>
      <Pie contacto={contacto} />
      <BotonWhatsAppFlotante contacto={contacto} />
    </div>
  );
}
