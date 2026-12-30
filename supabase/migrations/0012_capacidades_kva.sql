-- =====================================================================
-- KINET EAS · Capacidades estándar de equipos (kVA) configurables
-- Antes estaban hardcodeadas en el frontend (selector-kva.tsx); ahora el
-- admin las administra desde Configuración, y SelectorKva las lee de acá
-- (con la misma lista anterior como default, para no romper nada existente).
-- =====================================================================

alter table public.configuracion
  add column capacidades_kva numeric(6,1)[] not null default '{7.5,10,13,15,20,22,30,33,40,50,60}';
