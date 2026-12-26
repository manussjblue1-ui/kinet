import { SkeletonPaginaLista } from "@/components/ui/skeleton";

export default function Cargando() {
  return <SkeletonPaginaLista conBoton conBuscador conPestañas filas={6} />;
}
