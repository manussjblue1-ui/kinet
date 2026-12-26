import Image from "next/image";
import { MarcadorImagen } from "./marcador-imagen";

/** Si hay una imagen real cargada desde el panel Web, se muestra optimizada con next/image;
 * si no, se usa el marcador ilustrado (ver marcador-imagen.tsx). */
export function ImagenOMarcador({
  url,
  icono,
  etiqueta,
  className = "",
}: {
  url: string | null;
  icono: string;
  etiqueta: string;
  className?: string;
}) {
  if (!url) return <MarcadorImagen icono={icono} etiqueta={etiqueta} className={className} />;
  return (
    <div className={`relative overflow-hidden rounded-2xl bg-slate-100 ${className}`}>
      <Image src={url} alt={etiqueta} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
    </div>
  );
}
