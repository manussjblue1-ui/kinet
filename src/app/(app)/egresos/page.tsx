import { createClient } from "@/lib/supabase/server";
import { obtenerPerfilActual } from "@/lib/auth";
import { EgresosLista, NuevoEgresoGeneral, type EgresoFila } from "./egresos-lista";

const POR_PAGINA = 30;

export default async function PaginaEgresos({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string }>;
}) {
  const { pagina: paginaParam } = await searchParams;
  const pagina = Math.max(1, Number(paginaParam) || 1);
  const desde = (pagina - 1) * POR_PAGINA;
  const hasta = desde + POR_PAGINA - 1;

  const [perfil, supabase] = await Promise.all([obtenerPerfilActual(), createClient()]);
  const esAdmin = perfil?.rol === "admin";

  const { data: categorias } = await supabase.from("categorias_egreso").select("id, tipo, nombre").eq("activo", true).order("nombre");

  let egresos: EgresoFila[] = [];
  let totalGs = 0;

  if (esAdmin) {
    const { data } = await supabase
      .from("egresos")
      .select("id, tipo, categoria_id, descripcion, monto_gs, fecha, proveedor, nro_factura")
      .is("servicio_id", null)
      .order("fecha", { ascending: false })
      .range(desde, hasta);
    egresos = data ?? [];
    totalGs = egresos.reduce((suma, e) => suma + e.monto_gs, 0);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4 p-4 md:p-6">
      <h1 className="text-xl font-bold text-marino">Egresos</h1>
      <p className="text-sm text-texto-secundario">
        Gastos generales del taller, no atados a un servicio puntual (combustible, viáticos, materiales de stock, etc.).
        Para gastos de un trabajo específico, registralos desde la ficha del cliente, en el servicio correspondiente.
      </p>

      {esAdmin ? (
        <EgresosLista egresos={egresos} categorias={categorias ?? []} totalGs={totalGs} />
      ) : (
        <p className="text-sm text-texto-secundario">
          Podés registrar gastos, pero solo un administrador puede ver el historial y los totales.
        </p>
      )}

      <NuevoEgresoGeneral categorias={categorias ?? []} />
    </div>
  );
}
