-- =====================================================================
-- KINET EAS · Datos iniciales (ejecutar UNA sola vez, después de 01_esquema.sql)
-- Se ejecuta en el SQL Editor de Supabase (corre como administrador, sin RLS).
-- =====================================================================

do $$
declare
  v_org uuid;
begin
  insert into public.organizaciones (nombre, eslogan)
  values ('KINET EAS', 'Energía y respaldo continuo')
  returning id into v_org;

  -- Completar RUC, teléfono, correo, logo y firmante desde la pantalla de configuración
  insert into public.configuracion (organizacion_id) values (v_org);

  insert into public.categorias_egreso (organizacion_id, tipo, nombre) values
    (v_org, 'material',  'Cableado'),
    (v_org, 'material',  'Tableros y protecciones'),
    (v_org, 'material',  'Filtros, aceite y repuestos'),
    (v_org, 'material',  'Otros materiales'),
    (v_org, 'operativo', 'Combustible'),
    (v_org, 'operativo', 'Traslado'),
    (v_org, 'operativo', 'Mano de obra'),
    (v_org, 'operativo', 'Viáticos'),
    (v_org, 'operativo', 'Otros gastos');

  -- Ejemplo tomado de la cotización KNT-16 (el precio incluye IVA). Editar o borrar.
  insert into public.catalogo_items
    (organizacion_id, tipo, nombre, descripcion, kva, precio_gs, iva_tipo, observaciones_default, plazo_default)
  values
    (v_org, 'servicio',
     'Servicio de mantenimiento único de grupo generador de 33 kVA',
     'Servicio de mantenimiento único del grupo generador de 33 kVA',
     33, 3973200, '10',
     array['Filtros originales CAT',
           'Aceite 15W40 CAT',
           'Contempla el traslado, mano de obra, limpieza y rakete general del equipo',
           'No se contempla servicio de asistencia técnica.'],
     'A coordinar');

  raise notice 'Organización creada con id: %', v_org;
end $$;

-- ---------------------------------------------------------------------
-- PRIMER ADMINISTRADOR
-- 1) En Supabase: Authentication > Users > Add user (correo y contraseña de la empresa).
-- 2) Copiar el UUID de ese usuario y ejecutar esto reemplazando los valores:
--
-- insert into public.perfiles (id, organizacion_id, rol, nombre)
-- values ('UUID-DEL-USUARIO', (select id from public.organizaciones limit 1), 'admin', 'Nombre Apellido');
--
-- Usuarios siguientes (operador, otro admin): crearlos desde el servidor con la API de
-- administración, enviando en app_metadata: {"organizacion_id": "<uuid>", "rol": "operador"}.
-- El trigger on_auth_user_created creará su perfil. Mantener DESACTIVADO el registro público
-- (Authentication > Sign In / Providers > "Allow new users to sign up").
-- ---------------------------------------------------------------------
