-- =====================================================================
-- KINET EAS · Inventario v2
-- Catálogo comercial e inventario físico son conceptos separados.
-- No elimina ni transforma automáticamente los datos legados de stock.
-- =====================================================================

-- Los egresos históricos quedan sin medio; el campo es opcional y aditivo.
alter table public.egresos add column if not exists medio text;

create table public.inventario_materiales (
  id                       uuid primary key default gen_random_uuid(),
  organizacion_id          uuid not null default public.mi_org() references public.organizaciones(id) on delete cascade,
  catalogo_item_id         uuid unique references public.catalogo_items(id) on delete set null,
  nombre                   text not null,
  categoria                text,
  unidad_medida            text not null check (unidad_medida in ('unidades','galones','litros','kilogramos','metros','cajas')),
  permite_decimales        boolean not null default false,
  cantidad_disponible      numeric(18,3) not null default 0 check (cantidad_disponible >= 0),
  cantidad_con_costo       numeric(18,3) not null default 0 check (cantidad_con_costo >= 0),
  valor_conocido_gs        numeric(20,6) not null default 0 check (valor_conocido_gs >= 0),
  cantidad_sin_costo       numeric(18,3) not null default 0 check (cantidad_sin_costo >= 0),
  costo_promedio_gs        numeric(20,6) check (costo_promedio_gs >= 0),
  valoracion_incompleta    boolean not null default false,
  activo                   boolean not null default true,
  clave_creacion           uuid,
  payload_creacion         jsonb,
  creado_en                timestamptz not null default now(),
  actualizado_en           timestamptz not null default now(),
  check (cantidad_disponible = cantidad_con_costo + cantidad_sin_costo),
  check ((cantidad_sin_costo = 0 and not valoracion_incompleta) or (cantidad_sin_costo > 0 and valoracion_incompleta)),
  check ((cantidad_sin_costo = 0 and (cantidad_disponible = 0 or costo_promedio_gs is not null)) or cantidad_sin_costo > 0)
);
create index inventario_materiales_org_activo_idx on public.inventario_materiales (organizacion_id, activo, nombre);
create index inventario_materiales_catalogo_idx on public.inventario_materiales (catalogo_item_id) where catalogo_item_id is not null;
create unique index inventario_materiales_creacion_idempotente_idx
  on public.inventario_materiales (organizacion_id, clave_creacion) where clave_creacion is not null;

create table public.movimientos_inventario (
  id                         uuid primary key default gen_random_uuid(),
  organizacion_id            uuid not null references public.organizaciones(id) on delete cascade,
  material_id                uuid not null references public.inventario_materiales(id) on delete restrict,
  tipo                       text not null check (tipo in ('entrada_inicial','reposicion','consumo','ajuste','reversion','regularizacion_costo')),
  cantidad                   numeric(18,3) not null default 0 check (cantidad >= 0),
  cantidad_con_costo         numeric(18,3) not null default 0 check (cantidad_con_costo >= 0),
  costo_unitario_gs          numeric(20,6) check (costo_unitario_gs >= 0),
  costo_total_gs             numeric(20,6) check (costo_total_gs >= 0),
  costo_desconocido          boolean not null default false,
  existencias_anteriores     numeric(18,3) not null check (existencias_anteriores >= 0),
  existencias_posteriores    numeric(18,3) not null check (existencias_posteriores >= 0),
  valor_anterior_gs          numeric(20,6) not null check (valor_anterior_gs >= 0),
  valor_posterior_gs         numeric(20,6) not null check (valor_posterior_gs >= 0),
  fecha_efectiva             date not null,
  creado_en                  timestamptz not null default now(),
  creado_por                 uuid references public.perfiles(id) on delete set null,
  cotizacion_id              uuid references public.cotizaciones(id) on delete set null,
  proveedor                  text,
  observaciones              text,
  movimiento_original_id     uuid references public.movimientos_inventario(id) on delete restrict,
  clave_idempotencia         uuid,
  payload_idempotencia       jsonb,
  check ((tipo = 'regularizacion_costo' and cantidad = 0) or (tipo <> 'regularizacion_costo' and cantidad > 0)),
  check ((costo_desconocido and costo_unitario_gs is null and costo_total_gs is null) or not costo_desconocido)
);
create index movimientos_inventario_material_fecha_idx on public.movimientos_inventario (material_id, fecha_efectiva, creado_en, id);
create index movimientos_inventario_cotizacion_idx on public.movimientos_inventario (cotizacion_id) where cotizacion_id is not null;
create unique index movimientos_inventario_idempotencia_idx
  on public.movimientos_inventario (organizacion_id, clave_idempotencia) where clave_idempotencia is not null;
create unique index movimientos_inventario_reversion_idx
  on public.movimientos_inventario (movimiento_original_id) where movimiento_original_id is not null;

create table public.asignaciones_egreso_inventario (
  id                         uuid primary key default gen_random_uuid(),
  organizacion_id            uuid not null references public.organizaciones(id) on delete cascade,
  egreso_id                  uuid not null references public.egresos(id) on delete restrict,
  movimiento_id              uuid not null unique references public.movimientos_inventario(id) on delete restrict,
  monto_asignado_gs          bigint not null check (monto_asignado_gs > 0),
  creado_en                  timestamptz not null default now(),
  creado_por                 uuid references public.perfiles(id) on delete set null
);
create index asignaciones_egreso_inventario_egreso_idx on public.asignaciones_egreso_inventario (egreso_id);

create or replace function public.inventario_es_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.perfiles p
    where p.id = auth.uid() and p.organizacion_id = public.mi_org() and p.rol = 'admin' and p.activo
  )
$$;

-- Ninguna modificación física se hace por UPDATE directo ni desde el catálogo.
create or replace function public.proteger_stock_legado_migrado()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.cantidad_stock is distinct from old.cantidad_stock
     and exists (select 1 from public.inventario_materiales m where m.catalogo_item_id = old.id) then
    raise exception 'INV_STOCK_LEGADO_MIGRADO: este ítem ya usa Inventario';
  end if;
  return new;
end $$;
drop trigger if exists catalogo_proteger_stock_legado_migrado on public.catalogo_items;
create trigger catalogo_proteger_stock_legado_migrado
  before update of cantidad_stock on public.catalogo_items
  for each row execute function public.proteger_stock_legado_migrado();

-- Sustituye la RPC legada sin romperla: solo bloquea ítems que ya migraron.
create or replace function public.descontar_stock(p_item_id uuid, p_cantidad integer, p_cotizacion_id uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
declare v_org uuid; v_stock_actual integer;
begin
  if exists (select 1 from public.inventario_materiales m where m.catalogo_item_id = p_item_id) then
    raise exception 'INV_STOCK_LEGADO_MIGRADO: registre el consumo desde Inventario';
  end if;
  if p_cantidad <= 0 then raise exception 'La cantidad debe ser mayor a 0'; end if;
  select c.organizacion_id, c.cantidad_stock into v_org, v_stock_actual
    from public.catalogo_items c where c.id = p_item_id for update;
  if v_org is null or v_org <> public.mi_org() then raise exception 'Ítem no encontrado'; end if;
  if v_stock_actual < p_cantidad then raise exception 'Stock insuficiente (disponible: %)', v_stock_actual; end if;
  if p_cotizacion_id is not null and not exists (
    select 1 from public.cotizaciones q where q.id = p_cotizacion_id and q.organizacion_id = v_org
  ) then raise exception 'Presupuesto no encontrado'; end if;
  update public.catalogo_items set cantidad_stock = cantidad_stock - p_cantidad where id = p_item_id;
  insert into public.movimientos_stock (organizacion_id, catalogo_item_id, cotizacion_id, cantidad)
  values (v_org, p_item_id, p_cotizacion_id, p_cantidad);
end $$;

create or replace function public.proteger_egreso_asignado()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_asignado bigint;
begin
  if tg_op = 'DELETE' and exists (select 1 from public.asignaciones_egreso_inventario a where a.egreso_id = old.id) then
    raise exception 'INV_EGRESO_VINCULADO: no se puede eliminar un egreso asignado a Inventario';
  end if;
  if tg_op = 'UPDATE' and exists (select 1 from public.asignaciones_egreso_inventario a where a.egreso_id = old.id) then
    if new.organizacion_id <> old.organizacion_id or new.tipo <> 'material' then
      raise exception 'INV_EGRESO_VINCULADO: no se puede cambiar organización ni tipo del egreso';
    end if;
    select coalesce(sum(a.monto_asignado_gs), 0) into v_asignado
      from public.asignaciones_egreso_inventario a where a.egreso_id = old.id;
    if new.monto_gs < v_asignado then
      raise exception 'INV_EGRESO_ASIGNADO_EXCEDE: el importe asignado es %', v_asignado;
    end if;
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
drop trigger if exists egresos_proteger_asignaciones_inventario on public.egresos;
create trigger egresos_proteger_asignaciones_inventario
  before update or delete on public.egresos
  for each row execute function public.proteger_egreso_asignado();

create or replace function public.crear_material_inventario(
  p_nombre text, p_categoria text, p_unidad text, p_permite_decimales boolean,
  p_catalogo_item_id uuid default null, p_cantidad_inicial numeric default 0, p_costo_inicial_gs numeric default null,
  p_fecha_efectiva date default (timezone('America/Asuncion', now()))::date, p_proveedor text default null,
  p_observaciones text default null, p_clave_idempotencia uuid default null
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_org uuid := public.mi_org(); v_payload jsonb; v_existente public.inventario_materiales%rowtype;
begin
  if not public.inventario_es_admin() then raise exception 'INV_NO_AUTORIZADO'; end if;
  if p_nombre is null or btrim(p_nombre) = '' then raise exception 'INV_NOMBRE_REQUERIDO'; end if;
  if p_unidad not in ('unidades','galones','litros','kilogramos','metros','cajas') then raise exception 'INV_UNIDAD_INVALIDA'; end if;
  if p_cantidad_inicial is null or p_cantidad_inicial < 0 then raise exception 'INV_CANTIDAD_INVALIDA'; end if;
  if p_cantidad_inicial > 0 and p_costo_inicial_gs is null then raise exception 'INV_COSTO_REQUERIDO'; end if;
  v_payload := jsonb_build_object('nombre', btrim(p_nombre), 'categoria', p_categoria, 'unidad', p_unidad,
    'decimales', p_permite_decimales, 'catalogo', p_catalogo_item_id, 'cantidad', p_cantidad_inicial,
    'costo', p_costo_inicial_gs, 'fecha', p_fecha_efectiva, 'proveedor', p_proveedor);
  if p_clave_idempotencia is not null then
    select * into v_existente from public.inventario_materiales m where m.organizacion_id = v_org and m.clave_creacion = p_clave_idempotencia;
    if found then
      if v_existente.payload_creacion <> v_payload then raise exception 'INV_IDEMPOTENCIA_INCOMPATIBLE'; end if;
      return v_existente.id;
    end if;
  end if;
  if p_catalogo_item_id is not null and not exists (
    select 1 from public.catalogo_items c where c.id = p_catalogo_item_id and c.organizacion_id = v_org
  ) then raise exception 'INV_CATALOGO_INVALIDO'; end if;
  insert into public.inventario_materiales (organizacion_id, catalogo_item_id, nombre, categoria, unidad_medida, permite_decimales, clave_creacion, payload_creacion)
  values (v_org, p_catalogo_item_id, btrim(p_nombre), nullif(btrim(p_categoria), ''), p_unidad, coalesce(p_permite_decimales, false), p_clave_idempotencia, v_payload)
  returning id into v_id;
  if p_cantidad_inicial > 0 then
    perform public.registrar_movimiento_inventario(v_id, 'entrada_inicial', p_cantidad_inicial, p_costo_inicial_gs,
      p_fecha_efectiva, null, p_observaciones, p_proveedor, 'solo_inventario', null, null, null, p_clave_idempotencia);
  end if;
  return v_id;
end $$;

-- Entrada, reposición, consumo y ajuste. La clave de idempotencia pertenece a la organización.
create or replace function public.registrar_movimiento_inventario(
  p_material_id uuid, p_tipo text, p_cantidad numeric, p_costo_unitario_gs numeric,
  p_fecha_efectiva date, p_cotizacion_id uuid default null, p_observaciones text default null,
  p_proveedor text default null, p_modo_financiero text default 'solo_inventario',
  p_egreso_id uuid default null, p_monto_egreso_gs bigint default null, p_medio_egreso text default null,
  p_clave_idempotencia uuid default null
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid := public.mi_org(); v_admin boolean := public.inventario_es_admin(); v_material public.inventario_materiales%rowtype;
  v_ultimo date; v_payload jsonb; v_existente public.movimientos_inventario%rowtype; v_mov_id uuid;
  v_entrada boolean; v_salida boolean; v_costo_desconocido boolean := false; v_q_con_costo numeric(18,3) := 0;
  v_valor_afectado numeric(20,6) := 0; v_costo_total numeric(20,6); v_egreso uuid; v_asignado bigint; v_total_entrada numeric(20,6);
begin
  if auth.uid() is null then raise exception 'INV_NO_AUTORIZADO'; end if;
  if p_tipo not in ('entrada_inicial','reposicion','consumo','ajuste') then raise exception 'INV_TIPO_INVALIDO'; end if;
  if p_cantidad is null or p_cantidad <= 0 then raise exception 'INV_CANTIDAD_INVALIDA'; end if;
  if p_fecha_efectiva is null then raise exception 'INV_FECHA_REQUERIDA'; end if;
  v_payload := jsonb_build_object('material', p_material_id, 'tipo', p_tipo, 'cantidad', p_cantidad, 'costo', p_costo_unitario_gs,
    'fecha', p_fecha_efectiva, 'cotizacion', p_cotizacion_id, 'modo', p_modo_financiero, 'egreso', p_egreso_id, 'monto', p_monto_egreso_gs);
  if p_clave_idempotencia is not null then
    select * into v_existente from public.movimientos_inventario m
      where m.organizacion_id = v_org and m.clave_idempotencia = p_clave_idempotencia;
    if found then
      if v_existente.payload_idempotencia <> v_payload then raise exception 'INV_IDEMPOTENCIA_INCOMPATIBLE'; end if;
      return jsonb_build_object('movimiento_id', v_existente.id, 'idempotente', true, 'existencias', v_existente.existencias_posteriores);
    end if;
  end if;
  select * into v_material from public.inventario_materiales m where m.id = p_material_id and m.organizacion_id = v_org for update;
  if not found then raise exception 'INV_MATERIAL_NO_ENCONTRADO'; end if;
  if not v_material.activo and p_tipo <> 'consumo' then raise exception 'INV_MATERIAL_ARCHIVADO'; end if;
  if not v_material.permite_decimales and trunc(p_cantidad) <> p_cantidad then raise exception 'INV_CANTIDAD_ENTERA_REQUERIDA'; end if;
  select max(m.fecha_efectiva) into v_ultimo from public.movimientos_inventario m where m.material_id = p_material_id;
  if v_ultimo is not null and p_fecha_efectiva < v_ultimo then raise exception 'INV_FECHA_RETROACTIVA: el último movimiento es %', v_ultimo; end if;
  if p_cotizacion_id is not null and not exists (select 1 from public.cotizaciones q where q.id = p_cotizacion_id and q.organizacion_id = v_org) then
    raise exception 'INV_COTIZACION_INVALIDA';
  end if;
  v_entrada := p_tipo in ('entrada_inicial','reposicion') or (p_tipo = 'ajuste' and p_costo_unitario_gs is not null);
  v_salida := p_tipo = 'consumo' or (p_tipo = 'ajuste' and p_costo_unitario_gs is null);
  if p_tipo <> 'consumo' and not v_admin then raise exception 'INV_NO_AUTORIZADO'; end if;
  if p_tipo = 'ajuste' and coalesce(btrim(p_observaciones), '') = '' then raise exception 'INV_MOTIVO_REQUERIDO'; end if;
  if p_tipo = 'consumo' and (p_modo_financiero <> 'solo_inventario' or p_egreso_id is not null or p_monto_egreso_gs is not null or p_medio_egreso is not null) then
    raise exception 'INV_EGRESO_NO_ESPERADO';
  end if;
  if p_tipo in ('entrada_inicial','reposicion') and p_costo_unitario_gs is null then raise exception 'INV_COSTO_REQUERIDO'; end if;
  if p_costo_unitario_gs is not null and p_costo_unitario_gs < 0 then raise exception 'INV_COSTO_INVALIDO'; end if;
  if v_salida and v_material.cantidad_disponible < p_cantidad then raise exception 'INV_STOCK_INSUFICIENTE'; end if;

  if v_entrada then
    v_total_entrada := p_cantidad * p_costo_unitario_gs;
    if p_modo_financiero not in ('solo_inventario','nuevo_egreso','egreso_existente') then raise exception 'INV_MODO_FINANCIERO_INVALIDO'; end if;
    if p_modo_financiero <> 'solo_inventario' then
      if not v_admin then raise exception 'INV_NO_AUTORIZADO'; end if;
      if p_monto_egreso_gs is null or p_monto_egreso_gs <= 0 or v_total_entrada <> p_monto_egreso_gs then
        raise exception 'INV_MONTO_EGRESO_INVALIDO: debe coincidir con el costo total';
      end if;
      if p_modo_financiero = 'nuevo_egreso' then
        insert into public.egresos (organizacion_id, tipo, descripcion, monto_gs, fecha, proveedor, medio)
        values (v_org, 'material', 'Compra de inventario: ' || v_material.nombre, p_monto_egreso_gs, p_fecha_efectiva, nullif(btrim(p_proveedor), ''), nullif(btrim(p_medio_egreso), ''))
        returning id into v_egreso;
      else
        select e.id into v_egreso from public.egresos e where e.id = p_egreso_id and e.organizacion_id = v_org and e.tipo = 'material' for update;
        if v_egreso is null then raise exception 'INV_EGRESO_INVALIDO'; end if;
        select coalesce(sum(a.monto_asignado_gs), 0) into v_asignado from public.asignaciones_egreso_inventario a where a.egreso_id = v_egreso;
        if v_asignado + p_monto_egreso_gs > (select e.monto_gs from public.egresos e where e.id = v_egreso) then raise exception 'INV_EGRESO_ASIGNADO_EXCEDE'; end if;
      end if;
    elsif p_egreso_id is not null or p_monto_egreso_gs is not null then
      raise exception 'INV_EGRESO_NO_ESPERADO';
    end if;
    update public.inventario_materiales set
      cantidad_disponible = cantidad_disponible + p_cantidad,
      cantidad_con_costo = cantidad_con_costo + p_cantidad,
      valor_conocido_gs = valor_conocido_gs + v_total_entrada,
      costo_promedio_gs = case when cantidad_sin_costo = 0 then (valor_conocido_gs + v_total_entrada) / (cantidad_con_costo + p_cantidad) else null end,
      actualizado_en = now()
    where id = v_material.id;
    v_q_con_costo := p_cantidad; v_costo_total := v_total_entrada;
  else
    v_q_con_costo := least(p_cantidad, v_material.cantidad_con_costo);
    if v_q_con_costo > 0 then v_valor_afectado := v_q_con_costo * (v_material.valor_conocido_gs / v_material.cantidad_con_costo); end if;
    v_costo_desconocido := v_q_con_costo < p_cantidad;
    if not v_costo_desconocido then v_costo_total := v_valor_afectado; end if;
    update public.inventario_materiales set
      cantidad_disponible = cantidad_disponible - p_cantidad,
      cantidad_con_costo = cantidad_con_costo - v_q_con_costo,
      cantidad_sin_costo = cantidad_sin_costo - (p_cantidad - v_q_con_costo),
      valor_conocido_gs = case when (cantidad_con_costo - v_q_con_costo) = 0 then 0 else valor_conocido_gs - v_valor_afectado end,
      valoracion_incompleta = (cantidad_sin_costo - (p_cantidad - v_q_con_costo)) > 0,
      costo_promedio_gs = case when (cantidad_sin_costo - (p_cantidad - v_q_con_costo)) = 0 and (cantidad_con_costo - v_q_con_costo) > 0
        then (case when (cantidad_con_costo - v_q_con_costo) = 0 then 0 else valor_conocido_gs - v_valor_afectado end) / (cantidad_con_costo - v_q_con_costo) else null end,
      actualizado_en = now()
    where id = v_material.id;
  end if;
  insert into public.movimientos_inventario (
    organizacion_id, material_id, tipo, cantidad, cantidad_con_costo, costo_unitario_gs, costo_total_gs, costo_desconocido,
    existencias_anteriores, existencias_posteriores, valor_anterior_gs, valor_posterior_gs, fecha_efectiva, creado_por,
    cotizacion_id, proveedor, observaciones, clave_idempotencia, payload_idempotencia
  )
  select v_org, v_material.id, p_tipo, p_cantidad, v_q_con_costo,
    case when v_costo_desconocido then null when v_entrada then p_costo_unitario_gs when v_q_con_costo > 0 then v_valor_afectado / v_q_con_costo else null end,
    v_costo_total, v_costo_desconocido, v_material.cantidad_disponible, m.cantidad_disponible,
    v_material.valor_conocido_gs, m.valor_conocido_gs, p_fecha_efectiva, auth.uid(), p_cotizacion_id,
    nullif(btrim(p_proveedor), ''), nullif(btrim(p_observaciones), ''), p_clave_idempotencia, v_payload
  from public.inventario_materiales m where m.id = v_material.id
  returning id into v_mov_id;
  if v_egreso is not null then
    insert into public.asignaciones_egreso_inventario (organizacion_id, egreso_id, movimiento_id, monto_asignado_gs, creado_por)
    values (v_org, v_egreso, v_mov_id, p_monto_egreso_gs, auth.uid());
  end if;
  return jsonb_build_object('movimiento_id', v_mov_id, 'idempotente', false,
    'existencias', (select cantidad_disponible from public.inventario_materiales where id = v_material.id),
    'costo_desconocido', v_costo_desconocido);
end $$;

create or replace function public.regularizar_costo_inventario(
  p_material_id uuid, p_costo_unitario_gs numeric, p_fecha_efectiva date, p_observaciones text, p_clave_idempotencia uuid default null
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid := public.mi_org(); v_material public.inventario_materiales%rowtype; v_ultimo date; v_id uuid; v_total numeric(20,6);
  v_payload jsonb; v_existente public.movimientos_inventario%rowtype;
begin
  if not public.inventario_es_admin() then raise exception 'INV_NO_AUTORIZADO'; end if;
  if p_costo_unitario_gs is null or p_costo_unitario_gs < 0 then raise exception 'INV_COSTO_INVALIDO'; end if;
  select * into v_material from public.inventario_materiales m where m.id = p_material_id and m.organizacion_id = v_org for update;
  if not found then raise exception 'INV_MATERIAL_NO_ENCONTRADO'; end if;
  if v_material.cantidad_sin_costo <= 0 then raise exception 'INV_SIN_SALDO_DESCONOCIDO'; end if;
  select max(m.fecha_efectiva) into v_ultimo from public.movimientos_inventario m where m.material_id = p_material_id;
  if p_fecha_efectiva < v_ultimo then raise exception 'INV_FECHA_RETROACTIVA: el último movimiento es %', v_ultimo; end if;
  v_payload := jsonb_build_object('material',p_material_id,'costo',p_costo_unitario_gs,'fecha',p_fecha_efectiva,'observaciones',p_observaciones);
  if p_clave_idempotencia is not null then
    select * into v_existente from public.movimientos_inventario m where m.organizacion_id = v_org and m.clave_idempotencia = p_clave_idempotencia;
    if found then
      if v_existente.payload_idempotencia <> v_payload then raise exception 'INV_IDEMPOTENCIA_INCOMPATIBLE'; end if;
      return v_existente.id;
    end if;
  end if;
  v_total := v_material.cantidad_sin_costo * p_costo_unitario_gs;
  update public.inventario_materiales set cantidad_con_costo = cantidad_disponible, cantidad_sin_costo = 0,
    valor_conocido_gs = valor_conocido_gs + v_total, costo_promedio_gs = (valor_conocido_gs + v_total) / cantidad_disponible,
    valoracion_incompleta = false, actualizado_en = now() where id = v_material.id;
  insert into public.movimientos_inventario (organizacion_id, material_id, tipo, cantidad, cantidad_con_costo, costo_unitario_gs, costo_total_gs,
    costo_desconocido, existencias_anteriores, existencias_posteriores, valor_anterior_gs, valor_posterior_gs, fecha_efectiva, creado_por,
    observaciones, clave_idempotencia, payload_idempotencia)
  select v_org, v_material.id, 'regularizacion_costo', 0, v_material.cantidad_sin_costo, p_costo_unitario_gs, v_total, false,
    v_material.cantidad_disponible, m.cantidad_disponible, v_material.valor_conocido_gs, m.valor_conocido_gs, p_fecha_efectiva, auth.uid(),
    nullif(btrim(p_observaciones), ''), p_clave_idempotencia, v_payload
  from public.inventario_materiales m where m.id = v_material.id returning id into v_id;
  return v_id;
end $$;

create or replace function public.archivar_material_inventario(p_material_id uuid, p_archivar boolean default true)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.inventario_es_admin() then raise exception 'INV_NO_AUTORIZADO'; end if;
  update public.inventario_materiales m set activo = not p_archivar, actualizado_en = now()
   where m.id = p_material_id and m.organizacion_id = public.mi_org();
  if not found then raise exception 'INV_MATERIAL_NO_ENCONTRADO'; end if;
end $$;

create or replace function public.migrar_saldo_catalogo_a_inventario(
  p_catalogo_item_id uuid, p_unidad text, p_permite_decimales boolean, p_clave_idempotencia uuid default null
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_catalogo public.catalogo_items%rowtype; v_material uuid; v_org uuid := public.mi_org(); v_id uuid;
begin
  if not public.inventario_es_admin() then raise exception 'INV_NO_AUTORIZADO'; end if;
  select * into v_catalogo from public.catalogo_items c where c.id = p_catalogo_item_id and c.organizacion_id = v_org for update;
  if not found or v_catalogo.tipo <> 'repuesto' then raise exception 'INV_CATALOGO_NO_MIGRABLE'; end if;
  select m.id into v_material from public.inventario_materiales m where m.catalogo_item_id = p_catalogo_item_id;
  if v_material is not null then
    if exists (select 1 from public.inventario_materiales m where m.id = v_material and (m.unidad_medida <> p_unidad or m.permite_decimales <> p_permite_decimales)) then
      raise exception 'INV_MIGRACION_INCOMPATIBLE';
    end if;
    return v_material;
  end if;
  v_material := public.crear_material_inventario(v_catalogo.nombre, null, p_unidad, p_permite_decimales, p_catalogo_item_id, 0, null,
    (timezone('America/Asuncion', now()))::date, null, 'Saldo inicial migrado desde stock legado', p_clave_idempotencia);
  if v_catalogo.cantidad_stock > 0 then
    update public.inventario_materiales set cantidad_disponible = v_catalogo.cantidad_stock, cantidad_sin_costo = v_catalogo.cantidad_stock,
      valoracion_incompleta = true, costo_promedio_gs = null where id = v_material;
    insert into public.movimientos_inventario (organizacion_id, material_id, tipo, cantidad, cantidad_con_costo, costo_desconocido,
      existencias_anteriores, existencias_posteriores, valor_anterior_gs, valor_posterior_gs, fecha_efectiva, creado_por, observaciones,
      clave_idempotencia, payload_idempotencia)
    values (v_org, v_material, 'entrada_inicial', v_catalogo.cantidad_stock, 0, true, 0, v_catalogo.cantidad_stock, 0, 0,
      (timezone('America/Asuncion', now()))::date, auth.uid(), 'Saldo inicial migrado sin costo histórico', p_clave_idempotencia,
      jsonb_build_object('catalogo', p_catalogo_item_id, 'cantidad', v_catalogo.cantidad_stock));
  end if;
  return v_material;
end $$;

-- Vistas seguras: operadores reciben solo información operativa, nunca costos ni egresos.
-- La reversión deja el original intacto. Un movimiento vinculado a egreso requiere corrección financiera separada.
create or replace function public.revertir_movimiento_inventario(
  p_movimiento_id uuid, p_fecha_efectiva date, p_observaciones text, p_clave_idempotencia uuid default null
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid := public.mi_org(); v_original public.movimientos_inventario%rowtype; v_material public.inventario_materiales%rowtype;
  v_ultimo date; v_existente public.movimientos_inventario%rowtype; v_payload jsonb; v_id uuid;
  v_entrada boolean; v_q_con_costo numeric(18,3) := 0; v_q_sin_costo numeric(18,3) := 0; v_valor numeric(20,6) := 0;
begin
  if not public.inventario_es_admin() then raise exception 'INV_NO_AUTORIZADO'; end if;
  if p_fecha_efectiva is null then raise exception 'INV_FECHA_REQUERIDA'; end if;
  if coalesce(btrim(p_observaciones), '') = '' then raise exception 'INV_MOTIVO_REQUERIDO'; end if;
  select * into v_original from public.movimientos_inventario mv where mv.id = p_movimiento_id and mv.organizacion_id = v_org for update;
  if not found then raise exception 'INV_MOVIMIENTO_NO_ENCONTRADO'; end if;
  if v_original.tipo in ('regularizacion_costo','reversion') then raise exception 'INV_MOVIMIENTO_NO_REVERSIBLE'; end if;
  if exists (select 1 from public.asignaciones_egreso_inventario a where a.movimiento_id = v_original.id) then
    raise exception 'INV_REVERSION_EGRESO_VINCULADO: registre una corrección financiera explícita';
  end if;
  v_payload := jsonb_build_object('original',p_movimiento_id,'fecha',p_fecha_efectiva,'observaciones',p_observaciones);
  if p_clave_idempotencia is not null then
    select * into v_existente from public.movimientos_inventario mv where mv.organizacion_id = v_org and mv.clave_idempotencia = p_clave_idempotencia;
    if found then
      if v_existente.payload_idempotencia <> v_payload then raise exception 'INV_IDEMPOTENCIA_INCOMPATIBLE'; end if;
      return v_existente.id;
    end if;
  end if;
  select * into v_material from public.inventario_materiales m where m.id = v_original.material_id and m.organizacion_id = v_org for update;
  select max(mv.fecha_efectiva) into v_ultimo from public.movimientos_inventario mv where mv.material_id = v_original.material_id;
  if p_fecha_efectiva < v_ultimo then raise exception 'INV_FECHA_RETROACTIVA: el último movimiento es %', v_ultimo; end if;
  v_entrada := v_original.tipo = 'consumo' or (v_original.tipo = 'ajuste' and v_original.costo_unitario_gs is null);
  if not v_entrada and v_material.cantidad_disponible < v_original.cantidad then raise exception 'INV_STOCK_INSUFICIENTE'; end if;
  if v_entrada then
    v_q_con_costo := v_original.cantidad_con_costo;
    v_q_sin_costo := v_original.cantidad - v_q_con_costo;
    v_valor := greatest(v_original.valor_anterior_gs - v_original.valor_posterior_gs, 0);
    update public.inventario_materiales set
      cantidad_disponible = cantidad_disponible + v_original.cantidad,
      cantidad_con_costo = cantidad_con_costo + v_q_con_costo,
      cantidad_sin_costo = cantidad_sin_costo + v_q_sin_costo,
      valor_conocido_gs = valor_conocido_gs + v_valor,
      valoracion_incompleta = (cantidad_sin_costo + v_q_sin_costo) > 0,
      costo_promedio_gs = case when (cantidad_sin_costo + v_q_sin_costo) = 0 then (valor_conocido_gs + v_valor) / (cantidad_con_costo + v_q_con_costo) else null end,
      actualizado_en = now() where id = v_material.id;
  else
    v_q_con_costo := least(v_original.cantidad, v_material.cantidad_con_costo);
    v_q_sin_costo := v_original.cantidad - v_q_con_costo;
    if v_q_con_costo > 0 then v_valor := v_q_con_costo * (v_material.valor_conocido_gs / v_material.cantidad_con_costo); end if;
    update public.inventario_materiales set
      cantidad_disponible = cantidad_disponible - v_original.cantidad,
      cantidad_con_costo = cantidad_con_costo - v_q_con_costo,
      cantidad_sin_costo = cantidad_sin_costo - v_q_sin_costo,
      valor_conocido_gs = case when (cantidad_con_costo - v_q_con_costo) = 0 then 0 else valor_conocido_gs - v_valor end,
      valoracion_incompleta = (cantidad_sin_costo - v_q_sin_costo) > 0,
      costo_promedio_gs = case when (cantidad_sin_costo - v_q_sin_costo) = 0 and (cantidad_con_costo - v_q_con_costo) > 0
        then (case when (cantidad_con_costo - v_q_con_costo) = 0 then 0 else valor_conocido_gs - v_valor end) / (cantidad_con_costo - v_q_con_costo) else null end,
      actualizado_en = now() where id = v_material.id;
  end if;
  insert into public.movimientos_inventario (
    organizacion_id, material_id, tipo, cantidad, cantidad_con_costo, costo_unitario_gs, costo_total_gs, costo_desconocido,
    existencias_anteriores, existencias_posteriores, valor_anterior_gs, valor_posterior_gs, fecha_efectiva, creado_por,
    observaciones, movimiento_original_id, clave_idempotencia, payload_idempotencia
  ) select v_org, v_material.id, 'reversion', v_original.cantidad, v_q_con_costo,
    case when v_q_sin_costo > 0 then null when v_q_con_costo > 0 then v_valor / v_q_con_costo else null end,
    case when v_q_sin_costo > 0 then null else v_valor end, v_q_sin_costo > 0,
    v_material.cantidad_disponible, m.cantidad_disponible, v_material.valor_conocido_gs, m.valor_conocido_gs, p_fecha_efectiva,
    auth.uid(), nullif(btrim(p_observaciones), ''), v_original.id, p_clave_idempotencia, v_payload
  from public.inventario_materiales m where m.id = v_material.id returning id into v_id;
  return v_id;
end $$;

create or replace view public.v_inventario_materiales with (security_invoker = false) as
select m.id, m.catalogo_item_id, m.nombre, m.categoria, m.unidad_medida, m.permite_decimales, m.cantidad_disponible, m.activo,
  case when public.inventario_es_admin() then m.costo_promedio_gs else null end as costo_promedio_gs,
  case when public.inventario_es_admin() then m.valor_conocido_gs else null end as valor_conocido_gs,
  case when public.inventario_es_admin() then m.valoracion_incompleta else false end as valoracion_incompleta,
  m.creado_en, m.actualizado_en
from public.inventario_materiales m where m.organizacion_id = public.mi_org();

create or replace view public.v_movimientos_inventario with (security_invoker = false) as
select mv.id, mv.material_id, mv.tipo, mv.cantidad, mv.fecha_efectiva, mv.creado_en, mv.cotizacion_id, mv.observaciones, mv.movimiento_original_id,
  case when public.inventario_es_admin() then mv.costo_unitario_gs else null end as costo_unitario_gs,
  case when public.inventario_es_admin() then mv.costo_total_gs else null end as costo_total_gs,
  case when public.inventario_es_admin() then mv.costo_desconocido else false end as costo_desconocido,
  case when public.inventario_es_admin() then mv.existencias_anteriores else null end as existencias_anteriores,
  case when public.inventario_es_admin() then mv.existencias_posteriores else null end as existencias_posteriores,
  case when public.inventario_es_admin() then exists (select 1 from public.asignaciones_egreso_inventario a where a.movimiento_id = mv.id) else false end as tiene_egreso_vinculado
from public.movimientos_inventario mv where mv.organizacion_id = public.mi_org();

alter table public.inventario_materiales enable row level security;
alter table public.movimientos_inventario enable row level security;
alter table public.asignaciones_egreso_inventario enable row level security;
revoke all on public.inventario_materiales, public.movimientos_inventario, public.asignaciones_egreso_inventario from authenticated;
grant select on public.v_inventario_materiales, public.v_movimientos_inventario to authenticated;
revoke all on function public.crear_material_inventario(text,text,text,boolean,uuid,numeric,numeric,date,text,text,uuid), public.registrar_movimiento_inventario(uuid,text,numeric,numeric,date,uuid,text,text,text,uuid,bigint,text,uuid), public.regularizar_costo_inventario(uuid,numeric,date,text,uuid), public.archivar_material_inventario(uuid,boolean), public.migrar_saldo_catalogo_a_inventario(uuid,text,boolean,uuid), public.revertir_movimiento_inventario(uuid,date,text,uuid) from public, anon;
grant execute on function public.crear_material_inventario(text,text,text,boolean,uuid,numeric,numeric,date,text,text,uuid) to authenticated;
grant execute on function public.registrar_movimiento_inventario(uuid,text,numeric,numeric,date,uuid,text,text,text,uuid,bigint,text,uuid) to authenticated;
grant execute on function public.regularizar_costo_inventario(uuid,numeric,date,text,uuid) to authenticated;
grant execute on function public.archivar_material_inventario(uuid,boolean) to authenticated;
grant execute on function public.migrar_saldo_catalogo_a_inventario(uuid,text,boolean,uuid) to authenticated;
grant execute on function public.revertir_movimiento_inventario(uuid,date,text,uuid) to authenticated;
revoke all on function public.proteger_stock_legado_migrado(), public.proteger_egreso_asignado(), public.inventario_es_admin(), public.descontar_stock(uuid,integer,uuid) from public, anon, authenticated;
grant execute on function public.inventario_es_admin() to authenticated;
grant execute on function public.descontar_stock(uuid,integer,uuid) to authenticated;

comment on table public.inventario_materiales is 'Inventario físico; cantidad_stock de catalogo_items es legado.';
comment on table public.movimientos_inventario is 'Libro trazable. Las fechas anteriores al último movimiento se rechazan.';
comment on table public.asignaciones_egreso_inventario is 'Asignación explícita de compras inventariadas a egresos de material.';
