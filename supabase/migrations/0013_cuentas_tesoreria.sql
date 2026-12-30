-- =====================================================================
-- KINET EAS · Tesorería: cuentas (cajas/bancos) con saldo
-- Dos cuentas fijas por organización (no se crean/borran desde la app),
-- cada una con un diseño visual distinto en la UI. El saldo visible es
-- saldo_inicial_gs + cobros asignados - egresos asignados a esa cuenta.
-- Los cobros/egresos ya cargados antes de esto quedan con cuenta_id null
-- a propósito (no se les asigna nada retroactivamente).
-- =====================================================================

create table public.cuentas (
  id               uuid primary key default gen_random_uuid(),
  organizacion_id  uuid not null default public.mi_org() references public.organizaciones(id) on delete cascade,
  nombre           text not null,
  diseno           text not null check (diseno in ('azul', 'continental')),
  saldo_inicial_gs bigint not null default 0,
  orden            integer not null default 0,
  creado_en        timestamptz not null default now()
);
create index on public.cuentas (organizacion_id);

alter table public.cobros add column cuenta_id uuid references public.cuentas(id) on delete set null;
alter table public.egresos add column cuenta_id uuid references public.cuentas(id) on delete set null;

-- Mismo nivel de sensibilidad que cobros/egresos: solo admin lee y edita.
-- No hay política de insert/delete a propósito — las únicas 2 filas por
-- organización se crean acá mismo, nunca desde la app.
alter table public.cuentas enable row level security;
create policy cuentas_select on public.cuentas for select to authenticated
  using (organizacion_id = (select public.mi_org()) and (select public.es_admin()));
create policy cuentas_update on public.cuentas for update to authenticated
  using (organizacion_id = (select public.mi_org()) and (select public.es_admin()))
  with check (organizacion_id = (select public.mi_org()));

grant select, update on public.cuentas to authenticated;

insert into public.cuentas (organizacion_id, nombre, diseno, orden)
select id, 'Efectivo', 'azul', 1 from public.organizaciones
union all
select id, 'Banco Continental', 'continental', 2 from public.organizaciones;
