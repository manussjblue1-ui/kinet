import { Document, Page, View, Text, Image, StyleSheet } from "@react-pdf/renderer";
import { numeroALetras } from "@/lib/calculo/numero-a-letras";

const MARINO = "#162b5a";
const AMARILLO = "#f2c23e";
const TEXTO_SECUNDARIO = "#4a5878";
const BORDE = "#d7dce6";
const FONDO_CLARO = "#f3f6fb";

/** Número de guaraníes sin decimales, sin el sufijo "Gs." (el encabezado de columna ya lo indica). */
function numGs(valor: number): string {
  return new Intl.NumberFormat("es-PY", { maximumFractionDigits: 0 }).format(valor);
}

function gsPrefijo(valor: number): string {
  return `GS ${numGs(valor)}`;
}

function frasemontoEnLetras(valor: number): string {
  const palabras = numeroALetras(valor);
  return `Son en Guaraníes: ${palabras.charAt(0).toUpperCase()}${palabras.slice(1)} guaraníes.-`;
}

function dosDigitos(n: number): string {
  return Number.isInteger(n) && n >= 0 && n < 100 ? String(n).padStart(2, "0") : String(n);
}

const estilos = StyleSheet.create({
  pagina: { paddingTop: 36, paddingHorizontal: 36, paddingBottom: 56, fontSize: 10, color: MARINO, fontFamily: "Helvetica" },
  filaEncabezado: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  logo: { width: 130, objectFit: "contain" },
  nombreOrgFila: { flexDirection: "row", justifyContent: "flex-end" },
  nombreOrgNavy: { fontSize: 13, fontFamily: "Helvetica-Bold", color: MARINO },
  nombreOrgAmarillo: { fontSize: 13, fontFamily: "Helvetica-Bold", color: AMARILLO },
  eslogan: { fontSize: 7.5, color: TEXTO_SECUNDARIO, textAlign: "right", marginTop: 2, textTransform: "uppercase" },
  datosOrg: { fontSize: 7.5, color: TEXTO_SECUNDARIO, textAlign: "right", marginTop: 2 },
  lineaNavy: { height: 1.5, backgroundColor: MARINO, marginTop: 10, marginBottom: 14 },
  lineaNavyGruesa: { height: 2, backgroundColor: MARINO, marginTop: 6, marginBottom: 14 },
  titulo: { fontSize: 20, fontFamily: "Helvetica-Bold", color: MARINO, textTransform: "uppercase" },
  subtitulo: { fontSize: 9.5, color: TEXTO_SECUNDARIO, marginTop: 2 },
  grilla: { borderWidth: 1, borderColor: BORDE, marginBottom: 12 },
  grillaFila: { flexDirection: "row" },
  grillaCelda: { flex: 1, borderWidth: 1, borderColor: BORDE, padding: 7 },
  grillaEtiqueta: { fontSize: 7.5, fontFamily: "Helvetica-Bold", color: MARINO, textTransform: "uppercase" },
  grillaValor: { fontSize: 9.5, color: MARINO, marginTop: 2 },
  ubicacionTexto: { fontSize: 8.5, color: TEXTO_SECUNDARIO, marginTop: -6, marginBottom: 12 },
  cajaAtencion: { backgroundColor: FONDO_CLARO, borderRadius: 3, padding: 10, marginBottom: 14 },
  cajaAtencionTitulo: { fontSize: 9, fontFamily: "Helvetica-Bold", color: MARINO, marginBottom: 4, textTransform: "uppercase" },
  cajaAtencionTexto: { fontSize: 9.5, color: TEXTO_SECUNDARIO, lineHeight: 1.4 },
  seccion: { marginBottom: 14 },
  tituloSeccion: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  numeroSeccion: {
    backgroundColor: AMARILLO,
    color: MARINO,
    fontFamily: "Helvetica-Bold",
    fontSize: 9,
    width: 18,
    height: 18,
    textAlign: "center",
    paddingTop: 4,
    borderRadius: 2,
  },
  puntoSeccion: { marginHorizontal: 6, color: MARINO, fontFamily: "Helvetica-Bold" },
  tituloTexto: { fontSize: 11, fontFamily: "Helvetica-Bold", color: MARINO, textTransform: "uppercase" },
  tablaHeader: {
    flexDirection: "row",
    backgroundColor: MARINO,
    color: "white",
    fontFamily: "Helvetica-Bold",
    fontSize: 8,
    paddingVertical: 6,
    paddingHorizontal: 5,
    textTransform: "uppercase",
  },
  tablaFila: {
    flexDirection: "row",
    borderWidth: 1,
    borderTopWidth: 0,
    borderColor: BORDE,
    paddingVertical: 7,
    paddingHorizontal: 5,
    fontSize: 9,
  },
  colItem: { width: "8%", fontFamily: "Helvetica-Bold" },
  colDescripcion: { width: "52%" },
  colCantidad: { width: "10%", textAlign: "right" },
  colPrecio: { width: "15%", textAlign: "right" },
  colTotal: { width: "15%", textAlign: "right", fontFamily: "Helvetica-Bold" },
  descripcionTitulo: { fontFamily: "Helvetica-Bold", color: MARINO },
  plazoTexto: { fontSize: 7.5, color: TEXTO_SECUNDARIO, marginTop: 2 },
  resumenCaja: { borderWidth: 1, borderColor: BORDE },
  filaResumen: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 7, paddingHorizontal: 8, fontSize: 9 },
  filaResumenTotal: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 9,
    paddingHorizontal: 8,
    backgroundColor: AMARILLO,
  },
  totalTexto: { fontSize: 11, fontFamily: "Helvetica-Bold", color: MARINO, textTransform: "uppercase" },
  montoLetras: { fontSize: 8.5, color: TEXTO_SECUNDARIO, marginTop: 6 },
  filaCondiciones: { flexDirection: "row", gap: 12 },
  colObservaciones: { flex: 1.3 },
  colCondicionesCaja: { flex: 1, backgroundColor: MARINO, borderRadius: 3, padding: 10 },
  observacionesTitulo: { fontSize: 9, fontFamily: "Helvetica-Bold", color: MARINO, marginBottom: 5, textTransform: "uppercase" },
  filaObservacion: { flexDirection: "row", alignItems: "flex-start", marginBottom: 3 },
  puntoObservacion: { width: 4, height: 4, borderRadius: 2, backgroundColor: AMARILLO, marginTop: 3.5, marginRight: 5 },
  textoObservacion: { flex: 1, fontSize: 8.5, color: TEXTO_SECUNDARIO, lineHeight: 1.3 },
  condicionesTitulo: { fontSize: 9.5, fontFamily: "Helvetica-Bold", color: "white", marginBottom: 6, textTransform: "uppercase" },
  condicionesEtiqueta: { fontSize: 8, fontFamily: "Helvetica-Bold", color: AMARILLO, marginTop: 5, textTransform: "uppercase" },
  condicionesValor: { fontSize: 8.5, color: "white", marginTop: 1 },
  pie: {
    position: "absolute",
    bottom: 24,
    left: 36,
    right: 36,
    borderTopWidth: 1,
    borderTopColor: BORDE,
    paddingTop: 6,
  },
  pieTexto: { fontSize: 7.5, color: TEXTO_SECUNDARIO, textAlign: "center" },
});

export interface DatosPdfCotizacion {
  organizacion: {
    nombre: string;
    ruc: string | null;
    telefono: string | null;
    correo: string | null;
    direccion: string | null;
    eslogan: string | null;
    logoUrl: string | null;
    firmanteNombre: string | null;
    firmanteCargo: string | null;
  };
  cotizacion: {
    codigo: string;
    fecha: string;
    atencion: string | null;
    textoIntro: string | null;
    descuentoPct: number;
    descuentoMotivo: string | null;
    validezDias: number;
    condicionPago: string;
    entrega: string;
    observaciones: string[];
    subtotalGs: number;
    descuentoGs: number;
    totalGs: number;
  };
  cliente: { nombre: string; ruc: string | null };
  ubicacion: { direccion: string | null; ciudad: string | null } | null;
  items: {
    descripcion: string;
    plazoEntrega: string | null;
    cantidad: number;
    unidad: string;
    precioUnitGs: number;
    totalLineaGs: number;
  }[];
}

export function CotizacionPdf({ organizacion, cotizacion, cliente, ubicacion, items }: DatosPdfCotizacion) {
  const fecha = new Date(cotizacion.fecha).toLocaleDateString("es-PY", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  return (
    <Document>
      <Page size="A4" style={estilos.pagina}>
        <View style={estilos.filaEncabezado}>
          {/* eslint-disable-next-line jsx-a11y/alt-text -- Image acá es el primitivo de @react-pdf/renderer, no <img>; no tiene prop alt. */}
          {organizacion.logoUrl && <Image src={organizacion.logoUrl} style={estilos.logo} />}
          <View>
            <View style={estilos.nombreOrgFila}>
              <Text style={estilos.nombreOrgNavy}>KINET</Text>
              <Text style={estilos.nombreOrgAmarillo}> EAS</Text>
            </View>
            {organizacion.eslogan && <Text style={estilos.eslogan}>{organizacion.eslogan}</Text>}
            {(organizacion.ruc || organizacion.telefono || organizacion.correo) && (
              <Text style={estilos.datosOrg}>
                {[organizacion.ruc ? `RUC: ${organizacion.ruc}` : null, organizacion.telefono, organizacion.correo]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
            )}
          </View>
        </View>

        <View style={estilos.lineaNavy} />

        <Text style={estilos.titulo}>Oferta comercial</Text>
        <Text style={estilos.subtitulo}>Propuesta económica · Suministro de repuestos y servicios</Text>

        <View style={estilos.lineaNavyGruesa} />

        <View style={estilos.grilla}>
          <View style={estilos.grillaFila}>
            <View style={estilos.grillaCelda}>
              <Text style={estilos.grillaEtiqueta}>Fecha</Text>
              <Text style={estilos.grillaValor}>{fecha}</Text>
            </View>
            <View style={estilos.grillaCelda}>
              <Text style={estilos.grillaEtiqueta}>Referencia</Text>
              <Text style={estilos.grillaValor}>{cotizacion.codigo}</Text>
            </View>
          </View>
          <View style={estilos.grillaFila}>
            <View style={estilos.grillaCelda}>
              <Text style={estilos.grillaEtiqueta}>Cliente</Text>
              <Text style={estilos.grillaValor}>{cliente.nombre}</Text>
            </View>
            <View style={estilos.grillaCelda}>
              <Text style={estilos.grillaEtiqueta}>RUC</Text>
              <Text style={estilos.grillaValor}>{cliente.ruc || "—"}</Text>
            </View>
          </View>
        </View>

        {ubicacion?.direccion && (
          <Text style={estilos.ubicacionTexto}>
            Ubicación: {[ubicacion.direccion, ubicacion.ciudad].filter(Boolean).join(", ")}
          </Text>
        )}

        {cotizacion.textoIntro && (
          <View style={estilos.cajaAtencion}>
            <Text style={estilos.cajaAtencionTitulo}>
              {cotizacion.atencion ? `A la atención de ${cotizacion.atencion}` : "A la atención del cliente"}
            </Text>
            <Text style={estilos.cajaAtencionTexto}>{cotizacion.textoIntro}</Text>
          </View>
        )}

        <View style={estilos.seccion}>
          <View style={estilos.tituloSeccion}>
            <Text style={estilos.numeroSeccion}>01</Text>
            <Text style={estilos.puntoSeccion}>•</Text>
            <Text style={estilos.tituloTexto}>Detalle de la oferta</Text>
          </View>

          <View style={estilos.tablaHeader}>
            <Text style={estilos.colItem}>Ítem</Text>
            <Text style={estilos.colDescripcion}>Descripción</Text>
            <Text style={estilos.colCantidad}>Cant.</Text>
            <Text style={estilos.colPrecio}>P. Unit. (G$)</Text>
            <Text style={estilos.colTotal}>Total (G$)</Text>
          </View>
          {items.map((item, indice) => (
            <View key={indice} style={estilos.tablaFila} wrap={false}>
              <Text style={estilos.colItem}>#{dosDigitos(indice + 1)}</Text>
              <View style={estilos.colDescripcion}>
                <Text style={estilos.descripcionTitulo}>{item.descripcion}</Text>
                {item.plazoEntrega && <Text style={estilos.plazoTexto}>Plazo de entrega: {item.plazoEntrega}</Text>}
              </View>
              <Text style={estilos.colCantidad}>
                {dosDigitos(item.cantidad)} {item.unidad}
              </Text>
              <Text style={estilos.colPrecio}>{numGs(item.precioUnitGs)}</Text>
              <Text style={estilos.colTotal}>{numGs(item.totalLineaGs)}</Text>
            </View>
          ))}
        </View>

        <View style={estilos.seccion}>
          <View style={estilos.tituloSeccion}>
            <Text style={estilos.numeroSeccion}>02</Text>
            <Text style={estilos.puntoSeccion}>•</Text>
            <Text style={estilos.tituloTexto}>Resumen económico</Text>
          </View>

          <View style={estilos.resumenCaja}>
            <View style={estilos.filaResumen}>
              <Text>Precio de venta total • IVA incluido</Text>
              <Text>{gsPrefijo(cotizacion.subtotalGs)}</Text>
            </View>
            {cotizacion.descuentoGs > 0 && (
              <View style={estilos.filaResumen}>
                <Text>
                  Descuento aplicado {cotizacion.descuentoPct}%{cotizacion.descuentoMotivo ? ` ${cotizacion.descuentoMotivo}` : ""}
                </Text>
                <Text>{numGs(cotizacion.descuentoGs)}</Text>
              </View>
            )}
            <View style={estilos.filaResumenTotal}>
              <Text style={estilos.totalTexto}>Precio final • IVA incluido</Text>
              <Text style={estilos.totalTexto}>{gsPrefijo(cotizacion.totalGs)}</Text>
            </View>
          </View>
          <Text style={estilos.montoLetras}>{frasemontoEnLetras(cotizacion.totalGs)}</Text>
        </View>

        <View style={estilos.seccion}>
          <View style={estilos.tituloSeccion}>
            <Text style={estilos.numeroSeccion}>03</Text>
            <Text style={estilos.puntoSeccion}>•</Text>
            <Text style={estilos.tituloTexto}>Condiciones y alcance</Text>
          </View>

          <View style={estilos.filaCondiciones}>
            <View style={estilos.colObservaciones}>
              <Text style={estilos.observacionesTitulo}>Observaciones</Text>
              {cotizacion.observaciones.map((obs, indice) => (
                <View key={indice} style={estilos.filaObservacion}>
                  <View style={estilos.puntoObservacion} />
                  <Text style={estilos.textoObservacion}>{obs}</Text>
                </View>
              ))}
            </View>

            <View style={estilos.colCondicionesCaja}>
              <Text style={estilos.condicionesTitulo}>Condiciones</Text>
              <Text style={estilos.condicionesEtiqueta}>Validez</Text>
              <Text style={estilos.condicionesValor}>{cotizacion.validezDias} días.</Text>
              <Text style={estilos.condicionesEtiqueta}>Condiciones de pago</Text>
              <Text style={estilos.condicionesValor}>{cotizacion.condicionPago}.</Text>
              <Text style={estilos.condicionesEtiqueta}>Entrega</Text>
              <Text style={estilos.condicionesValor}>{cotizacion.entrega}</Text>
            </View>
          </View>
        </View>

        <View style={estilos.pie} fixed>
          <Text style={estilos.pieTexto}>
            {[organizacion.nombre, organizacion.eslogan, organizacion.telefono, organizacion.correo].filter(Boolean).join(" · ")}
          </Text>
        </View>
      </Page>
    </Document>
  );
}
