"use client";

import { useState } from "react";
import type { ServicioId } from "@/lib/landing/contenido";
import type { ContactoEmpresa } from "./tipos";
import { Encabezado } from "./encabezado";
import { Hero } from "./hero";
import { FranjaBeneficios } from "./franja-beneficios";
import { Servicios } from "./servicios";
import { PorQueConfiar } from "./por-que-confiar";
import { ComoTrabajamos } from "./como-trabajamos";
import { Proyectos } from "./proyectos";
import { SolicitudPresupuesto } from "./solicitud-presupuesto";
import { Pie } from "./pie";

export function LandingPage({ contacto }: { contacto: ContactoEmpresa }) {
  const [servicioSeleccionado, setServicioSeleccionado] = useState<ServicioId | null>(null);

  function elegirServicio(id: ServicioId) {
    setServicioSeleccionado(id);
    document.getElementById("contacto")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-white">
      <Encabezado />
      <main>
        <Hero contacto={contacto} />
        <FranjaBeneficios />
        <Servicios onElegirServicio={elegirServicio} />
        <PorQueConfiar />
        <ComoTrabajamos />
        <Proyectos />
        <SolicitudPresupuesto contacto={contacto} servicioPreseleccionado={servicioSeleccionado} />
      </main>
      <Pie contacto={contacto} />
    </div>
  );
}
