import type { Database } from "@/lib/supabase/types";
import { ListaTitulosForm } from "./lista-titulos-form";

type FilaLanding = Database["public"]["Tables"]["landing_contenido"]["Row"];

const ETIQUETAS = ["Atributo 1", "Atributo 2", "Atributo 3", "Atributo 4"];

export function AtributosForm({ fila }: { fila: FilaLanding }) {
  return (
    <ListaTitulosForm
      fila={fila}
      columna="atributos_confianza"
      titulo="Por qué confiar en KINET EAS"
      valores={fila.atributos_confianza}
      etiquetasCampo={ETIQUETAS}
    />
  );
}
