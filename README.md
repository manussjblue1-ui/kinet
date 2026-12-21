# KINET EAS

Sistema de gestión para KINET EAS (instalación, mantenimiento y reparación de generadores, Paraguay).
Fase 1: catálogo, clientes y cotizaciones (crear, editar, cambiar estado, PDF).

## Stack

- **Next.js** (App Router) + TypeScript + Tailwind CSS v4.
- **Supabase**: Postgres + Auth + Storage. El navegador habla directo con Supabase usando RLS;
  las funciones de Vercel (route handlers) se usan solo donde hacen falta — hoy, generar el PDF.
- **PWA**: manifest + service worker que cachea el app shell y el catálogo.
- **PDF**: `@react-pdf/renderer` en `src/app/api/cotizaciones/[id]/pdf/route.ts`.
- **Validación**: zod. **Tests**: vitest (funciones de cálculo en `src/lib/calculo`).

## Requisitos

- Node.js 20+
- Una cuenta y un proyecto de [Supabase](https://supabase.com) (región São Paulo recomendada)

## 1. Instalación local

```bash
npm install
cp .env.example .env.local
```

Completá `.env.local` con los datos de tu proyecto de Supabase (Project Settings → API):

```
NEXT_PUBLIC_SUPABASE_URL=https://<tu-proyecto>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<la clave "anon public">
```

## 2. Base de datos

Las migraciones están en `supabase/migrations/`. Para aplicarlas:

**Con el SQL Editor del dashboard de Supabase** (más simple para Fase 1):
1. Abrí el SQL Editor del proyecto.
2. Pegá y ejecutá el contenido completo de `supabase/migrations/0001_esquema_inicial.sql`.
3. Opcional: ejecutá `supabase/seed.sql` para cargar datos de ejemplo (organización, categorías de
   egreso y un ítem de catálogo). **Se ejecuta una sola vez.**

**Con la CLI de Supabase** (si preferís versionar contra un proyecto remoto):
```bash
npx supabase link --project-ref <tu-project-ref>
npx supabase db push
```

### Primer usuario administrador

El registro público está desactivado a propósito (`Authentication → Sign In / Providers → Allow
new users to sign up` debe quedar **desactivado**). Para crear el primer admin:

1. Dashboard → Authentication → Users → **Add user** (correo y contraseña de la empresa).
2. Copiá el UUID del usuario creado y ejecutá en el SQL Editor:
   ```sql
   insert into public.perfiles (id, organizacion_id, rol, nombre)
   values ('<uuid-del-usuario>', (select id from public.organizaciones limit 1), 'admin', 'Nombre Apellido');
   ```
3. Usuarios siguientes: se crean igual desde el dashboard, o vía API de administración enviando
   `app_metadata: { "organizacion_id": "<uuid>", "rol": "operador" }` — el trigger
   `on_auth_user_created` les crea el perfil automáticamente.

### Tipos de TypeScript

`src/lib/supabase/types.ts` está escrito a mano para poder tipar las pantallas antes de tener un
proyecto real conectado. En cuanto tengas el proyecto de Supabase con la migración aplicada,
regeneralo con:

```bash
npx supabase gen types typescript --project-id <tu-project-ref> > src/lib/supabase/types.ts
```

## 3. Correr en desarrollo

```bash
npm run dev
```

Abrí [http://localhost:3000](http://localhost:3000). Te redirige a `/login` si no hay sesión.

## 4. Tests

```bash
npm run test
```

Cubren las funciones de cálculo de cotizaciones (subtotal, IVA, descuento, redondeo) y la
conversión de montos a letras en español — deben coincidir siempre con lo que calcula la base de
datos (`public.recalcular_cotizacion`), que es la fuente de verdad real.

## 5. Despliegue en Vercel

1. Importá el repositorio en [vercel.com/new](https://vercel.com/new).
2. Configurá las variables de entorno del proyecto (mismas que `.env.local`):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. Deploy. No hace falta configuración adicional: el route handler del PDF corre como función de
   Vercel automáticamente.

## Estructura relevante

```
src/
  app/
    login/                      Login (Supabase Auth, sin registro público)
    (app)/                      Rutas autenticadas (nav inferior / sidebar)
      catalogo/                 Catálogo: lista, alta y edición (solo admin)
      clientes/                 Clientes, ubicaciones (con mapa Leaflet), equipos y servicios
      cotizaciones/             Cotizaciones: lista, alta, edición, cambio de estado
      egresos/                  Gastos generales del taller (material/operativo)
    api/cotizaciones/[id]/pdf/  Route handler: genera el PDF y lo sube a Storage
  components/
    mapa/                       Selector de ubicación con Leaflet + OpenStreetMap
    finanzas/                   Formularios de cobro y gasto (inserción "a ciegas" para operador)
  lib/
    calculo/                    Funciones puras: totales, redondeo, monto en letras (con tests)
    validaciones/                Esquemas zod por entidad
    supabase/                   Clientes de Supabase (browser, server, middleware) y tipos
    pdf/                        Documento del PDF (@react-pdf/renderer)
supabase/
  migrations/0001_esquema_inicial.sql   Esquema completo + RLS (fases 1 y 2)
  seed.sql                              Datos de ejemplo (ejecutar una sola vez)
public/
  manifest.webmanifest, sw.js, icons/   PWA
```

## Fase 2 — completa

- Mapa de ubicaciones (Leaflet + OpenStreetMap) al crear una ubicación.
- Equipos por ubicación (alta, edición, baja) con kVA, N° de serie y próximo mantenimiento.
- Historial de servicios por cliente (instalación, mantenimiento, reparación, diagnóstico).
- Fotos por servicio (hasta 6, comprimidas en el navegador antes de subir al bucket `servicios`).
- Cobros y egresos: el operador carga "a ciegas" (sin poder leer, según la RLS existente), el
  admin ve el historial y los totales; `/egresos` para gastos generales del taller.
- Dashboard `/finanzas` (admin-only): tarjetas Hoy/Semana/Mes + gráfico Cobrado vs. Costos
  (Recharts, paleta validada contra ceguera al color).
- `/mantenimientos`: próximos mantenimientos agrupados por urgencia (vencido / 30 días / 90 días /
  más adelante), con actualización rápida de la fecha desde la misma lista.
- `/configuracion` (admin-only): logo, datos de la empresa, firmante del PDF, y parámetros de
  cotización (prefijo, IVA, redondeo, validez, condición de pago, entrega, texto intro).

## Qué queda para fases siguientes

- Multi-sucursal real (ofrecer la app a otros talleres) — el esquema ya soporta varias
  organizaciones vía `organizacion_id`, pero no hay flujo de alta de nuevas organizaciones.
- Notificaciones push/WhatsApp automáticas para los recordatorios de mantenimiento (hoy es un
  panel que hay que revisar, no una alerta proactiva).
