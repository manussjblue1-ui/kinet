"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { calcularCotizacion } from "@/lib/calculo/cotizacion";
import { formatearGs } from "@/lib/calculo/formato";
import { cotizacionSchema } from "@/lib/validaciones/cotizaciones";
import { clienteSchema } from "@/lib/validaciones/clientes";
import type { CatalogoOpcion, ClienteOpcion, ConfiguracionDefecto, FilaItem, UbicacionOpcion } from "./tipos";
import type { CalculoItem } from "@/lib/supabase/types";

const OBSERVACIONES_DEFECTO = [
  "No se realizará ningún servicio expresamente dicho en esta oferta",
  "No se contempla servicio de asistencia técnica",
].join("\n");

let contador = 0;
function nuevaClave() {
  contador += 1;
  return `fila-${Date.now()}-${contador}`;
}

function filaVacia(): FilaItem {
  return {
    clave: nuevaClave(),
    catalogoItemId: "",
    descripcion: "",
    plazoEntrega: "",
    cantidad: 1,
    unidad: "u.",
    precioUnitGs: 0,
    ivaTipo: "10",
    ocultoEnPdf: false,
  };
}

interface CalculoOpcion {
  id: string;
  nombre: string | null;
  items: CalculoItem[];
  total_gs: number;
}

export interface CotizacionExistente {
  id: string;
  clienteId: string;
  ubicacionId: string;
  atencion: string;
  textoIntro: string;
  descuentoPct: number;
  descuentoMotivo: string;
  validezDias: number;
  condicionPago: string;
  entrega: string;
  observaciones: string;
  items: FilaItem[];
}

export function CotizacionForm({
  clientes,
  ubicaciones,
  catalogo,
  config,
  existente,
}: {
  clientes: ClienteOpcion[];
  ubicaciones: UbicacionOpcion[];
  catalogo: CatalogoOpcion[];
  config: ConfiguracionDefecto;
  existente?: CotizacionExistente;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [guardadoOk, setGuardadoOk] = useState(false);

  const [clientesLocales, setClientesLocales] = useState(clientes);
  const [clienteId, setClienteId] = useState(existente?.clienteId ?? "");
  const [mostrarClienteNuevo, setMostrarClienteNuevo] = useState(false);
  const [ubicacionId, setUbicacionId] = useState(existente?.ubicacionId ?? "");
  const [atencion, setAtencion] = useState(existente?.atencion ?? "");
  const [textoIntro, setTextoIntro] = useState(existente?.textoIntro ?? config.textoIntroDefecto);
  const [descuentoPct, setDescuentoPct] = useState(existente?.descuentoPct ?? 0);
  const [descuentoMotivo, setDescuentoMotivo] = useState(existente?.descuentoMotivo ?? "");
  const [validezDias, setValidezDias] = useState(existente?.validezDias ?? config.validezDiasDefecto);
  const [condicionPago, setCondicionPago] = useState(existente?.condicionPago ?? config.condicionPagoDefecto);
  const [entrega, setEntrega] = useState(existente?.entrega ?? config.entregaDefecto);
  const [observaciones, setObservaciones] = useState(existente?.observaciones ?? OBSERVACIONES_DEFECTO);
  const [items, setItems] = useState<FilaItem[]>(existente?.items ?? [filaVacia()]);
  const itemsVisibles = items.filter((i) => !i.ocultoEnPdf);
  const itemsOcultos = items.filter((i) => i.ocultoEnPdf);

  const ubicacionesDelCliente = useMemo(
    () => ubicaciones.filter((u) => u.clienteId === clienteId),
    [ubicaciones, clienteId],
  );

  const resultado = useMemo(
    () =>
      calcularCotizacion(
        itemsVisibles.map((i) => ({ cantidad: i.cantidad, precioUnitGs: i.precioUnitGs, ivaTipo: i.ivaTipo })),
        { preciosIncluyenIva: config.preciosIncluyenIva, descuentoPct, redondeoGs: config.redondeoGs },
      ),
    [itemsVisibles, descuentoPct, config],
  );

  const [errorClienteNuevo, setErrorClienteNuevo] = useState<string | null>(null);
  const [creandoCliente, setCreandoCliente] = useState(false);
  const nombreClienteRef = useRef<HTMLInputElement>(null);
  const rucClienteRef = useRef<HTMLInputElement>(null);
  const telefonoClienteRef = useRef<HTMLInputElement>(null);

  // No es un <form> anidado a propósito: ya estamos dentro del <form> principal de la
  // cotización, y HTML no permite formularios dentro de formularios (el navegador lo
  // rompe en silencio). Se lee todo con refs y se dispara con un botón type="button".
  async function crearClienteRapido() {
    setErrorClienteNuevo(null);

    const parseo = clienteSchema.safeParse({
      nombre: nombreClienteRef.current?.value,
      ruc: rucClienteRef.current?.value ?? "",
      telefono: telefonoClienteRef.current?.value ?? "",
      correo: "",
      notas: "",
    });
    if (!parseo.success) {
      setErrorClienteNuevo(parseo.error.issues[0]?.message ?? "Datos inválidos");
      return;
    }

    setCreandoCliente(true);
    const supabase = createClient();
    const { data, error: errorDb } = await supabase
      .from("clientes")
      .insert({
        nombre: parseo.data.nombre,
        ruc: parseo.data.ruc || null,
        telefono: parseo.data.telefono || null,
      })
      .select("id, nombre")
      .single();
    setCreandoCliente(false);

    if (errorDb || !data) {
      setErrorClienteNuevo("No se pudo crear el cliente");
      return;
    }

    setClientesLocales((prev) => [...prev, { id: data.id, nombre: data.nombre }].sort((a, b) => a.nombre.localeCompare(b.nombre)));
    setClienteId(data.id);
    setMostrarClienteNuevo(false);
  }

  function actualizarFila(clave: string, cambios: Partial<FilaItem>) {
    setItems((prev) => prev.map((f) => (f.clave === clave ? { ...f, ...cambios } : f)));
  }

  function seleccionarCatalogo(clave: string, catalogoItemId: string) {
    const item = catalogo.find((c) => c.id === catalogoItemId);
    if (!item) {
      actualizarFila(clave, { catalogoItemId: "" });
      return;
    }
    actualizarFila(clave, {
      catalogoItemId,
      descripcion: item.nombre,
      plazoEntrega: item.plazoDefault ?? "",
      precioUnitGs: item.precioGs,
      ivaTipo: item.ivaTipo,
    });
  }

  function quitarFila(clave: string) {
    setItems((prev) => (prev.length > 1 ? prev.filter((f) => f.clave !== clave) : prev));
  }

  const [mostrarImportar, setMostrarImportar] = useState(false);
  const [calculos, setCalculos] = useState<CalculoOpcion[] | null>(null);
  const [cargandoCalculos, setCargandoCalculos] = useState(false);
  const [calculoElegido, setCalculoElegido] = useState("");

  async function abrirImportar() {
    setMostrarImportar((v) => !v);
    if (calculos !== null) return;
    setCargandoCalculos(true);
    const supabase = createClient();
    const { data } = await supabase
      .from("calculos")
      .select("id, nombre, items, total_gs")
      .order("creado_en", { ascending: false })
      .limit(30);
    setCalculos(data ?? []);
    setCargandoCalculos(false);
  }

  function importarCalculo() {
    const calculo = calculos?.find((c) => c.id === calculoElegido);
    if (!calculo) return;

    const descripcionVisible = window.prompt(
      "¿Cómo querés que aparezca este ítem en el presupuesto (y en el PDF)?",
      calculo.nombre || "Mantenimiento",
    );
    if (descripcionVisible === null) return;

    const filaVisible: FilaItem = {
      clave: nuevaClave(),
      catalogoItemId: "",
      descripcion: descripcionVisible.trim() || "Mantenimiento",
      plazoEntrega: "",
      cantidad: 1,
      unidad: "u.",
      precioUnitGs: calculo.total_gs,
      ivaTipo: "10",
      ocultoEnPdf: false,
    };
    const filasOcultas: FilaItem[] = calculo.items.map((it) => ({
      clave: nuevaClave(),
      catalogoItemId: "",
      descripcion: it.descripcion || "Ítem",
      plazoEntrega: "",
      cantidad: 1,
      unidad: "u.",
      precioUnitGs: it.montoGs,
      ivaTipo: "10",
      ocultoEnPdf: true,
    }));
    setItems((prev) => {
      const primeraVacia = prev.length === 1 && !prev[0].descripcion && prev[0].precioUnitGs === 0;
      return [...(primeraVacia ? [] : prev), filaVisible, ...filasOcultas];
    });
    setMostrarImportar(false);
    setCalculoElegido("");
  }

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);

    const parseo = cotizacionSchema.safeParse({
      clienteId,
      ubicacionId: ubicacionId || undefined,
      atencion,
      textoIntro,
      descuentoPct,
      descuentoMotivo,
      validezDias,
      condicionPago,
      entrega,
      observaciones: observaciones.split("\n").map((v) => v.trim()).filter(Boolean),
      items: items.map((i, indice) => ({
        catalogoItemId: i.catalogoItemId || undefined,
        orden: indice,
        descripcion: i.descripcion,
        plazoEntrega: i.plazoEntrega,
        cantidad: i.cantidad,
        unidad: i.unidad,
        precioUnitGs: i.precioUnitGs,
        ivaTipo: i.ivaTipo,
        ocultoEnPdf: i.ocultoEnPdf,
      })),
    });

    if (!parseo.success) {
      setError(parseo.error.issues[0]?.message ?? "Revisá los datos del formulario");
      return;
    }

    setEnviando(true);
    const supabase = createClient();
    const datosItems = parseo.data.items.map((i) => ({
      catalogo_item_id: i.catalogoItemId ?? null,
      orden: i.orden,
      descripcion: i.descripcion,
      plazo_entrega: i.plazoEntrega || null,
      cantidad: i.cantidad,
      unidad: i.unidad,
      precio_unit_gs: i.precioUnitGs,
      iva_tipo: i.ivaTipo,
      oculto_en_pdf: i.ocultoEnPdf,
    }));

    if (existente) {
      const { error: errorCab } = await supabase
        .from("cotizaciones")
        .update({
          cliente_id: parseo.data.clienteId,
          ubicacion_id: parseo.data.ubicacionId ?? null,
          atencion: parseo.data.atencion || null,
          texto_intro: parseo.data.textoIntro || null,
          descuento_pct: parseo.data.descuentoPct,
          descuento_motivo: parseo.data.descuentoMotivo || null,
          validez_dias: parseo.data.validezDias,
          condicion_pago: parseo.data.condicionPago,
          entrega: parseo.data.entrega,
          observaciones: parseo.data.observaciones,
        })
        .eq("id", existente.id);

      if (errorCab) {
        setEnviando(false);
        setError("No se pudo guardar el presupuesto");
        return;
      }

      await supabase.from("cotizacion_items").delete().eq("cotizacion_id", existente.id);
      const { error: errorItems } = await supabase
        .from("cotizacion_items")
        .insert(datosItems.map((f) => ({ ...f, cotizacion_id: existente.id })));

      setEnviando(false);
      if (errorItems) {
        setError("Se guardaron los datos pero no los ítems; volvé a intentar");
        return;
      }

      // Sin router.refresh() a propósito: ya tenemos todo lo que se guardó en el
      // estado local, y un refresh de Server Components reseteaba el scroll hasta
      // arriba (el usuario quedaba lejos del botón de "Marcar como enviada").
      setGuardadoOk(true);
      setTimeout(() => setGuardadoOk(false), 2500);
      return;
    }

    const { data: cotizacion, error: errorCab } = await supabase
      .from("cotizaciones")
      .insert({
        cliente_id: parseo.data.clienteId,
        ubicacion_id: parseo.data.ubicacionId ?? null,
        atencion: parseo.data.atencion || null,
        texto_intro: parseo.data.textoIntro || null,
        descuento_pct: parseo.data.descuentoPct,
        descuento_motivo: parseo.data.descuentoMotivo || null,
        validez_dias: parseo.data.validezDias,
        condicion_pago: parseo.data.condicionPago,
        entrega: parseo.data.entrega,
        observaciones: parseo.data.observaciones,
      })
      .select("id")
      .single();

    if (errorCab || !cotizacion) {
      setEnviando(false);
      setError("No se pudo crear el presupuesto");
      return;
    }

    const { error: errorItems } = await supabase
      .from("cotizacion_items")
      .insert(datosItems.map((f) => ({ ...f, cotizacion_id: cotizacion.id })));

    setEnviando(false);
    if (errorItems) {
      setError("Se creó el presupuesto pero no se pudieron guardar los ítems; abrila y agregalos de nuevo");
      router.push(`/cotizaciones/${cotizacion.id}`);
      return;
    }

    router.push(`/cotizaciones/${cotizacion.id}`);
  }

  return (
    <form onSubmit={manejarEnvio} className="space-y-6">
      <section className="space-y-4 rounded-xl bg-white p-4 shadow-sm">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label className="block text-sm font-medium text-marino">Cliente</label>
              <button
                type="button"
                onClick={() => setMostrarClienteNuevo((v) => !v)}
                className="text-xs font-medium text-marino hover:underline"
              >
                {mostrarClienteNuevo ? "Cancelar" : "+ Cliente nuevo"}
              </button>
            </div>

            {mostrarClienteNuevo ? (
              <div className="space-y-2 rounded-lg bg-slate-50 p-3">
                <input
                  ref={nombreClienteRef}
                  required
                  autoFocus
                  placeholder="Nombre del cliente"
                  className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    ref={rucClienteRef}
                    placeholder="RUC (opcional)"
                    className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
                  />
                  <input
                    ref={telefonoClienteRef}
                    placeholder="Teléfono (opcional)"
                    className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
                  />
                </div>
                {errorClienteNuevo && <p className="text-xs text-red-600">{errorClienteNuevo}</p>}
                <button
                  type="button"
                  onClick={crearClienteRapido}
                  disabled={creandoCliente}
                  className="h-10 rounded-lg bg-marino px-4 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {creandoCliente ? "Creando..." : "Crear y seleccionar"}
                </button>
              </div>
            ) : (
              <select
                required
                value={clienteId}
                onChange={(e) => {
                  setClienteId(e.target.value);
                  setUbicacionId("");
                }}
                className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
              >
                <option value="" disabled>
                  Seleccioná un cliente
                </option>
                {clientesLocales.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
            )}
          </div>

          <Campo etiqueta="Ubicación (opcional)">
            <select
              value={ubicacionId}
              onChange={(e) => setUbicacionId(e.target.value)}
              disabled={!clienteId}
              className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base disabled:bg-slate-50"
            >
              <option value="">Sin especificar</option>
              {ubicacionesDelCliente.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nombre || u.direccion || "Ubicación"}
                </option>
              ))}
            </select>
          </Campo>
        </div>

        <Campo etiqueta="Atención a">
          <input
            value={atencion}
            onChange={(e) => setAtencion(e.target.value)}
            placeholder="Ej.: Sr. Juan Pérez"
            className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
          />
        </Campo>

        <Campo etiqueta="Texto introductorio">
          <textarea
            value={textoIntro}
            onChange={(e) => setTextoIntro(e.target.value)}
            rows={3}
            placeholder="Por medio de la presente ponemos a su consideración la siguiente propuesta económica..."
            className="w-full rounded-lg border border-slate-200 p-3 text-base"
          />
        </Campo>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-marino">Ítems</h2>
          <button type="button" onClick={abrirImportar} className="text-xs font-medium text-marino hover:underline">
            {mostrarImportar ? "Cancelar" : "Importar de la calculadora"}
          </button>
        </div>

        {mostrarImportar && (
          <div className="space-y-2 rounded-lg bg-slate-50 p-3">
            {cargandoCalculos && <p className="text-xs text-texto-secundario">Buscando cálculos guardados...</p>}
            {!cargandoCalculos && calculos && calculos.length === 0 && (
              <p className="text-xs text-texto-secundario">Todavía no hay ningún cálculo guardado en la calculadora.</p>
            )}
            {!cargandoCalculos && calculos && calculos.length > 0 && (
              <>
                <select
                  value={calculoElegido}
                  onChange={(e) => setCalculoElegido(e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
                >
                  <option value="">Elegí un cálculo guardado...</option>
                  {calculos.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre || "Cálculo sin nombre"} · {formatearGs(c.total_gs)}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={importarCalculo}
                  disabled={!calculoElegido}
                  className="h-10 rounded-lg bg-marino px-4 text-sm font-semibold text-white disabled:opacity-60"
                >
                  Importar ítems
                </button>
                <p className="text-[11px] text-texto-secundario">
                  Se crea un ítem visible (el que va al PDF, con el total del cálculo como precio) y el desglose queda
                  marcado como &quot;Oculto en PDF&quot;: solo es de referencia interna, no suma al total.
                </p>
              </>
            )}
          </div>
        )}

        {itemsVisibles.map((fila) => (
          <div key={fila.clave} className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
            <div className="flex gap-2">
              <select
                value={fila.catalogoItemId}
                onChange={(e) => seleccionarCatalogo(fila.clave, e.target.value)}
                className="h-11 min-w-0 flex-1 rounded-lg border border-slate-200 px-3 text-base"
              >
                <option value="">Ítem manual...</option>
                {catalogo.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                    {c.precioGs ? ` · ${formatearGs(c.precioGs)}` : ""}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => quitarFila(fila.clave)}
                disabled={items.length <= 1}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-red-600 hover:bg-red-50 disabled:opacity-30"
                aria-label="Quitar ítem"
              >
                ✕
              </button>
            </div>

            <input
              value={fila.descripcion}
              onChange={(e) => actualizarFila(fila.clave, { descripcion: e.target.value })}
              placeholder="Descripción"
              required
              className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
            />

            <input
              value={fila.plazoEntrega}
              onChange={(e) => actualizarFila(fila.clave, { plazoEntrega: e.target.value })}
              placeholder="Plazo de entrega"
              className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
            />

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={fila.cantidad}
                onChange={(e) => actualizarFila(fila.clave, { cantidad: Number(e.target.value) })}
                placeholder="Cantidad"
                className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
              />
              <input
                value={fila.unidad}
                onChange={(e) => actualizarFila(fila.clave, { unidad: e.target.value })}
                placeholder="Unidad"
                className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
              />
              <input
                type="number"
                min="0"
                step="1"
                value={fila.precioUnitGs}
                onChange={(e) => actualizarFila(fila.clave, { precioUnitGs: Number(e.target.value) })}
                placeholder="Precio unit."
                className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
              />
              <select
                value={fila.ivaTipo}
                onChange={(e) => actualizarFila(fila.clave, { ivaTipo: e.target.value as FilaItem["ivaTipo"] })}
                className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
              >
                <option value="10">IVA 10%</option>
                <option value="5">IVA 5%</option>
                <option value="exento">Exento</option>
              </select>
            </div>
          </div>
        ))}

        <button
          type="button"
          onClick={() => setItems((prev) => [...prev, filaVacia()])}
          className="flex min-h-[44px] w-full items-center justify-center rounded-lg border border-dashed border-marino/40 text-sm font-medium text-marino hover:bg-white"
        >
          + Agregar ítem
        </button>

        {itemsOcultos.length > 0 && (
          <div className="space-y-2 pt-2">
            <h3 className="text-sm font-semibold text-texto-secundario">Ítems de la calculadora (uso interno, no van al PDF)</h3>
            <ul className="divide-y divide-slate-100 rounded-xl bg-white px-4 shadow-sm">
              {itemsOcultos.map((fila) => (
                <li key={fila.clave} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                  <span className="min-w-0 truncate text-marino">{fila.descripcion || "Ítem"}</span>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="font-medium text-marino">{formatearGs(fila.precioUnitGs * fila.cantidad)}</span>
                    <button
                      type="button"
                      onClick={() => quitarFila(fila.clave)}
                      disabled={items.length <= 1}
                      aria-label="Quitar ítem"
                      className="text-red-500 disabled:opacity-30"
                    >
                      ✕
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="space-y-4 rounded-xl bg-white p-4 shadow-sm">
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo etiqueta="Descuento (%)">
            <input
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={descuentoPct}
              onChange={(e) => setDescuentoPct(Number(e.target.value))}
              className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
            />
          </Campo>
          <Campo etiqueta="Motivo del descuento">
            <input
              value={descuentoMotivo}
              onChange={(e) => setDescuentoMotivo(e.target.value)}
              placeholder="Ej.: Cliente frecuente"
              className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
            />
          </Campo>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Campo etiqueta="Validez (días)">
            <input
              type="number"
              min="1"
              value={validezDias}
              onChange={(e) => setValidezDias(Number(e.target.value))}
              className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
            />
          </Campo>
          <Campo etiqueta="Condición de pago">
            <input
              value={condicionPago}
              onChange={(e) => setCondicionPago(e.target.value)}
              placeholder="Ej.: Contado"
              className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
            />
          </Campo>
          <Campo etiqueta="Entrega">
            <input
              value={entrega}
              onChange={(e) => setEntrega(e.target.value)}
              placeholder="Ej.: A coordinar"
              className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
            />
          </Campo>
        </div>

        <Campo etiqueta="Observaciones (una por línea)">
          <textarea
            value={observaciones}
            onChange={(e) => setObservaciones(e.target.value)}
            rows={3}
            placeholder={"Ej.:\nNo incluye repuestos\nPrecio sujeto a disponibilidad de stock"}
            className="w-full rounded-lg border border-slate-200 p-3 text-base"
          />
        </Campo>
      </section>

      <section className="space-y-1 rounded-xl bg-marino p-4 text-white">
        <Linea etiqueta="Subtotal" valor={resultado.subtotalGs} />
        {resultado.descuentoGs > 0 && <Linea etiqueta="Descuento" valor={-resultado.descuentoGs} />}
        <Linea etiqueta={config.preciosIncluyenIva ? "IVA contenido" : "IVA"} valor={resultado.ivaGs} />
        <div className="mt-2 flex items-center justify-between border-t border-white/20 pt-2 text-lg font-bold">
          <span>Total</span>
          <span>{formatearGs(resultado.totalGs)}</span>
        </div>
      </section>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      {guardadoOk && <p className="text-sm font-medium text-green-600">Presupuesto guardado.</p>}

      <button
        type="submit"
        disabled={enviando}
        className="h-11 w-full rounded-lg bg-marino font-semibold text-white disabled:opacity-60 sm:w-auto sm:px-8"
      >
        {enviando ? "Guardando..." : existente ? "Guardar cambios" : "Crear presupuesto"}
      </button>
    </form>
  );
}

function Linea({ etiqueta, valor }: { etiqueta: string; valor: number }) {
  return (
    <div className="flex items-center justify-between text-sm text-white/90">
      <span>{etiqueta}</span>
      <span>{formatearGs(valor)}</span>
    </div>
  );
}

function Campo({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-marino">{etiqueta}</label>
      {children}
    </div>
  );
}
