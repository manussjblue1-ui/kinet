import type { Database } from "@/lib/supabase/types";
import { ListaTitulosForm } from "./lista-titulos-form";

type FilaLanding = Database["public"]["Tables"]["landing_contenido"]["Row"];

const ETIQUETAS = ["Beneficio 1", "Beneficio 2", "Beneficio 3", "Beneficio 4"];

export function BeneficiosForm({ fila }: { fila: FilaLanding }) {
  return <ListaTitulosForm fila={fila} columna="beneficios" titulo="Beneficios" valores={fila.beneficios} etiquetasCampo={ETIQUETAS} />;
}
