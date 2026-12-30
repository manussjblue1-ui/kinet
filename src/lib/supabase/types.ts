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
type DisenoCuenta = "azul" | "continental";
type UnidadInventario = "unidades" | "galones" | "litros" | "kilogramos" | "metros" | "cajas";
type TipoMovimientoInventario = "entrada_inicial" | "reposicion" | "consumo" | "ajuste" | "reversion" | "regularizacion_costo";
export type CalculoItem = { descripcion: string; montoGs: number; costoGs?: number; gananciaPct?: number };
export type ServicioLanding = { id: string; titulo: string; descripcion: string; imagen_path?: string | null };
export type BeneficioLanding = { titulo: string };
export type AtributoLanding = { titulo: string };
export type PasoLanding = { titulo: string; descripcion: string };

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
          capacidades_kva: number[];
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
          actualizado_por: string | null;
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
          cuenta_id: string | null;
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
          medio: string | null;
          nro_factura: string | null;
          cuenta_id: string | null;
          creado_por: string | null;
          creado_en: string;
        };
        Insert: Partial<Database["public"]["Tables"]["egresos"]["Row"]> & { tipo: TipoEgreso; monto_gs: number };
        Update: Partial<Database["public"]["Tables"]["egresos"]["Row"]>;
        Relationships: [];
      };
      cuentas: {
        Row: {
          id: string;
          organizacion_id: string;
          nombre: string;
          diseno: DisenoCuenta;
          saldo_inicial_gs: number;
          orden: number;
          creado_en: string;
          actualizado_por: string | null;
          actualizado_en: string;
        };
        Insert: Partial<Database["public"]["Tables"]["cuentas"]["Row"]>;
        Update: Partial<Database["public"]["Tables"]["cuentas"]["Row"]>;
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
      inventario_materiales: {
        Row: {
          id: string;
          organizacion_id: string;
          catalogo_item_id: string | null;
          nombre: string;
          categoria: string | null;
          unidad_medida: UnidadInventario;
          permite_decimales: boolean;
          cantidad_disponible: number;
          cantidad_con_costo: number;
          valor_conocido_gs: number;
          cantidad_sin_costo: number;
          costo_promedio_gs: number | null;
          valoracion_incompleta: boolean;
          activo: boolean;
          clave_creacion: string | null;
          payload_creacion: Record<string, unknown> | null;
          creado_en: string;
          actualizado_en: string;
        };
        Insert: Partial<Database["public"]["Tables"]["inventario_materiales"]["Row"]> & { nombre: string; unidad_medida: UnidadInventario };
        Update: Partial<Database["public"]["Tables"]["inventario_materiales"]["Row"]>;
        Relationships: [];
      };
      movimientos_inventario: {
        Row: {
          id: string;
          organizacion_id: string;
          material_id: string;
          tipo: TipoMovimientoInventario;
          cantidad: number;
          cantidad_con_costo: number;
          costo_unitario_gs: number | null;
          costo_total_gs: number | null;
          costo_desconocido: boolean;
          existencias_anteriores: number;
          existencias_posteriores: number;
          valor_anterior_gs: number;
          valor_posterior_gs: number;
          fecha_efectiva: string;
          creado_en: string;
          creado_por: string | null;
          cotizacion_id: string | null;
          proveedor: string | null;
          observaciones: string | null;
          movimiento_original_id: string | null;
          clave_idempotencia: string | null;
          payload_idempotencia: Record<string, unknown> | null;
        };
        Insert: Partial<Database["public"]["Tables"]["movimientos_inventario"]["Row"]> & { material_id: string; tipo: TipoMovimientoInventario };
        Update: Partial<Database["public"]["Tables"]["movimientos_inventario"]["Row"]>;
        Relationships: [];
      };
      asignaciones_egreso_inventario: {
        Row: {
          id: string;
          organizacion_id: string;
          egreso_id: string;
          movimiento_id: string;
          monto_asignado_gs: number;
          creado_en: string;
          creado_por: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["asignaciones_egreso_inventario"]["Row"]> & { egreso_id: string; movimiento_id: string; monto_asignado_gs: number };
        Update: Partial<Database["public"]["Tables"]["asignaciones_egreso_inventario"]["Row"]>;
        Relationships: [];
      };
      landing_contenido: {
        Row: {
          id: string;
          organizacion_id: string;
          hero_etiqueta: string;
          hero_titulo_linea1: string;
          hero_titulo_linea2: string;
          hero_descripcion: string;
          hero_imagen_path: string | null;
          servicios: ServicioLanding[];
          beneficios: BeneficioLanding[];
          atributos_confianza: AtributoLanding[];
          como_trabajamos_imagen_path: string | null;
          pasos_trabajo: PasoLanding[];
          proyectos_descripcion: string;
          proyectos_imagenes: string[];
          actualizado_en: string;
        };
        Insert: Partial<Database["public"]["Tables"]["landing_contenido"]["Row"]> & { organizacion_id: string };
        Update: Partial<Database["public"]["Tables"]["landing_contenido"]["Row"]>;
        Relationships: [];
      };
    };
    Views: {
      v_inventario_materiales: {
        Row: {
          id: string;
          catalogo_item_id: string | null;
          nombre: string;
          categoria: string | null;
          unidad_medida: UnidadInventario;
          permite_decimales: boolean;
          cantidad_disponible: number;
          activo: boolean;
          costo_promedio_gs: number | null;
          valor_conocido_gs: number | null;
          valoracion_incompleta: boolean;
          creado_en: string;
          actualizado_en: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      v_movimientos_inventario: {
        Row: {
          id: string;
          material_id: string;
          tipo: TipoMovimientoInventario;
          cantidad: number;
          fecha_efectiva: string;
          creado_en: string;
          cotizacion_id: string | null;
          observaciones: string | null;
          movimiento_original_id: string | null;
          costo_unitario_gs: number | null;
          costo_total_gs: number | null;
          costo_desconocido: boolean;
          existencias_anteriores: number | null;
          existencias_posteriores: number | null;
          tiene_egreso_vinculado: boolean;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
    };
    Functions: {
      recalcular_cotizacion: { Args: { p_id: string }; Returns: void };
      descontar_stock: {
        Args: { p_item_id: string; p_cantidad: number; p_cotizacion_id?: string | null };
        Returns: void;
      };
      crear_material_inventario: {
        Args: {
          p_nombre: string;
          p_categoria: string | null;
          p_unidad: UnidadInventario;
          p_permite_decimales: boolean;
          p_catalogo_item_id?: string | null;
          p_cantidad_inicial?: number;
          p_costo_inicial_gs?: number | null;
          p_fecha_efectiva?: string;
          p_proveedor?: string | null;
          p_observaciones?: string | null;
          p_clave_idempotencia?: string | null;
        };
        Returns: string;
      };
      registrar_movimiento_inventario: {
        Args: {
          p_material_id: string;
          p_tipo: "entrada_inicial" | "reposicion" | "consumo" | "ajuste";
          p_cantidad: number;
          p_costo_unitario_gs: number | null;
          p_fecha_efectiva: string;
          p_cotizacion_id?: string | null;
          p_observaciones?: string | null;
          p_proveedor?: string | null;
          p_modo_financiero?: "solo_inventario" | "nuevo_egreso" | "egreso_existente";
          p_egreso_id?: string | null;
          p_monto_egreso_gs?: number | null;
          p_medio_egreso?: string | null;
          p_clave_idempotencia?: string | null;
        };
        Returns: Record<string, unknown>;
      };
      regularizar_costo_inventario: {
        Args: { p_material_id: string; p_costo_unitario_gs: number; p_fecha_efectiva: string; p_observaciones: string; p_clave_idempotencia?: string | null };
        Returns: string;
      };
      archivar_material_inventario: {
        Args: { p_material_id: string; p_archivar?: boolean };
        Returns: void;
      };
      migrar_saldo_catalogo_a_inventario: {
        Args: { p_catalogo_item_id: string; p_unidad: UnidadInventario; p_permite_decimales: boolean; p_clave_idempotencia?: string | null };
        Returns: string;
      };
      revertir_movimiento_inventario: {
        Args: { p_movimiento_id: string; p_fecha_efectiva: string; p_observaciones: string; p_clave_idempotencia?: string | null };
        Returns: string;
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
