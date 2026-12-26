// De más grande a más chico (proporcional al lado máximo pedido): primero se intenta
// mantener resolución y solo bajar calidad; si ni la calidad mínima entra en el límite
// (fotos con mucho detalle: metal, cableado, texturas), se pasa al siguiente lado más
// chico y se repite. Esto evita que una foto nítida pero "pesada de comprimir" quede
// rechazada de entrada.
const RATIOS_LADO = [1, 0.8, 0.64, 0.5, 0.4, 0.3, 0.22];
const CALIDADES_CANDIDATAS = [0.82, 0.7, 0.58, 0.46, 0.34, 0.25];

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

/** Algunos navegadores sin soporte real de WebP devuelven igual un blob (PNG) en vez de null. */
async function soportaWebpReal(): Promise<boolean> {
  const canvas = document.createElement("canvas");
  canvas.width = 2;
  canvas.height = 2;
  const blob = await canvasABlob(canvas, "image/webp", 0.8);
  return blob !== null && blob.type === "image/webp";
}

/**
 * Redimensiona y recomprime una foto en el navegador antes de subirla. Prueba lado x calidad
 * de mayor a menor (el lado de partida es `ladoMaximoPx`, 1600 por defecto — bajalo para
 * imágenes que se muestran chicas, ej. miniaturas) hasta entrar en `tamanoMaximoBytes`;
 * se queda con el intento más liviano si ninguno entra, y ahí sí rechaza.
 */
export async function comprimirImagen(
  archivo: File,
  tamanoMaximoBytes: number,
  ladoMaximoPx = 1600,
): Promise<ImagenComprimida> {
  const imagen = await cargarImagen(archivo);
  const usarWebp = await soportaWebpReal();
  const tipo = usarWebp ? "image/webp" : "image/jpeg";
  const extension: ImagenComprimida["extension"] = usarWebp ? "webp" : "jpeg";

  let masLiviano: Blob | null = null;

  for (const ratio of RATIOS_LADO) {
    const canvas = dibujarEnCanvas(imagen, Math.round(ladoMaximoPx * ratio));

    for (const calidad of CALIDADES_CANDIDATAS) {
      const blob = await canvasABlob(canvas, tipo, calidad);
      if (!blob) continue;
      if (!masLiviano || blob.size < masLiviano.size) masLiviano = blob;
      if (blob.size <= tamanoMaximoBytes) {
        return { blob, extension };
      }
    }
  }

  if (!masLiviano) throw new Error("No se pudo comprimir la imagen");
  throw new Error(
    `La foto sigue pesando ${Math.round(masLiviano.size / 1024)} KB incluso muy reducida; probá sacarla con menos resolución o recortarla`,
  );
}
