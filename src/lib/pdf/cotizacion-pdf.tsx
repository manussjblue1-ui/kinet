import { Document, Page, View, Text, Image, StyleSheet } from "@react-pdf/renderer";
import { formatearGs } from "@/lib/calculo/formato";
import { montoEnLetrasGs } from "@/lib/calculo/numero-a-letras";

const MARINO = "#162b5a";
const AMARILLO = "#f2c23e";
const TEXTO_SECUNDARIO = "#4a5878";
const BORDE = "#e2e8f0";

const estilos = StyleSheet.create({
  pagina: { padding: 36, fontSize: 10, color: MARINO, fontFamily: "Helvetica" },
  filaEncabezado: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  logo: { width: 64, height: 64, objectFit: "contain", marginRight: 10 },
  nombreOrg: { fontSize: 16, fontFamily: "Helvetica-Bold", color: MARINO },
  eslogan: { fontSize: 9, color: TEXTO_SECUNDARIO, marginTop: 2 },
  datosOrg: { fontSize: 8, color: TEXTO_SECUNDARIO, marginTop: 2 },
  codigo: { fontSize: 14, fontFamily: "Helvetica-Bold", color: MARINO, textAlign: "right" },
  fecha: { fontSize: 9, color: TEXTO_SECUNDARIO, textAlign: "right", marginTop: 2 },
  lineaAmarilla: { height: 3, backgroundColor: AMARILLO, marginTop: 10, marginBottom: 14 },
  bloqueCliente: { marginBottom: 10, padding: 10, backgroundColor: "#f3f6fb", borderRadius: 4 },
  filaCliente: { flexDirection: "row", justifyContent: "space-between" },
  etiquetaChica: { fontSize: 8, color: TEXTO_SECUNDARIO },
  valorCliente: { fontSize: 10, fontFamily: "Helvetica-Bold", color: MARINO },
  intro: { fontSize: 9.5, color: TEXTO_SECUNDARIO, marginBottom: 14, lineHeight: 1.4 },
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
    marginRight: 6,
  },
  tituloTexto: { fontSize: 11, fontFamily: "Helvetica-Bold", color: MARINO },
  tablaHeader: {
    flexDirection: "row",
    backgroundColor: MARINO,
    color: "white",
    fontFamily: "Helvetica-Bold",
    fontSize: 8,
    paddingVertical: 5,
    paddingHorizontal: 4,
  },
  tablaFila: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: BORDE,
    paddingVertical: 5,
    paddingHorizontal: 4,
    fontSize: 8.5,
  },
  colItem: { width: "6%" },
  colDescripcion: { width: "40%" },
  colPlazo: { width: "16%" },
  colCantidad: { width: "10%", textAlign: "right" },
  colPrecio: { width: "14%", textAlign: "right" },
  colTotal: { width: "14%", textAlign: "right" },
  resumen: { marginTop: 4, alignSelf: "flex-end", width: "55%" },
  filaResumen: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 2 },
  filaResumenTotal: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
    marginTop: 4,
    borderTopWidth: 1,
    borderTopColor: MARINO,
  },
  totalTexto: { fontSize: 12, fontFamily: "Helvetica-Bold" },
  montoLetras: { fontSize: 8.5, color: TEXTO_SECUNDARIO, marginTop: 6, fontFamily: "Helvetica-Oblique" },
  listaCondiciones: { fontSize: 9, color: TEXTO_SECUNDARIO, lineHeight: 1.5 },
  firma: { marginTop: 40, alignItems: "center" },
  lineaFirma: { width: 220, borderTopWidth: 1, borderTopColor: MARINO, marginBottom: 4 },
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
          <View style={{ flexDirection: "row" }}>
            {/* eslint-disable-next-line jsx-a11y/alt-text -- Image acá es el primitivo de @react-pdf/renderer, no <img>; no tiene prop alt. */}
            {organizacion.logoUrl && <Image src={organizacion.logoUrl} style={estilos.logo} />}
            <View>
              <Text style={estilos.nombreOrg}>{organizacion.nombre}</Text>
              {organizacion.eslogan && <Text style={estilos.eslogan}>{organizacion.eslogan}</Text>}
              {(organizacion.ruc || organizacion.telefono || organizacion.correo) && (
                <Text style={estilos.datosOrg}>
                  {[
                    organizacion.ruc ? `RUC: ${organizacion.ruc}` : null,
                    organizacion.telefono,
                    organizacion.correo,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </Text>
              )}
              {organizacion.direccion && <Text style={estilos.datosOrg}>{organizacion.direccion}</Text>}
            </View>
          </View>
          <View>
            <Text style={estilos.codigo}>{cotizacion.codigo}</Text>
            <Text style={estilos.fecha}>Fecha: {fecha}</Text>
          </View>
        </View>

        <View style={estilos.lineaAmarilla} />

        <View style={estilos.bloqueCliente}>
          <View style={estilos.filaCliente}>
            <View>
              <Text style={estilos.etiquetaChica}>Cliente</Text>
              <Text style={estilos.valorCliente}>{cliente.nombre}</Text>
            </View>
            {cliente.ruc && (
              <View>
                <Text style={estilos.etiquetaChica}>RUC</Text>
                <Text style={estilos.valorCliente}>{cliente.ruc}</Text>
              </View>
            )}
          </View>
          {cotizacion.atencion && (
            <Text style={[estilos.etiquetaChica, { marginTop: 6 }]}>Atención: {cotizacion.atencion}</Text>
          )}
          {ubicacion?.direccion && (
            <Text style={estilos.etiquetaChica}>
              Ubicación: {[ubicacion.direccion, ubicacion.ciudad].filter(Boolean).join(", ")}
            </Text>
          )}
        </View>

        {cotizacion.textoIntro && <Text style={estilos.intro}>{cotizacion.textoIntro}</Text>}

        <View style={estilos.seccion}>
          <View style={estilos.tituloSeccion}>
            <Text style={estilos.numeroSeccion}>01</Text>
            <Text style={estilos.tituloTexto}>Detalle de la oferta</Text>
          </View>

          <View style={estilos.tablaHeader}>
            <Text style={estilos.colItem}>Ítem</Text>
            <Text style={estilos.colDescripcion}>Descripción</Text>
            <Text style={estilos.colPlazo}>Plazo</Text>
            <Text style={estilos.colCantidad}>Cant.</Text>
            <Text style={estilos.colPrecio}>P. Unit.</Text>
            <Text style={estilos.colTotal}>Total</Text>
          </View>
          {items.map((item, indice) => (
            <View key={indice} style={estilos.tablaFila} wrap={false}>
              <Text style={estilos.colItem}>{indice + 1}</Text>
              <Text style={estilos.colDescripcion}>{item.descripcion}</Text>
              <Text style={estilos.colPlazo}>{item.plazoEntrega || "—"}</Text>
              <Text style={estilos.colCantidad}>
                {item.cantidad} {item.unidad}
              </Text>
              <Text style={estilos.colPrecio}>{formatearGs(item.precioUnitGs)}</Text>
              <Text style={estilos.colTotal}>{formatearGs(item.totalLineaGs)}</Text>
            </View>
          ))}
        </View>

        <View style={estilos.seccion}>
          <View style={estilos.tituloSeccion}>
            <Text style={estilos.numeroSeccion}>02</Text>
            <Text style={estilos.tituloTexto}>Resumen económico</Text>
          </View>

          <View style={estilos.resumen}>
            <View style={estilos.filaResumen}>
              <Text>Precio total</Text>
              <Text>{formatearGs(cotizacion.subtotalGs)}</Text>
            </View>
            {cotizacion.descuentoGs > 0 && (
              <View style={estilos.filaResumen}>
                <Text>Descuento{cotizacion.descuentoMotivo ? ` (${cotizacion.descuentoMotivo})` : ""}</Text>
                <Text>-{formatearGs(cotizacion.descuentoGs)}</Text>
              </View>
            )}
            <View style={estilos.filaResumenTotal}>
              <Text style={estilos.totalTexto}>Precio final</Text>
              <Text style={estilos.totalTexto}>{formatearGs(cotizacion.totalGs)}</Text>
            </View>
            <Text style={estilos.montoLetras}>{montoEnLetrasGs(cotizacion.totalGs)}</Text>
          </View>
        </View>

        <View style={estilos.seccion}>
          <View style={estilos.tituloSeccion}>
            <Text style={estilos.numeroSeccion}>03</Text>
            <Text style={estilos.tituloTexto}>Condiciones y alcance</Text>
          </View>
          <View style={estilos.listaCondiciones}>
            {cotizacion.observaciones.map((obs, indice) => (
              <Text key={indice}>• {obs}</Text>
            ))}
            <Text style={{ marginTop: 6 }}>Validez de la oferta: {cotizacion.validezDias} días</Text>
            <Text>Condición de pago: {cotizacion.condicionPago}</Text>
            <Text>Entrega: {cotizacion.entrega}</Text>
          </View>
        </View>

        <View style={estilos.firma}>
          <View style={estilos.lineaFirma} />
          <Text style={{ fontSize: 9, fontFamily: "Helvetica-Bold" }}>
            {organizacion.firmanteNombre || organizacion.nombre}
          </Text>
          {organizacion.firmanteCargo && <Text style={{ fontSize: 8, color: TEXTO_SECUNDARIO }}>{organizacion.firmanteCargo}</Text>}
        </View>
      </Page>
    </Document>
  );
}
