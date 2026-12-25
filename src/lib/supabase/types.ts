/**
 * Tipos escritos a mano, verificados contra el schema real de Supabase (generate_typescript_types)
 * el 2026-12-21: coinciden columna por columna. Se mantienen a mano a propósito en vez del output
 * del generador porque acá los `text` con `check` quedan tipados con sus literales exactos
 * (ej. "servicio" | "mano_obra" | "repuesto") en lugar de `string` genérico.
 */

type IvaTipo = "10" | "5" | "exento";
type RolPerfil = "admin" | "operador";
type EstadoCotizacion = "borrador" | "enviada" | "aceptada" | "rechazada";
type TipoCatalogoItem = "servicio" | "mano_obra" | "repuesto";
type TipoServicio = "instalacion" | "mantenimiento" | "reparacion" | "diagnostico" | "otro";
type EstadoServicio = "pendiente" | "en_curso" | "completado" | "cancelado";
type TipoEgreso = "material" | "operativo";
export type CalculoItem = { descripcion: string; montoGs: number; costoGs?: number; gananciaPct?: number };

export type Database = {
  public: {
    Tables: {
      organizaciones: {
        Row: {
          id: string;
          nombre: string;
          ruc: string | null;
          telefono: string | null;
          correo: string | null;
          direccion: string | null;
          eslogan: string | null;
          logo_path: string | null;
          firmante_nombre: string | null;
          firmante_cargo: string | null;
          creado_en: string;
          actualizado_en: string;
        };
        Insert: Partial<Database["public"]["Tables"]["organizaciones"]["Row"]>;
        Update: Partial<Database["public"]["Tables"]["organizaciones"]["Row"]>;
        Relationships: [];
      };
      configuracion: {
        Row: {
          organizacion_id: string;
          prefijo_cotizacion: string;
          siguiente_numero: number;
          iva_defecto: IvaTipo;
          precios_incluyen_iva: boolean;
          redondeo_gs: number;
          validez_dias_defecto: number;
          condicion_pago_defecto: string;
          entrega_defecto: string;
          texto_intro_defecto: string;
          descuento_primer_servicio_pct: number;
          actualizado_en: string;
        };
        Insert: Partial<Database["public"]["Tables"]["configuracion"]["Row"]>;
        Update: Partial<Database["public"]["Tables"]["configuracion"]["Row"]>;
        Relationships: [];
      };
      perfiles: {
        Row: {
          id: string;
          organizacion_id: string;
          rol: RolPerfil;
          nombre: string;
          activo: boolean;
          creado_en: string;
        };
        Insert: Partial<Database["public"]["Tables"]["perfiles"]["Row"]> & { id: string };
        Update: Partial<Database["public"]["Tables"]["perfiles"]["Row"]>;
        Relationships: [];
      };
      clientes: {
        Row: {
          id: string;
          organizacion_id: string;
          nombre: string;
          ruc: string | null;
          telefono: string | null;
          correo: string | null;
          notas: string | null;
          activo: boolean;
          creado_por: string | null;
          creado_en: string;
          actualizado_en: string;
        };
        Insert: Partial<Database["public"]["Tables"]["clientes"]["Row"]> & { nombre: string };
        Update: Partial<Database["public"]["Tables"]["clientes"]["Row"]>;
        Relationships: [];
      };
      ubicaciones: {
        Row: {
          id: string;
          organizacion_id: string;
          cliente_id: string;
          nombre: string | null;
          direccion: string | null;
          ciudad: string | null;
          referencia: string | null;
          lat: number | null;
          lng: number | null;
          creado_en: string;
        };
        Insert: Partial<Database["public"]["Tables"]["ubicaciones"]["Row"]> & { cliente_id: string };
        Update: Partial<Database["public"]["Tables"]["ubicaciones"]["Row"]>;
        Relationships: [];
      };
      catalogo_items: {
        Row: {
          id: string;
          organizacion_id: string;
          tipo: TipoCatalogoItem;
          nombre: string;
          descripcion: string | null;
          kva: number | null;
          precio_gs: number;
          iva_tipo: IvaTipo;
          observaciones_default: string[];
          plazo_default: string | null;
          activo: boolean;
          cantidad_stock: number;
          creado_en: string;
          actualizado_en: string;
        };
        Insert: Partial<Database["public"]["Tables"]["catalogo_items"]["Row"]> & { nombre: string; tipo: TipoCatalogoItem };
        Update: Partial<Database["public"]["Tables"]["catalogo_items"]["Row"]>;
        Relationships: [];
      };
      cotizaciones: {
        Row: {
          id: string;
          organizacion_id: string;
          numero: number;
          codigo: string;
          fecha: string;
          cliente_id: string;
          ubicacion_id: string | null;
          atencion: string | null;
          texto_intro: string | null;
          descuento_pct: number;
          descuento_motivo: string | null;
          validez_dias: number;
          condicion_pago: string;
          entrega: string;
          observaciones: string[];
          estado: EstadoCotizacion;
          precios_incluyen_iva: boolean;
          redondeo_gs: number;
          subtotal_gs: number;
          descuento_gs: number;
          iva_gs: number;
          ajuste_redondeo_gs: number;
          total_gs: number;
          pdf_path: string | null;
          enviada_en: string | null;
          creado_por: string | null;
          creado_en: string;
          actualizado_en: string;
        };
        Insert: Partial<Database["public"]["Tables"]["cotizaciones"]["Row"]> & { cliente_id: string };
        Update: Partial<Database["public"]["Tables"]["cotizaciones"]["Row"]>;
        Relationships: [];
      };
      equipos: {
        Row: {
          id: string;
          organizacion_id: string;
          ubicacion_id: string;
          marca: string | null;
          modelo: string | null;
          kva: number | null;
          numero_serie: string | null;
          fecha_instalacion: string | null;
          proximo_mantenimiento: string | null;
          notas: string | null;
          activo: boolean;
          recordatorio_15_enviado: boolean;
          recordatorio_7_enviado: boolean;
          recordatorio_vencido_enviado: boolean;
          creado_en: string;
        };
        Insert: Partial<Database["public"]["Tables"]["equipos"]["Row"]> & { ubicacion_id: string };
        Update: Partial<Database["public"]["Tables"]["equipos"]["Row"]>;
        Relationships: [];
      };
      servicios: {
        Row: {
          id: string;
          organizacion_id: string;
          cliente_id: string;
          ubicacion_id: string | null;
          equipo_id: string | null;
          cotizacion_id: string | null;
          tipo: TipoServicio;
          es_reclamo: boolean;
          estado: EstadoServicio;
          fecha: string;
          descripcion: string | null;
          notas: string | null;
          tecnico_id: string | null;
          creado_por: string | null;
          creado_en: string;
          actualizado_en: string;
        };
        Insert: Partial<Database["public"]["Tables"]["servicios"]["Row"]> & { cliente_id: string; tipo: TipoServicio };
        Update: Partial<Database["public"]["Tables"]["servicios"]["Row"]>;
        Relationships: [];
      };
      archivos: {
        Row: {
          id: string;
          organizacion_id: string;
          servicio_id: string;
          path: string;
          thumb_path: string | null;
          bytes: number | null;
          creado_por: string | null;
          creado_en: string;
        };
        Insert: Partial<Database["public"]["Tables"]["archivos"]["Row"]> & { servicio_id: string; path: string };
        Update: Partial<Database["public"]["Tables"]["archivos"]["Row"]>;
        Relationships: [];
      };
      categorias_egreso: {
        Row: {
          id: string;
          organizacion_id: string;
          tipo: TipoEgreso;
          nombre: string;
          activo: boolean;
        };
        Insert: Partial<Database["public"]["Tables"]["categorias_egreso"]["Row"]> & { tipo: TipoEgreso; nombre: string };
        Update: Partial<Database["public"]["Tables"]["categorias_egreso"]["Row"]>;
        Relationships: [];
      };
      cobros: {
        Row: {
          id: string;
          organizacion_id: string;
          servicio_id: string;
          fecha: string;
          monto_gs: number;
          medio: string | null;
          nro_factura: string | null;
          creado_por: string | null;
          creado_en: string;
        };
        Insert: Partial<Database["public"]["Tables"]["cobros"]["Row"]> & { servicio_id: string; monto_gs: number };
        Update: Partial<Database["public"]["Tables"]["cobros"]["Row"]>;
        Relationships: [];
      };
      egresos: {
        Row: {
          id: string;
          organizacion_id: string;
          servicio_id: string | null;
          tipo: TipoEgreso;
          categoria_id: string | null;
          descripcion: string | null;
          monto_gs: number;
          fecha: string;
          proveedor: string | null;
          nro_factura: string | null;
          creado_por: string | null;
          creado_en: string;
        };
        Insert: Partial<Database["public"]["Tables"]["egresos"]["Row"]> & { tipo: TipoEgreso; monto_gs: number };
        Update: Partial<Database["public"]["Tables"]["egresos"]["Row"]>;
        Relationships: [];
      };
      suscripciones_push: {
        Row: {
          id: string;
          organizacion_id: string;
          perfil_id: string;
          endpoint: string;
          p256dh: string;
          auth: string;
          creado_en: string;
        };
        Insert: Partial<Database["public"]["Tables"]["suscripciones_push"]["Row"]> & {
          endpoint: string;
          p256dh: string;
          auth: string;
        };
        Update: Partial<Database["public"]["Tables"]["suscripciones_push"]["Row"]>;
        Relationships: [];
      };
      cotizacion_items: {
        Row: {
          id: string;
          organizacion_id: string;
          cotizacion_id: string;
          catalogo_item_id: string | null;
          orden: number;
          descripcion: string;
          plazo_entrega: string | null;
          cantidad: number;
          unidad: string;
          precio_unit_gs: number;
          iva_tipo: IvaTipo;
          total_linea_gs: number;
          oculto_en_pdf: boolean;
        };
        Insert: Partial<Database["public"]["Tables"]["cotizacion_items"]["Row"]> & {
          cotizacion_id: string;
          descripcion: string;
          precio_unit_gs: number;
        };
        Update: Partial<Database["public"]["Tables"]["cotizacion_items"]["Row"]>;
        Relationships: [];
      };
      calculos: {
        Row: {
          id: string;
          organizacion_id: string;
          cotizacion_id: string | null;
          nombre: string | null;
          items: CalculoItem[];
          total_gs: number;
          creado_por: string | null;
          creado_en: string;
          actualizado_en: string;
        };
        Insert: Partial<Database["public"]["Tables"]["calculos"]["Row"]>;
        Update: Partial<Database["public"]["Tables"]["calculos"]["Row"]>;
        Relationships: [];
      };
      movimientos_stock: {
        Row: {
          id: string;
          organizacion_id: string;
          catalogo_item_id: string;
          cotizacion_id: string | null;
          cantidad: number;
          creado_por: string | null;
          creado_en: string;
        };
        Insert: Partial<Database["public"]["Tables"]["movimientos_stock"]["Row"]>;
        Update: Partial<Database["public"]["Tables"]["movimientos_stock"]["Row"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      recalcular_cotizacion: { Args: { p_id: string }; Returns: void };
      descontar_stock: {
        Args: { p_item_id: string; p_cantidad: number; p_cotizacion_id?: string | null };
        Returns: void;
      };
      cliente_es_nuevo: { Args: { p_cliente: string }; Returns: boolean };
      resumen_finanzas: {
        Args: { p_desde: string; p_hasta: string };
        Returns: { cobrado: number; inversion: number; gastos: number; ganancia: number; cant_servicios: number }[];
      };
      finanzas_por_periodo: {
        Args: { p_granularidad: "day" | "week" | "month"; p_desde: string; p_hasta: string };
        Returns: { periodo: string; cobrado: number; inversion: number; gastos: number; ganancia: number }[];
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
