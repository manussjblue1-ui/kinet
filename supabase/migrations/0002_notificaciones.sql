-- =====================================================================
-- KINET EAS · Notificaciones push para recordatorios de mantenimiento
-- Ejecutar en el SQL Editor de Supabase, después de 0001_esquema_inicial.sql.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Evitar reenviar el mismo aviso todos los días: se marca cuando ya se
--    avisó (30 días antes / vencido), y se reinicia solo si se reprograma
--    la fecha de próximo mantenimiento.
-- ---------------------------------------------------------------------
alter table public.equipos
  add column recordatorio_30_enviado      boolean not null default false,
  add column recordatorio_vencido_enviado boolean not null default false;

create or replace function public.reiniciar_recordatorios_equipo()
returns trigger language plpgsql as $$
begin
  if new.proximo_mantenimiento is distinct from old.proximo_mantenimiento then
    new.recordatorio_30_enviado := false;
    new.recordatorio_vencido_enviado := false;
  end if;
  return new;
end $$;

create trigger equipos_reiniciar_recordatorios
  before update on public.equipos
  for each row execute function public.reiniciar_recordatorios_equipo();

-- ---------------------------------------------------------------------
-- 2. Suscripciones push (una fila por celular/navegador que activó avisos)
-- ---------------------------------------------------------------------
create table public.suscripciones_push (
  id              uuid primary key default gen_random_uuid(),
  organizacion_id uuid not null default public.mi_org() references public.organizaciones(id) on delete cascade,
  perfil_id       uuid not null default auth.uid() references public.perfiles(id) on delete cascade,
  endpoint        text not null unique,
  p256dh          text not null,
  auth            text not null,
  creado_en       timestamptz not null default now()
);
create index on public.suscripciones_push (organizacion_id);
create index on public.suscripciones_push (perfil_id);

alter table public.suscripciones_push enable row level security;

-- Cada quien ve y borra solo su propia suscripción (la de su celular/navegador).
create policy suscripciones_push_select on public.suscripciones_push for select to authenticated
  using (perfil_id = auth.uid());
create policy suscripciones_push_insert on public.suscripciones_push for insert to authenticated
  with check (perfil_id = auth.uid() and organizacion_id = (select public.mi_org()));
create policy suscripciones_push_delete on public.suscripciones_push for delete to authenticated
  using (perfil_id = auth.uid());

grant select, insert, delete on public.suscripciones_push to authenticated;

-- Nota: el trabajo programado (cron) que envía los avisos corre con la
-- service_role key (bypassa RLS a propósito, para leer todas las
-- organizaciones) — nunca se expone al navegador.
