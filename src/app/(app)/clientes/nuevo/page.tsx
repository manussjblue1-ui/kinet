import { ClienteForm } from "../cliente-form";
import { BotonVolver } from "@/components/boton-volver";

export default function PaginaNuevoCliente() {
  return (
    <div className="mx-auto max-w-2xl p-4 md:p-6">
      <BotonVolver href="/clientes" />
      <h1 className="mb-4 text-xl font-bold text-marino">Nuevo cliente</h1>
      <ClienteForm textoBoton="Crear cliente" />
    </div>
  );
}
