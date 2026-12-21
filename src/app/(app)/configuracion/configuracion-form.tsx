"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { configuracionSchema } from "@/lib/validaciones/empresa";

interface ValoresIniciales {
  prefijoCotizacion: string;
  siguienteNumero: number;
  ivaDefecto: "10" | "5" | "exento";
  preciosIncluyenIva: boolean;
  redondeoGs: 1 | 10 | 100 | 1000;
  validezDiasDefecto: number;
  condicionPagoDefecto: string;
  entregaDefecto: string;
  textoIntroDefecto: string;
  descuentoPrimerServicioPct: number;
}

export function ConfiguracionForm({ organizacionId, valores }: { organizacionId: string; valores: ValoresIniciales }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [enviando, setEnviando] = useState(false);

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);
    setOk(false);

    const formData = new FormData(evento.currentTarget);
    const parseo = configuracionSchema.safeParse({
      prefijoCotizacion: formData.get("prefijoCotizacion"),
      ivaDefecto: formData.get("ivaDefecto"),
      preciosIncluyenIva: formData.get("preciosIncluyenIva") === "on",
      redondeoGs: Number(formData.get("redondeoGs")),
      validezDiasDefecto: Number(formData.get("validezDiasDefecto")),
      condicionPagoDefecto: formData.get("condicionPagoDefecto"),
      entregaDefecto: formData.get("entregaDefecto"),
      textoIntroDefecto: formData.get("textoIntroDefecto") ?? "",
      descuentoPrimerServicioPct: Number(formData.get("descuentoPrimerServicioPct")),
    });
    if (!parseo.success) {
      setError(parseo.error.issues[0]?.message ?? "Datos inválidos");
      return;
    }

    setEnviando(true);
    const supabase = createClient();
    const { error: errorDb } = await supabase
      .from("configuracion")
      .update({
        prefijo_cotizacion: parseo.data.prefijoCotizacion,
        iva_defecto: parseo.data.ivaDefecto,
        precios_incluyen_iva: parseo.data.preciosIncluyenIva,
        redondeo_gs: parseo.data.redondeoGs,
        validez_dias_defecto: parseo.data.validezDiasDefecto,
        condicion_pago_defecto: parseo.data.condicionPagoDefecto,
        entrega_defecto: parseo.data.entregaDefecto,
        texto_intro_defecto: parseo.data.textoIntroDefecto || "",
        descuento_primer_servicio_pct: parseo.data.descuentoPrimerServicioPct,
      })
      .eq("organizacion_id", organizacionId);
    setEnviando(false);

    if (errorDb) return setError("No se pudo guardar");

    setOk(true);
    router.refresh();
  }

  return (
    <form onSubmit={manejarEnvio} className="space-y-4 rounded-xl bg-white p-4 shadow-sm">
      <h2 className="text-sm font-semibold text-marino">Configuración de cotizaciones</h2>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="Prefijo de cotización">
          <input
            name="prefijoCotizacion"
            required
            placeholder="Ej.: KNT-"
            defaultValue={valores.prefijoCotizacion}
            className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
          />
        </Campo>
        <Campo etiqueta="Próximo número">
          <input
            disabled
            value={valores.siguienteNumero}
            className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-base text-texto-secundario"
          />
        </Campo>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="IVA por defecto">
          <select name="ivaDefecto" defaultValue={valores.ivaDefecto} className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base">
            <option value="10">10%</option>
            <option value="5">5%</option>
            <option value="exento">Exento</option>
          </select>
        </Campo>
        <Campo etiqueta="Redondeo del total">
          <select name="redondeoGs" defaultValue={valores.redondeoGs} className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base">
            <option value={1}>Sin redondeo</option>
            <option value={100}>Al centenar (100 Gs.)</option>
            <option value={1000}>Al millar (1.000 Gs.)</option>
          </select>
        </Campo>
      </div>

      <label className="flex min-h-[44px] items-center gap-2 text-sm font-medium text-marino">
        <input type="checkbox" name="preciosIncluyenIva" defaultChecked={valores.preciosIncluyenIva} className="h-5 w-5 rounded border-slate-300" />
        Los precios del catálogo ya incluyen IVA
      </label>

      <div className="grid gap-4 sm:grid-cols-3">
        <Campo etiqueta="Validez (días)">
          <input
            name="validezDiasDefecto"
            type="number"
            min="1"
            required
            defaultValue={valores.validezDiasDefecto}
            className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
          />
        </Campo>
        <Campo etiqueta="Condición de pago">
          <input
            name="condicionPagoDefecto"
            required
            placeholder="Ej.: Contado"
            defaultValue={valores.condicionPagoDefecto}
            className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
          />
        </Campo>
        <Campo etiqueta="Entrega">
          <input
            name="entregaDefecto"
            required
            placeholder="Ej.: A coordinar"
            defaultValue={valores.entregaDefecto}
            className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
          />
        </Campo>
      </div>

      <Campo etiqueta="Texto introductorio por defecto">
        <textarea
          name="textoIntroDefecto"
          rows={3}
          placeholder="Por medio de la presente ponemos a su consideración la siguiente propuesta económica..."
          defaultValue={valores.textoIntroDefecto}
          className="w-full rounded-lg border border-slate-200 p-3 text-base"
        />
      </Campo>

      <Campo etiqueta="Descuento automático al primer servicio (%)">
        <input
          name="descuentoPrimerServicioPct"
          type="number"
          min="0"
          max="100"
          step="0.01"
          defaultValue={valores.descuentoPrimerServicioPct}
          className="h-11 w-full rounded-lg border border-slate-200 px-3 text-base"
        />
      </Campo>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      {ok && <p className="text-sm text-green-700">Guardado.</p>}

      <button
        type="submit"
        disabled={enviando}
        className="h-11 rounded-lg bg-marino px-6 text-sm font-semibold text-white disabled:opacity-60"
      >
        {enviando ? "Guardando..." : "Guardar configuración"}
      </button>
    </form>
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
