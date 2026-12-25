-- =====================================================================
-- KINET EAS · Stock: cantidad disponible y descuento asignado a un presupuesto
-- =====================================================================

alter table public.catalogo_items
  add column cantidad_stock integer not null default 0 check (cantidad_stock >= 0);

create table public.movimientos_stock (
  id               uuid primary key default gen_random_uuid(),
  organizacion_id  uuid not null default public.mi_org() references public.organizaciones(id) on delete cascade,
  catalogo_item_id uuid not null references public.catalogo_items(id) on delete cascade,
  cotizacion_id    uuid references public.cotizaciones(id) on delete set null,
  cantidad         integer not null check (cantidad > 0),
  creado_por       uuid default auth.uid() references public.perfiles(id) on delete set null,
  creado_en        timestamptz not null default now()
);
create index on public.movimientos_stock (organizacion_id, creado_en desc);
create index on public.movimientos_stock (catalogo_item_id);
create index on public.movimientos_stock (cotizacion_id);

alter table public.movimientos_stock enable row level security;
create policy movimientos_stock_select on public.movimientos_stock for select to authenticated
  using (organizacion_id = (select public.mi_org()));

grant select on public.movimientos_stock to authenticated;
grant select, insert, update, delete on public.movimientos_stock to service_role;

-- Única vía para descontar stock: valida que el ítem (y el presupuesto, si se
-- pasa) sean de la misma organización, evita quedar en negativo, descuenta y
-- deja registro — todo en una transacción. No hay policy de insert/update
-- directa para catalogo_items.cantidad_stock ni movimientos_stock: se evita
-- así que alguien edite el stock sin dejar rastro.
create or replace function public.descontar_stock(p_item_id uuid, p_cantidad integer, p_cotizacion_id uuid default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_org uuid;
  v_stock_actual integer;
begin
  if p_cantidad <= 0 then
    raise exception 'La cantidad debe ser mayor a 0';
  end if;

  select organizacion_id, cantidad_stock into v_org, v_stock_actual
    from public.catalogo_items where id = p_item_id;
  if v_org is null or v_org <> (select public.mi_org()) then
    raise exception 'Ítem no encontrado';
  end if;
  if v_stock_actual < p_cantidad then
    raise exception 'Stock insuficiente (disponible: %)', v_stock_actual;
  end if;

  if p_cotizacion_id is not null then
    perform 1 from public.cotizaciones where id = p_cotizacion_id and organizacion_id = v_org;
    if not found then
      raise exception 'Presupuesto no encontrado';
    end if;
  end if;

  update public.catalogo_items set cantidad_stock = cantidad_stock - p_cantidad where id = p_item_id;

  insert into public.movimientos_stock (organizacion_id, catalogo_item_id, cotizacion_id, cantidad)
  values (v_org, p_item_id, p_cotizacion_id, p_cantidad);
end $$;

grant execute on function public.descontar_stock(uuid, integer, uuid) to authenticated;
