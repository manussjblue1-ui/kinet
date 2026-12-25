-- =====================================================================
-- KINET EAS · Calculadora de presupuestos (prototipo)
-- Guarda "cintas" de cálculo (items + total), opcionalmente vinculadas
-- a una cotización. Pensado para iterar una vez el cliente confirme
-- exactamente qué necesita.
-- =====================================================================

create table public.calculos (
  id              uuid primary key default gen_random_uuid(),
  organizacion_id uuid not null default public.mi_org() references public.organizaciones(id) on delete cascade,
  cotizacion_id   uuid references public.cotizaciones(id) on delete set null,
  nombre          text,
  items           jsonb not null default '[]'::jsonb,
  total_gs        bigint not null default 0,
  creado_por      uuid default auth.uid() references public.perfiles(id) on delete set null,
  creado_en       timestamptz not null default now(),
  actualizado_en  timestamptz not null default now()
);
create index on public.calculos (organizacion_id, creado_en desc);
create index on public.calculos (cotizacion_id);

create trigger t_actualizado before update on public.calculos for each row execute function public.set_actualizado_en();

-- Mismo criterio que clientes/cotizaciones/servicios: todos leen, crean y
-- editan; solo admin borra.
alter table public.calculos enable row level security;
create policy calculos_select on public.calculos for select to authenticated
  using (organizacion_id = (select public.mi_org()));
create policy calculos_insert on public.calculos for insert to authenticated
  with check (organizacion_id = (select public.mi_org()));
create policy calculos_update on public.calculos for update to authenticated
  using (organizacion_id = (select public.mi_org())) with check (organizacion_id = (select public.mi_org()));
create policy calculos_delete on public.calculos for delete to authenticated
  using (organizacion_id = (select public.mi_org()) and (select public.es_admin()));

grant select, insert, update, delete on public.calculos to authenticated;
grant select, insert, update, delete on public.calculos to service_role;
