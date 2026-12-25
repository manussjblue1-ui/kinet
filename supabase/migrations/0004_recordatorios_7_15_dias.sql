-- =====================================================================
-- KINET EAS · Recordatorios de mantenimiento a 15 y 7 días
-- Reemplaza el aviso único de "30 días antes" por dos avisos puntuales:
-- a 15 días y a 7 días del vencimiento. El de "vencido" se mantiene igual.
-- =====================================================================

alter table public.equipos
  add column recordatorio_15_enviado boolean not null default false,
  add column recordatorio_7_enviado  boolean not null default false;

alter table public.equipos
  drop column recordatorio_30_enviado;

create or replace function public.reiniciar_recordatorios_equipo()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.proximo_mantenimiento is distinct from old.proximo_mantenimiento then
    new.recordatorio_15_enviado := false;
    new.recordatorio_7_enviado := false;
    new.recordatorio_vencido_enviado := false;
  end if;
  return new;
end $$;
