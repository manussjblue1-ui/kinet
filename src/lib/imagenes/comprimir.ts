const LADO_MAXIMO_PX = 1600;
const CALIDAD_INICIAL = 0.82;
const CALIDAD_MINIMA = 0.4;

export interface ImagenComprimida {
  blob: Blob;
  extension: "webp" | "jpeg";
}

/**
 * Carga el archivo como <img> (no con createImageBitmap): en Safari/iOS las fotos salen en
 * HEIC por defecto, y createImageBitmap no sabe decodificarlo en la mayoría de navegadores.
 * Un <img> sí, porque usa el decodificador de imágenes del sistema operativo.
 */
async function cargarImagen(archivo: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(archivo);
  try {
    const imagen = new Image();
    imagen.src = url;
    await new Promise<void>((resolve, reject) => {
      imagen.onload = () => resolve();
      imagen.onerror = () => reject(new Error("No se pudo leer esta imagen"));
    });
    return imagen;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function dibujarEnCanvas(imagen: HTMLImageElement, ladoMaximo: number): HTMLCanvasElement {
  const anchoOriginal = imagen.naturalWidth;
  const altoOriginal = imagen.naturalHeight;
  const escala = Math.min(1, ladoMaximo / Math.max(anchoOriginal, altoOriginal));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(anchoOriginal * escala);
  canvas.height = Math.round(altoOriginal * escala);
  const contexto = canvas.getContext("2d");
  if (!contexto) throw new Error("No se pudo preparar el lienzo para comprimir la imagen");
  contexto.drawImage(imagen, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function canvasABlob(canvas: HTMLCanvasElement, tipo: string, calidad: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, tipo, calidad));
}

/**
 * Redimensiona y recomprime una foto en el navegador antes de subirla (el bucket "servicios"
 * acepta hasta 500 KB). Reintenta bajando la calidad hasta entrar en el límite.
 */
export async function comprimirImagen(archivo: File, tamanoMaximoBytes: number): Promise<ImagenComprimida> {
  const bitmap = await cargarImagen(archivo);
  const canvas = dibujarEnCanvas(bitmap, LADO_MAXIMO_PX);

  const tipoSoportaWebp = (await canvasABlob(canvas, "image/webp", 0.92)) !== null;
  const tipo = tipoSoportaWebp ? "image/webp" : "image/jpeg";
  const extension: ImagenComprimida["extension"] = tipoSoportaWebp ? "webp" : "jpeg";

  let calidad = CALIDAD_INICIAL;
  let blob = await canvasABlob(canvas, tipo, calidad);

  while (blob && blob.size > tamanoMaximoBytes && calidad > CALIDAD_MINIMA) {
    calidad -= 0.12;
    blob = await canvasABlob(canvas, tipo, calidad);
  }

  if (!blob) throw new Error("No se pudo comprimir la imagen");
  if (blob.size > tamanoMaximoBytes) {
    throw new Error("La foto sigue siendo muy pesada incluso comprimida; probá con otra imagen");
  }

  return { blob, extension };
}
