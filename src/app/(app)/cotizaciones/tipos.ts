import type { IvaTipo } from "@/lib/calculo/cotizacion";

export interface UbicacionOpcion {
  id: string;
  clienteId: string;
  nombre: string | null;
  direccion: string | null;
}

export interface ClienteOpcion {
  id: string;
  nombre: string;
}

export interface CatalogoOpcion {
  id: string;
  tipo: "servicio" | "mano_obra" | "repuesto";
  nombre: string;
  descripcion: string | null;
  precioGs: number;
  ivaTipo: IvaTipo;
  observacionesDefault: string[];
  plazoDefault: string | null;
}

export interface ConfiguracionDefecto {
  preciosIncluyenIva: boolean;
  redondeoGs: 1 | 10 | 100 | 1000;
  validezDiasDefecto: number;
  condicionPagoDefecto: string;
  entregaDefecto: string;
  textoIntroDefecto: string;
}

export interface FilaItem {
  clave: string;
  catalogoItemId: string;
  descripcion: string;
  plazoEntrega: string;
  cantidad: number;
  unidad: string;
  precioUnitGs: number;
  ivaTipo: IvaTipo;
  ocultoEnPdf: boolean;
}
