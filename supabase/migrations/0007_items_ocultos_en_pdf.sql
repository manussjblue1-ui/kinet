-- =====================================================================
-- KINET EAS · Ítems de presupuesto ocultos en el PDF
-- Permite marcar un ítem (ej. los que vienen de la calculadora) para que
-- solo se vea en la app (ficha interna del presupuesto) y no en el PDF
-- que recibe el cliente. El total del presupuesto sigue sumando todos
-- los ítems igual; el PDF agrupa los ocultos en una sola línea.
-- =====================================================================

alter table public.cotizacion_items
  add column oculto_en_pdf boolean not null default false;
