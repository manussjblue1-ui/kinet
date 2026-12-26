-- =====================================================================
-- KINET EAS · Contenido editable de la landing pública
-- Una fila por organización. Lectura pública (la landing no tiene sesión),
-- escritura solo admin. El bucket "landing" es el primero público del
-- proyecto: el resto son privados con URL firmada, pero acá no hay sesión
-- para firmar nada.
-- =====================================================================

create table public.landing_contenido (
  id                           uuid primary key default gen_random_uuid(),
  organizacion_id              uuid not null unique references public.organizaciones(id) on delete cascade,
  hero_etiqueta                text not null default 'Generadores · Transferencias · Mantenimiento',
  hero_titulo_linea1           text not null default 'Tu energía',
  hero_titulo_linea2           text not null default 'siempre operativa',
  hero_descripcion             text not null default 'Soluciones técnicas en generadores, transferencias automáticas y sistemas eléctricos, con soporte especializado y atención personalizada.',
  hero_imagen_path             text,
  servicios                    jsonb not null default '[]'::jsonb,
  beneficios                   jsonb not null default '[]'::jsonb,
  atributos_confianza          jsonb not null default '[]'::jsonb,
  como_trabajamos_imagen_path  text,
  pasos_trabajo                jsonb not null default '[]'::jsonb,
  proyectos_descripcion        text not null default 'Estamos reuniendo el registro fotográfico de nuestros trabajos realizados para mostrártelo acá. Mientras tanto, contactanos directamente y te compartimos referencias de instalaciones similares a la tuya.',
  proyectos_imagenes           jsonb not null default '[]'::jsonb,
  actualizado_en               timestamptz not null default now()
);

alter table public.landing_contenido enable row level security;

-- Este esquema no tiene "alter default privileges" para anon (nunca hizo falta: todo lo
-- demás requiere sesión). landing_contenido es la primera tabla que sí necesita que un
-- visitante sin sesión pueda leerla.
grant usage on schema public to anon;
grant select on public.landing_contenido to anon;

create policy landing_contenido_lectura_publica on public.landing_contenido
  for select
  using (true);

create policy landing_contenido_admin_inserta on public.landing_contenido
  for insert to authenticated
  with check (organizacion_id = public.mi_org() and public.es_admin());

create policy landing_contenido_admin_actualiza on public.landing_contenido
  for update to authenticated
  using (organizacion_id = public.mi_org() and public.es_admin())
  with check (organizacion_id = public.mi_org() and public.es_admin());

-- Semilla: contenido ya publicado hoy, para que no cambie nada visualmente al desplegar.
insert into public.landing_contenido (
  organizacion_id, servicios, beneficios, atributos_confianza, pasos_trabajo
)
select
  o.id,
  '[
    {"id":"mantenimiento","titulo":"Mantenimiento de generadores","descripcion":"Revisiones preventivas y correctivas para que tu equipo esté siempre listo cuando lo necesites."},
    {"id":"instalacion","titulo":"Instalación y puesta en marcha","descripcion":"Montaje completo de grupos electrógenos, desde la obra civil hasta la primera arrancada."},
    {"id":"ats","titulo":"Tableros de transferencia (ATS)","descripcion":"Conmutación automática entre la red y el generador, sin cortes perceptibles en tu operación."},
    {"id":"electrico","titulo":"Servicios eléctricos generales","descripcion":"Tableros, cableado y puesta a tierra, con el mismo estándar técnico en cada trabajo."}
  ]'::jsonb,
  '[
    {"titulo":"Continuidad operativa"},
    {"titulo":"Equipos confiables y seguros"},
    {"titulo":"Atención técnica especializada"},
    {"titulo":"Soporte local"}
  ]'::jsonb,
  '[
    {"titulo":"Experiencia en el sector"},
    {"titulo":"Asesoramiento personalizado"},
    {"titulo":"Marcas y equipos de calidad"},
    {"titulo":"Soporte y acompañamiento"}
  ]'::jsonb,
  '[
    {"titulo":"Nos contactás","descripcion":"Nos contás qué necesitás por WhatsApp o por el formulario de presupuesto."},
    {"titulo":"Te asesoramos","descripcion":"Evaluamos tu caso y te proponemos la solución técnica más adecuada."},
    {"titulo":"Ejecutamos","descripcion":"Realizamos el trabajo con seguimiento técnico de principio a fin."}
  ]'::jsonb
from public.organizaciones o
on conflict (organizacion_id) do nothing;

-- Storage: bucket público para las imágenes de la landing.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('landing', 'landing', true, 512000, array['image/webp', 'image/jpeg'])
on conflict (id) do nothing;

create policy landing_bucket_lectura_publica on storage.objects for select
  using (bucket_id = 'landing');

create policy landing_bucket_admin_sube on storage.objects for insert to authenticated
  with check (
    bucket_id = 'landing' and public.es_admin()
    and (storage.foldername(name))[1] = (select public.mi_org())::text
  );

create policy landing_bucket_admin_actualiza on storage.objects for update to authenticated
  using (
    bucket_id = 'landing' and public.es_admin()
    and (storage.foldername(name))[1] = (select public.mi_org())::text
  )
  with check (
    bucket_id = 'landing' and public.es_admin()
    and (storage.foldername(name))[1] = (select public.mi_org())::text
  );

create policy landing_bucket_admin_borra on storage.objects for delete to authenticated
  using (
    bucket_id = 'landing' and public.es_admin()
    and (storage.foldername(name))[1] = (select public.mi_org())::text
  );

comment on table public.landing_contenido is 'Contenido editable de la landing pública (una fila por organización). Lectura pública, escritura solo admin.';
