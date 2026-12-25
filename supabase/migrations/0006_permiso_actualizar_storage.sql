-- =====================================================================
-- KINET EAS · Falta el permiso de UPDATE en storage.objects
-- Al regenerar un PDF (o resubir una foto con el mismo nombre), el
-- upload usa upsert:true, que internamente hace un UPDATE si el
-- archivo ya existe. Solo había políticas de INSERT/SELECT/DELETE para
-- los buckets "servicios"/"cotizaciones", así que la segunda vez que se
-- generaba un PDF para la misma cotización, RLS lo bloqueaba.
-- =====================================================================

create policy storage_org_actualiza on storage.objects for update to authenticated
  using (bucket_id in ('servicios', 'cotizaciones')
         and (storage.foldername(name))[1] = (select public.mi_org())::text)
  with check (bucket_id in ('servicios', 'cotizaciones')
              and (storage.foldername(name))[1] = (select public.mi_org())::text);
