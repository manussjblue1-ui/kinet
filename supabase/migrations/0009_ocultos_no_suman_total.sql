-- =====================================================================
-- KINET EAS · Los ítems ocultos (calculadora) NO suman al total del presupuesto
-- Son solo referencia interna de cómo se armó el precio. El total real lo
-- define el/los ítem(s) visibles (los que ve el cliente en el PDF).
-- =====================================================================

create or replace function public.recalcular_cotizacion(p_id uuid)
returns void language plpgsql set search_path = public as $$
declare
  c        record;
  f        numeric;
  v_sub    numeric;
  v_iva    numeric;
  v_desc   numeric;
  v_exacto numeric;
  v_total  numeric;
begin
  select precios_incluyen_iva, descuento_pct, redondeo_gs
    into c
    from public.cotizaciones where id = p_id;
  if not found then
    return;
  end if;

  f := 1 - c.descuento_pct / 100;

  select coalesce(sum(total_linea_gs), 0),
         coalesce(sum(round(total_linea_gs * f *
           case when c.precios_incluyen_iva
                then case iva_tipo when '10' then 1.0/11 when '5' then 1.0/21 else 0 end
                else case iva_tipo when '10' then 0.10   when '5' then 0.05   else 0 end
           end)), 0)
    into v_sub, v_iva
    from public.cotizacion_items
   where cotizacion_id = p_id
     and not oculto_en_pdf;

  v_desc   := round(v_sub * c.descuento_pct / 100);
  v_exacto := case when c.precios_incluyen_iva then v_sub - v_desc else v_sub - v_desc + v_iva end;
  v_total  := round(v_exacto / c.redondeo_gs) * c.redondeo_gs;

  update public.cotizaciones
     set subtotal_gs        = v_sub::bigint,
         descuento_gs       = v_desc::bigint,
         iva_gs             = v_iva::bigint,
         ajuste_redondeo_gs = (v_total - v_exacto)::bigint,
         total_gs           = v_total::bigint
   where id = p_id;
end $$;

-- Recalcula las cotizaciones que ya tenían ítems ocultos, para que su total
-- deje de incluirlos.
do $$
declare r record;
begin
  for r in select distinct cotizacion_id as id from public.cotizacion_items where oculto_en_pdf loop
    perform public.recalcular_cotizacion(r.id);
  end loop;
end $$;
