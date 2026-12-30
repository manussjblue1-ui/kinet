-- =====================================================================
-- KINET EAS · Rastro de auditoría: quién modificó una cuenta o un presupuesto
-- cotizaciones ya tenía creado_por + actualizado_en (trigger genérico
-- set_actualizado_en); acá se agrega actualizado_por tanto ahí como en
-- cuentas, con un trigger nuevo que fija ambos campos. No se tocan las
-- demás tablas que usan el trigger genérico (clientes, servicios,
-- calculos, etc.) — esto es específico a lo que se pidió.
-- =====================================================================

alter table public.cuentas
  add column actualizado_por uuid references public.perfiles(id) on delete set null,
  add column actualizado_en timestamptz not null default now();

alter table public.cotizaciones
  add column actualizado_por uuid references public.perfiles(id) on delete set null;

create or replace function public.marcar_quien_actualiza()
returns trigger language plpgsql set search_path = public as $$
begin
  new.actualizado_en := now();
  new.actualizado_por := auth.uid();
  return new;
end $$;

create trigger t_actualizado before update on public.cuentas
  for each row execute function public.marcar_quien_actualiza();

drop trigger t_actualizado on public.cotizaciones;
create trigger t_actualizado before update on public.cotizaciones
  for each row execute function public.marcar_quien_actualiza();
