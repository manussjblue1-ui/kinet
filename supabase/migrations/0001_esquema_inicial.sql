-- =====================================================================
-- KINET EAS · Esquema de base de datos (Supabase / PostgreSQL)
-- Fase 1: clientes, catálogo y cotizaciones
-- Fases 2-3: servicios, cobros, egresos, fotos y finanzas
-- Ejecutar completo en el SQL Editor de Supabase (o como migración).
-- Montos en guaraníes: bigint, sin decimales.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0. Utilidades
-- ---------------------------------------------------------------------
create or replace function public.set_actualizado_en()
returns trigger language plpgsql as $$
begin
  new.actualizado_en := now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- 1. Organización, configuración y perfiles
-- ---------------------------------------------------------------------
create table public.organizaciones (
  id              uuid primary key default gen_random_uuid(),
  nombre          text not null,
  ruc             text,
  telefono        text,
  correo          text,
  direccion       text,
  eslogan         text,
  logo_path       text,            -- ruta en el bucket "empresa"
  firmante_nombre text,
  firmante_cargo  text,
  creado_en       timestamptz not null default now(),
  actualizado_en  timestamptz not null default now()
);

create table public.configuracion (
  organizacion_id               uuid primary key references public.organizaciones(id) on delete cascade,
  prefijo_cotizacion            text    not null default 'KNT-',
  siguiente_numero              integer not null default 1 check (siguiente_numero >= 1),
  iva_defecto                   text    not null default '10' check (iva_defecto in ('10','5','exento')),
  -- A CONFIRMAR con el dueño: ¿los precios del catálogo ya incluyen IVA?
  precios_incluyen_iva          boolean not null default true,
  -- A CONFIRMAR: redondeo del total final (1 = sin redondeo, 1000 = al millar)
  redondeo_gs                   integer not null default 1 check (redondeo_gs in (1,10,100,1000)),
  validez_dias_defecto          integer not null default 10 check (validez_dias_defecto > 0),
  condicion_pago_defecto        text    not null default 'Contado',
  entrega_defecto               text    not null default 'A coordinar',
  texto_intro_defecto           text    not null default 'Por medio de la presente ponemos a su consideración la siguiente propuesta económica para la realización del servicio indicado.',
  -- A CONFIRMAR: 0 = sin descuento automático al primer servicio
  descuento_primer_servicio_pct numeric(5,2) not null default 0 check (descuento_primer_servicio_pct between 0 and 100),
  actualizado_en                timestamptz not null default now()
);

create table public.perfiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  organizacion_id uuid not null references public.organizaciones(id) on delete cascade,
  rol             text not null default 'operador' check (rol in ('admin','operador')),
  nombre          text not null,
  activo          boolean not null default true,
  creado_en       timestamptz not null default now()
);
create index on public.perfiles (organizacion_id);

-- Funciones de apoyo para RLS (security definer para evitar recursión)
create or replace function public.mi_org()
returns uuid language sql stable security definer set search_path = public as $$
  select organizacion_id from public.perfiles where id = auth.uid() and activo
$$;

create or replace function public.es_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.perfiles where id = auth.uid() and activo and rol = 'admin')
$$;

-- Al crear un usuario desde el panel de Auth (o con la API de administración),
-- se crea su perfil si trae organizacion_id en app_metadata.
-- Se usa raw_app_meta_data porque el usuario NO puede modificarlo.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_org uuid;
  v_rol text;
begin
  v_org := nullif(new.raw_app_meta_data->>'organizacion_id', '')::uuid;
  if v_org is not null then
    v_rol := coalesce(nullif(new.raw_app_meta_data->>'rol', ''), 'operador');
    if v_rol not in ('admin','operador') then v_rol := 'operador'; end if;
    insert into public.perfiles (id, organizacion_id, rol, nombre)
    values (new.id, v_org, v_rol,
            coalesce(nullif(new.raw_user_meta_data->>'nombre', ''), split_part(coalesce(new.email, ''), '@', 1)))
    on conflict (id) do nothing;
  end if;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- 2. Clientes, ubicaciones y equipos
-- ---------------------------------------------------------------------
create table public.clientes (
  id              uuid primary key default gen_random_uuid(),
  organizacion_id uuid not null default public.mi_org() references public.organizaciones(id) on delete cascade,
  nombre          text not null,
  ruc             text,
  telefono        text,
  correo          text,
  notas           text,
  activo          boolean not null default true,
  creado_por      uuid default auth.uid() references public.perfiles(id) on delete set null,
  creado_en       timestamptz not null default now(),
  actualizado_en  timestamptz not null default now()
);
create index on public.clientes (organizacion_id, nombre);

create table public.ubicaciones (
  id              uuid primary key default gen_random_uuid(),
  organizacion_id uuid not null default public.mi_org() references public.organizaciones(id) on delete cascade,
  cliente_id      uuid not null references public.clientes(id) on delete cascade,
  nombre          text,            -- ej.: "Casa central", "Sucursal Luque"
  direccion       text,
  ciudad          text,
  referencia      text,
  lat             numeric(9,6) check (lat between -90 and 90),
  lng             numeric(9,6) check (lng between -180 and 180),
  creado_en       timestamptz not null default now(),
  unique (id, cliente_id)          -- permite validar que la ubicación pertenece al cliente
);
create index on public.ubicaciones (cliente_id);
create index on public.ubicaciones (organizacion_id);

create table public.equipos (
  id                        uuid primary key default gen_random_uuid(),
  organizacion_id           uuid not null default public.mi_org() references public.organizaciones(id) on delete cascade,
  ubicacion_id              uuid not null references public.ubicaciones(id) on delete cascade,
  marca                     text,
  modelo                    text,
  kva                       numeric(6,1) check (kva > 0),
  numero_serie              text,
  fecha_instalacion         date,
  proximo_mantenimiento     date,     -- base para los recordatorios
  notas                     text,
  activo                    boolean not null default true,
  creado_en                 timestamptz not null default now()
);
create index on public.equipos (ubicacion_id);
create index on public.equipos (organizacion_id, proximo_mantenimiento);

-- ---------------------------------------------------------------------
-- 3. Catálogo
-- ---------------------------------------------------------------------
create table public.catalogo_items (
  id                    uuid primary key default gen_random_uuid(),
  organizacion_id       uuid not null default public.mi_org() references public.organizaciones(id) on delete cascade,
  tipo                  text not null check (tipo in ('servicio','mano_obra','repuesto')),
  nombre                text not null,
  descripcion           text,
  kva                   numeric(6,1) check (kva > 0),
  precio_gs             bigint not null default 0 check (precio_gs >= 0),
  iva_tipo              text not null default '10' check (iva_tipo in ('10','5','exento')),
  observaciones_default text[] not null default '{}',   -- viñetas que se copian a la cotización
  plazo_default         text,
  activo                boolean not null default true,
  creado_en             timestamptz not null default now(),
  actualizado_en        timestamptz not null default now()
);
create index on public.catalogo_items (organizacion_id, activo, tipo);

-- ---------------------------------------------------------------------
-- 4. Cotizaciones
-- ---------------------------------------------------------------------
create table public.cotizaciones (
  id                    uuid primary key default gen_random_uuid(),
  organizacion_id       uuid not null default public.mi_org() references public.organizaciones(id) on delete cascade,
  numero                integer not null default 0,     -- lo asigna el trigger
  codigo                text not null default '',       -- ej.: KNT-16, lo asigna el trigger
  fecha                 date not null default (timezone('America/Asuncion', now()))::date,
  cliente_id            uuid not null references public.clientes(id),
  ubicacion_id          uuid,
  atencion              text,
  texto_intro           text,
  descuento_pct         numeric(5,2) not null default 0 check (descuento_pct between 0 and 100),
  descuento_motivo      text,
  validez_dias          integer not null default 10 check (validez_dias > 0),
  condicion_pago        text not null default 'Contado',
  entrega               text not null default 'A coordinar',
  observaciones         text[] not null default '{}',
  estado                text not null default 'borrador' check (estado in ('borrador','enviada','aceptada','rechazada')),
  -- Copia de la configuración al crear la cotización (no cambia si luego se edita la configuración)
  precios_incluyen_iva  boolean not null default true,
  redondeo_gs           integer not null default 1 check (redondeo_gs in (1,10,100,1000)),
  -- Totales: los calcula la base de datos, la app no los envía
  subtotal_gs           bigint not null default 0,
  descuento_gs          bigint not null default 0,
  iva_gs                bigint not null default 0,      -- IVA contenido (o agregado si los precios no lo incluyen)
  ajuste_redondeo_gs    bigint not null default 0,
  total_gs              bigint not null default 0,
  pdf_path              text,                           -- ruta en el bucket "cotizaciones"
  enviada_en            timestamptz,
  creado_por            uuid default auth.uid() references public.perfiles(id) on delete set null,
  creado_en             timestamptz not null default now(),
  actualizado_en        timestamptz not null default now(),
  unique (organizacion_id, numero),
  foreign key (ubicacion_id, cliente_id) references public.ubicaciones (id, cliente_id)
);
create index on public.cotizaciones (organizacion_id, fecha desc);
create index on public.cotizaciones (cliente_id);

create table public.cotizacion_items (
  id               uuid primary key default gen_random_uuid(),
  organizacion_id  uuid not null default public.mi_org() references public.organizaciones(id) on delete cascade,
  cotizacion_id    uuid not null references public.cotizaciones(id) on delete cascade,
  catalogo_item_id uuid references public.catalogo_items(id) on delete set null,
  orden            integer not null default 1,
  descripcion      text not null,                       -- copia del catálogo al cotizar
  plazo_entrega    text,
  cantidad         numeric(10,2) not null default 1 check (cantidad > 0),
  unidad           text not null default 'u.',
  precio_unit_gs   bigint not null check (precio_unit_gs >= 0),
  iva_tipo         text not null default '10' check (iva_tipo in ('10','5','exento')),
  total_linea_gs   bigint generated always as ((round(cantidad * precio_unit_gs))::bigint) stored
);
create index on public.cotizacion_items (cotizacion_id, orden);

-- ---------------------------------------------------------------------
-- 5. Servicios, cobros, egresos y fotos
-- ---------------------------------------------------------------------
create table public.servicios (
  id              uuid primary key default gen_random_uuid(),
  organizacion_id uuid not null default public.mi_org() references public.organizaciones(id) on delete cascade,
  cliente_id      uuid not null references public.clientes(id),
  ubicacion_id    uuid,
  equipo_id       uuid references public.equipos(id) on delete set null,
  cotizacion_id   uuid references public.cotizaciones(id) on delete set null,
  tipo            text not null check (tipo in ('instalacion','mantenimiento','reparacion','diagnostico','otro')),
  es_reclamo      boolean not null default false,
  estado          text not null default 'pendiente' check (estado in ('pendiente','en_curso','completado','cancelado')),
  fecha           date not null default (timezone('America/Asuncion', now()))::date,
  descripcion     text,
  notas           text,
  tecnico_id      uuid references public.perfiles(id) on delete set null,
  creado_por      uuid default auth.uid() references public.perfiles(id) on delete set null,
  creado_en       timestamptz not null default now(),
  actualizado_en  timestamptz not null default now(),
  foreign key (ubicacion_id, cliente_id) references public.ubicaciones (id, cliente_id)
);
create index on public.servicios (organizacion_id, fecha desc);
create index on public.servicios (cliente_id, fecha desc);
create index on public.servicios (equipo_id);

-- Lo que paga el cliente. Solo admin puede leerlo (ver RLS).
create table public.cobros (
  id              uuid primary key default gen_random_uuid(),
  organizacion_id uuid not null default public.mi_org() references public.organizaciones(id) on delete cascade,
  servicio_id     uuid not null references public.servicios(id) on delete cascade,
  fecha           date not null default (timezone('America/Asuncion', now()))::date,
  monto_gs        bigint not null check (monto_gs > 0),
  medio           text,
  nro_factura     text,
  creado_por      uuid default auth.uid() references public.perfiles(id) on delete set null,
  creado_en       timestamptz not null default now()
);
comment on column public.cobros.monto_gs is 'Monto SIN IVA (a confirmar con el dueño). La ganancia se calcula sobre montos sin IVA.';
create index on public.cobros (organizacion_id, fecha);
create index on public.cobros (servicio_id);

create table public.categorias_egreso (
  id              uuid primary key default gen_random_uuid(),
  organizacion_id uuid not null default public.mi_org() references public.organizaciones(id) on delete cascade,
  tipo            text not null check (tipo in ('material','operativo')),
  nombre          text not null,
  activo          boolean not null default true,
  unique (organizacion_id, tipo, nombre)
);

-- material = inversión (cables, parte eléctrica); operativo = combustible, traslado, mano de obra, etc.
create table public.egresos (
  id              uuid primary key default gen_random_uuid(),
  organizacion_id uuid not null default public.mi_org() references public.organizaciones(id) on delete cascade,
  servicio_id     uuid references public.servicios(id) on delete set null,   -- null = gasto general del taller
  tipo            text not null check (tipo in ('material','operativo')),
  categoria_id    uuid references public.categorias_egreso(id) on delete set null,
  descripcion     text,
  monto_gs        bigint not null check (monto_gs > 0),
  fecha           date not null default (timezone('America/Asuncion', now()))::date,
  proveedor       text,
  nro_factura     text,
  creado_por      uuid default auth.uid() references public.perfiles(id) on delete set null,
  creado_en       timestamptz not null default now()
);
create index on public.egresos (organizacion_id, fecha);
create index on public.egresos (servicio_id);

-- Solo se guardan rutas: el archivo vive en Storage (bucket "servicios")
create table public.archivos (
  id              uuid primary key default gen_random_uuid(),
  organizacion_id uuid not null default public.mi_org() references public.organizaciones(id) on delete cascade,
  servicio_id     uuid not null references public.servicios(id) on delete cascade,
  path            text not null,
  thumb_path      text,
  bytes           integer check (bytes >= 0),
  creado_por      uuid default auth.uid() references public.perfiles(id) on delete set null,
  creado_en       timestamptz not null default now()
);
create index on public.archivos (servicio_id);

-- ---------------------------------------------------------------------
-- 6. Lógica de cotizaciones: numeración, cálculo de totales y protecciones
-- ---------------------------------------------------------------------

-- Numeración correlativa sin saltos ni repetidos (el UPDATE bloquea la fila de configuración)
create or replace function public.asignar_numero_cotizacion()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  cfg record;
begin
  update public.configuracion
     set siguiente_numero = siguiente_numero + 1, actualizado_en = now()
   where organizacion_id = new.organizacion_id
  returning siguiente_numero - 1 as numero, prefijo_cotizacion, precios_incluyen_iva, redondeo_gs
       into cfg;
  if not found then
    raise exception 'Falta la configuración de la organización';
  end if;
  new.numero := cfg.numero;
  new.codigo := cfg.prefijo_cotizacion || cfg.numero::text;
  new.precios_incluyen_iva := cfg.precios_incluyen_iva;
  new.redondeo_gs := cfg.redondeo_gs;
  return new;
end $$;

create trigger cotizaciones_numero
  before insert on public.cotizaciones
  for each row execute function public.asignar_numero_cotizacion();

create or replace function public.proteger_cotizacion()
returns trigger language plpgsql as $$
begin
  if new.numero is distinct from old.numero
     or new.codigo is distinct from old.codigo
     or new.organizacion_id is distinct from old.organizacion_id then
    raise exception 'El número, el código y la organización de una cotización no se pueden modificar';
  end if;
  return new;
end $$;

create trigger cotizaciones_proteger
  before update on public.cotizaciones
  for each row execute function public.proteger_cotizacion();

-- Cálculo de totales.
--  * precios_incluyen_iva = true : el precio ya trae IVA; se descuenta y se informa el IVA contenido (1/11 o 1/21).
--  * precios_incluyen_iva = false: el precio es neto; el IVA (10% o 5%) se suma al final.
--  * El descuento se aplica sobre el subtotal; luego se redondea el total según la configuración.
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
   where cotizacion_id = p_id;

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

-- Las líneas solo se editan mientras la cotización está en borrador
create or replace function public.cotizacion_items_antes()
returns trigger language plpgsql set search_path = public as $$
declare
  v_estado text;
  v_org    uuid;
begin
  select estado, organizacion_id into v_estado, v_org
    from public.cotizaciones
   where id = coalesce(new.cotizacion_id, old.cotizacion_id);
  if not found then
    -- la cotización se está borrando: se permite el borrado en cascada
    return coalesce(new, old);
  end if;
  if v_estado <> 'borrador' then
    raise exception 'La cotización no está en borrador: vuelva a borrador para editar sus líneas';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  new.organizacion_id := v_org;
  return new;
end $$;

create trigger cotizacion_items_antes
  before insert or update or delete on public.cotizacion_items
  for each row execute function public.cotizacion_items_antes();

create or replace function public.cotizacion_items_despues()
returns trigger language plpgsql set search_path = public as $$
begin
  perform public.recalcular_cotizacion(coalesce(new.cotizacion_id, old.cotizacion_id));
  return null;
end $$;

create trigger cotizacion_items_despues
  after insert or update or delete on public.cotizacion_items
  for each row execute function public.cotizacion_items_despues();

create or replace function public.cotizaciones_recalcular_descuento()
returns trigger language plpgsql set search_path = public as $$
begin
  perform public.recalcular_cotizacion(new.id);
  return null;
end $$;

create trigger cotizaciones_descuento
  after update of descuento_pct on public.cotizaciones
  for each row
  when (old.descuento_pct is distinct from new.descuento_pct)
  execute function public.cotizaciones_recalcular_descuento();

-- ¿El cliente todavía no tiene servicios completados? (para el descuento del primer servicio)
create or replace function public.cliente_es_nuevo(p_cliente uuid)
returns boolean language sql stable set search_path = public as $$
  select not exists (
    select 1 from public.servicios s
     where s.cliente_id = p_cliente and s.estado = 'completado'
  )
$$;

-- Máximo 6 fotos por servicio
create or replace function public.limitar_fotos()
returns trigger language plpgsql set search_path = public as $$
begin
  if (select count(*) from public.archivos where servicio_id = new.servicio_id) >= 6 then
    raise exception 'Máximo 6 fotos por servicio';
  end if;
  return new;
end $$;

create trigger archivos_limite
  before insert on public.archivos
  for each row execute function public.limitar_fotos();

-- Fecha de actualización automática
create trigger t_actualizado before update on public.organizaciones  for each row execute function public.set_actualizado_en();
create trigger t_actualizado before update on public.configuracion    for each row execute function public.set_actualizado_en();
create trigger t_actualizado before update on public.clientes         for each row execute function public.set_actualizado_en();
create trigger t_actualizado before update on public.catalogo_items   for each row execute function public.set_actualizado_en();
create trigger t_actualizado before update on public.cotizaciones     for each row execute function public.set_actualizado_en();
create trigger t_actualizado before update on public.servicios        for each row execute function public.set_actualizado_en();

-- ---------------------------------------------------------------------
-- 7. Finanzas: vista y funciones (respetan RLS: solo admin ve cobros y egresos)
-- ---------------------------------------------------------------------
create or replace view public.v_margen_servicio with (security_invoker = true) as
select s.id as servicio_id,
       s.organizacion_id,
       s.cliente_id,
       s.fecha,
       s.tipo,
       coalesce(c.total, 0)::bigint                                  as cobrado_gs,
       coalesce(e.inv, 0)::bigint                                    as inversion_gs,
       coalesce(e.gas, 0)::bigint                                    as gastos_gs,
       (coalesce(c.total, 0) - coalesce(e.inv, 0) - coalesce(e.gas, 0))::bigint as ganancia_gs
  from public.servicios s
  left join (select servicio_id, sum(monto_gs) as total
               from public.cobros group by servicio_id) c on c.servicio_id = s.id
  left join (select servicio_id,
                    sum(monto_gs) filter (where tipo = 'material')  as inv,
                    sum(monto_gs) filter (where tipo = 'operativo') as gas
               from public.egresos group by servicio_id) e on e.servicio_id = s.id;

-- Tarjetas del dashboard (hoy, semana, mes): una sola llamada
create or replace function public.resumen_finanzas(p_desde date, p_hasta date)
returns table (cobrado bigint, inversion bigint, gastos bigint, ganancia bigint, cant_servicios integer)
language sql stable set search_path = public as $$
  select c.v, e.inv, e.gas, c.v - e.inv - e.gas, s.n
    from (select coalesce(sum(monto_gs), 0)::bigint as v
            from public.cobros where fecha between p_desde and p_hasta) c,
         (select coalesce(sum(monto_gs) filter (where tipo = 'material'), 0)::bigint  as inv,
                 coalesce(sum(monto_gs) filter (where tipo = 'operativo'), 0)::bigint as gas
            from public.egresos where fecha between p_desde and p_hasta) e,
         (select count(*)::integer as n
            from public.servicios
           where fecha between p_desde and p_hasta and estado <> 'cancelado') s
$$;

-- Serie para las barras: p_granularidad = 'day' | 'week' | 'month' (la semana empieza el lunes)
create or replace function public.finanzas_por_periodo(p_granularidad text, p_desde date, p_hasta date)
returns table (periodo date, cobrado bigint, inversion bigint, gastos bigint, ganancia bigint)
language plpgsql stable set search_path = public as $$
begin
  if p_granularidad not in ('day', 'week', 'month') then
    raise exception 'Granularidad inválida: use day, week o month';
  end if;
  return query
    with c as (
      select date_trunc(p_granularidad, fecha)::date as p, sum(monto_gs) as v
        from public.cobros
       where fecha between p_desde and p_hasta
       group by 1
    ), e as (
      select date_trunc(p_granularidad, fecha)::date as p,
             sum(monto_gs) filter (where tipo = 'material')  as inv,
             sum(monto_gs) filter (where tipo = 'operativo') as gas
        from public.egresos
       where fecha between p_desde and p_hasta
       group by 1
    )
    select coalesce(c.p, e.p),
           coalesce(c.v, 0)::bigint,
           coalesce(e.inv, 0)::bigint,
           coalesce(e.gas, 0)::bigint,
           (coalesce(c.v, 0) - coalesce(e.inv, 0) - coalesce(e.gas, 0))::bigint
      from c full join e on c.p = e.p
     order by 1;
end $$;

-- ---------------------------------------------------------------------
-- 8. Seguridad por filas (RLS)
--    admin    : todo.
--    operador : crea y edita clientes, cotizaciones y servicios; carga cobros y egresos
--               (sin poder leerlos); no edita el catálogo ni la configuración.
-- ---------------------------------------------------------------------

-- 8.1 Organización, configuración y perfiles
alter table public.organizaciones enable row level security;
create policy organizaciones_select on public.organizaciones for select to authenticated
  using (id = (select public.mi_org()));
create policy organizaciones_update on public.organizaciones for update to authenticated
  using (id = (select public.mi_org()) and (select public.es_admin()))
  with check (id = (select public.mi_org()));

alter table public.configuracion enable row level security;
create policy configuracion_select on public.configuracion for select to authenticated
  using (organizacion_id = (select public.mi_org()));
create policy configuracion_update on public.configuracion for update to authenticated
  using (organizacion_id = (select public.mi_org()) and (select public.es_admin()))
  with check (organizacion_id = (select public.mi_org()));

alter table public.perfiles enable row level security;
create policy perfiles_select on public.perfiles for select to authenticated
  using (organizacion_id = (select public.mi_org()));
create policy perfiles_update on public.perfiles for update to authenticated
  using (organizacion_id = (select public.mi_org()) and (select public.es_admin()))
  with check (organizacion_id = (select public.mi_org()));

-- 8.2 Todos leen, crean y editan; solo admin borra
do $$
declare t text;
begin
  foreach t in array array['clientes','ubicaciones','equipos','cotizaciones','servicios'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I on public.%I for select to authenticated using (organizacion_id = (select public.mi_org()))', t || '_select', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (organizacion_id = (select public.mi_org()))', t || '_insert', t);
    execute format('create policy %I on public.%I for update to authenticated using (organizacion_id = (select public.mi_org())) with check (organizacion_id = (select public.mi_org()))', t || '_update', t);
    execute format('create policy %I on public.%I for delete to authenticated using (organizacion_id = (select public.mi_org()) and (select public.es_admin()))', t || '_delete', t);
  end loop;
end $$;

-- 8.3 Líneas de cotización y fotos: todos leen, crean, editan y borran
--     (las líneas solo cambian en borrador: lo exige el trigger)
do $$
declare t text;
begin
  foreach t in array array['cotizacion_items','archivos'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I on public.%I for select to authenticated using (organizacion_id = (select public.mi_org()))', t || '_select', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (organizacion_id = (select public.mi_org()))', t || '_insert', t);
    execute format('create policy %I on public.%I for update to authenticated using (organizacion_id = (select public.mi_org())) with check (organizacion_id = (select public.mi_org()))', t || '_update', t);
    execute format('create policy %I on public.%I for delete to authenticated using (organizacion_id = (select public.mi_org()))', t || '_delete', t);
  end loop;
end $$;

-- 8.4 Catálogo y categorías: todos leen; solo admin escribe
do $$
declare t text;
begin
  foreach t in array array['catalogo_items','categorias_egreso'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I on public.%I for select to authenticated using (organizacion_id = (select public.mi_org()))', t || '_select', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (organizacion_id = (select public.mi_org()) and (select public.es_admin()))', t || '_insert', t);
    execute format('create policy %I on public.%I for update to authenticated using (organizacion_id = (select public.mi_org()) and (select public.es_admin())) with check (organizacion_id = (select public.mi_org()))', t || '_update', t);
    execute format('create policy %I on public.%I for delete to authenticated using (organizacion_id = (select public.mi_org()) and (select public.es_admin()))', t || '_delete', t);
  end loop;
end $$;

-- 8.5 Finanzas: todos pueden cargar (insert); solo admin lee, edita y borra.
--     Desde la app, el operador debe insertar sin pedir el registro de vuelta (sin .select()).
do $$
declare t text;
begin
  foreach t in array array['cobros','egresos'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (organizacion_id = (select public.mi_org()))', t || '_insert', t);
    execute format('create policy %I on public.%I for select to authenticated using (organizacion_id = (select public.mi_org()) and (select public.es_admin()))', t || '_select', t);
    execute format('create policy %I on public.%I for update to authenticated using (organizacion_id = (select public.mi_org()) and (select public.es_admin())) with check (organizacion_id = (select public.mi_org()))', t || '_update', t);
    execute format('create policy %I on public.%I for delete to authenticated using (organizacion_id = (select public.mi_org()) and (select public.es_admin()))', t || '_delete', t);
  end loop;
end $$;

-- 8.6 Permisos: nada para usuarios anónimos; RLS (arriba) filtra fila por fila para
--     'authenticated', pero antes de eso Postgres exige el permiso base sobre la tabla.
revoke all on all tables in schema public from anon;
revoke execute on all functions in schema public from public, anon;

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;

-- service_role (usado por src/lib/supabase/admin.ts, p. ej. el cron de recordatorios) bypassa RLS,
-- pero igual necesita el permiso base sobre la tabla para poder hacer SELECT/INSERT/UPDATE/DELETE.
grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to service_role;

grant execute on function
  public.mi_org(),
  public.es_admin(),
  public.recalcular_cotizacion(uuid),
  public.cliente_es_nuevo(uuid),
  public.resumen_finanzas(date, date),
  public.finanzas_por_periodo(text, date, date)
to authenticated;

-- ---------------------------------------------------------------------
-- 9. Storage: buckets privados y límites (las fotos se comprimen en el teléfono antes de subir)
--    Convención de rutas: {organizacion_id}/...  (ej.: <org>/<servicio>/<archivo>.webp)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('servicios',    'servicios',    false,  512000, array['image/webp', 'image/jpeg']),
  ('cotizaciones', 'cotizaciones', false, 2097152, array['application/pdf']),
  ('empresa',      'empresa',      false, 1048576, array['image/png', 'image/webp'])
on conflict (id) do nothing;

create policy storage_org_lee on storage.objects for select to authenticated
  using (bucket_id in ('servicios', 'cotizaciones', 'empresa')
         and (storage.foldername(name))[1] = (select public.mi_org())::text);

create policy storage_org_sube on storage.objects for insert to authenticated
  with check (bucket_id in ('servicios', 'cotizaciones')
              and (storage.foldername(name))[1] = (select public.mi_org())::text);

create policy storage_org_borra on storage.objects for delete to authenticated
  using (bucket_id in ('servicios', 'cotizaciones')
         and (storage.foldername(name))[1] = (select public.mi_org())::text);

create policy storage_admin_empresa on storage.objects for all to authenticated
  using (bucket_id = 'empresa'
         and (storage.foldername(name))[1] = (select public.mi_org())::text
         and (select public.es_admin()))
  with check (bucket_id = 'empresa'
              and (storage.foldername(name))[1] = (select public.mi_org())::text
              and (select public.es_admin()));
