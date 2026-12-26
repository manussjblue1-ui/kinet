import { SkeletonPaginaLista } from "@/components/ui/skeleton";

export default function Cargando() {
  return <SkeletonPaginaLista conSaludo conResumen conBoton conBuscador conPestañas filas={6} />;
}
