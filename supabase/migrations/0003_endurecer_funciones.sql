-- =====================================================================
-- KINET EAS · Fija search_path en funciones trigger (hardening)
-- El advisor de seguridad de Supabase marca "Function Search Path Mutable"
-- en funciones sin `set search_path`. mi_org()/es_admin() ya lo tenían;
-- estas tres quedaron sin fijar.
-- =====================================================================

create or replace function public.set_actualizado_en()
returns trigger language plpgsql set search_path = public as $$
begin
  new.actualizado_en := now();
  return new;
end $$;

create or replace function public.proteger_cotizacion()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.numero is distinct from old.numero
     or new.codigo is distinct from old.codigo
     or new.organizacion_id is distinct from old.organizacion_id then
    raise exception 'El número, el código y la organización de una cotización no se pueden modificar';
  end if;
  return new;
end $$;

create or replace function public.reiniciar_recordatorios_equipo()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.proximo_mantenimiento is distinct from old.proximo_mantenimiento then
    new.recordatorio_30_enviado := false;
    new.recordatorio_vencido_enviado := false;
  end if;
  return new;
end $$;
