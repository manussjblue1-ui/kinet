# KINET EAS

Sistema de gestión para KINET EAS (instalación, mantenimiento y reparación de generadores, Paraguay).
Catálogo + stock, clientes, cotizaciones (con calculadora de presupuesto y PDF), finanzas,
mantenimientos con notificaciones push, calendario y configuración de empresa.

> Para contexto de arquitectura, convenciones de desarrollo y el estado detallado de cada feature
> (pensado para agentes de IA, pero útil para cualquiera), ver [`AGENTS.md`](./AGENTS.md).

## Stack

- **Next.js** (App Router) + TypeScript + Tailwind CSS v4.
- **Supabase**: Postgres + Auth + Storage. El navegador habla directo con Supabase usando RLS;
  las funciones de Vercel (route handlers) se usan solo donde hacen falta — generar el PDF y el
  cron de recordatorios.
- **PWA**: manifest + service worker que cachea el app shell y el catálogo.
- **PDF**: `@react-pdf/renderer` en `src/app/api/cotizaciones/[id]/pdf/route.ts`.
- **Toasts y confirmaciones**: `sonner` (ver `src/lib/ui/confirmar.ts`).
- **Mapas**: `leaflet` + `react-leaflet`. **Gráficos**: `recharts`.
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
4. Pegá y ejecutá `supabase/migrations/0002_notificaciones.sql` (notificaciones push de
   mantenimiento — ver sección más abajo).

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

### Notificaciones push de mantenimiento

Avisan por push (notificación real del celular/navegador, sin WhatsApp ni costo) cuando un equipo
está a 30 días o menos de su próximo mantenimiento, y cuando ya está vencido. Un cron diario
(`src/app/api/cron/recordatorios/route.ts`, configurado en `vercel.json`) revisa `equipos` y manda
los avisos; cada equipo se notifica una sola vez por umbral (se reinicia solo si se reprograma la
fecha).

1. Generá el par de claves VAPID (una sola vez, gratis):
   ```bash
   npx web-push generate-vapid-keys
   ```
2. Completá en `.env.local`:
   ```
   NEXT_PUBLIC_VAPID_PUBLIC_KEY=<Public Key>
   VAPID_PRIVATE_KEY=<Private Key>
   VAPID_SUBJECT=mailto:tu-correo@ejemplo.com
   CRON_SECRET=<cualquier string al azar, ej. openssl rand -hex 32>
   SUPABASE_SERVICE_ROLE_KEY=<Secret key del dashboard — Project Settings → API → Secret keys>
   ```
   La `SUPABASE_SERVICE_ROLE_KEY` bypassa RLS a propósito: la usa **solo**
   `src/lib/supabase/admin.ts`, server-only, para que el cron pueda leer todas las
   organizaciones. Nunca debe tener prefijo `NEXT_PUBLIC_` ni llegar al navegador.
3. Entrá a la app logueado y tocá **"Activar avisos"** (arriba a la derecha) para suscribir ese
   navegador/celular.
4. Para probar el envío sin esperar al cron (que en Vercel corre una vez por día y solo en
   producción), llamalo a mano:
   ```bash
   curl -H "Authorization: Bearer <tu CRON_SECRET>" http://localhost:3000/api/cron/recordatorios
   ```

**Importante sobre probar en el celular real**: suscribirse a notificaciones push requiere un
"contexto seguro" del navegador (HTTPS, o `localhost` exactamente). Podés probar todo el flujo en
tu propia compu entrando por `localhost:3000`, pero para que **el celular** reciba la notificación
hace falta HTTPS real — es decir, recién vas a poder probarlo de punta a punta en el celular una
vez desplegado a Vercel (que da HTTPS gratis). Mientras tanto, Chrome de escritorio sí te deja
probar el permiso y la notificación completas en `localhost`.

## 3. Correr en desarrollo

```bash
npm run dev
```

Abrí [http://localhost:3000](http://localhost:3000) para ver la landing pública. El sistema interno está en
`/admin` (login) — a propósito no hay ningún enlace visible hacia ahí desde la landing; hay que conocer la URL.

## 4. Tests

```bash
npm run test
```

Cubren las funciones de cálculo de cotizaciones (subtotal, IVA, descuento, redondeo) y la
conversión de montos a letras en español — deben coincidir siempre con lo que calcula la base de
datos (`public.recalcular_cotizacion`), que es la fuente de verdad real.

## 5. Despliegue en Vercel

1. Importá el repositorio en [vercel.com/new](https://vercel.com/new).
2. Configurá las variables de entorno del proyecto (mismas que `.env.local`): `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`,
   `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `CRON_SECRET`.
3. Deploy. El route handler del PDF y el cron de recordatorios (`vercel.json`) corren solos como
   funciones de Vercel — el cron de recordatorios **solo corre en producción**, nunca en preview ni
   en local.

## Estructura relevante

```
src/
  app/
    page.tsx                      Landing pública (/, sin autenticación)
    _landing/                     Componentes de la landing (fuera del ruteo, prefijo "_")
    admin/                        Login (Supabase Auth, sin registro público) — sin enlace visible
    (app)/                        Rutas autenticadas (nav inferior flotante)
      cotizaciones/ (+ [id], nueva)   Presupuestos: lista, alta, edición, cambio de estado, PDF
      clientes/ (+ [id], nuevo)       Clientes, ubicaciones (mapa Leaflet), equipos, servicios, fotos
      catalogo/ (+ [id], nuevo)       Catálogo + stock (cantidad, descuento asignado a presupuesto)
      finanzas/                       Cobros, egresos y dashboard (admin-only)
      mantenimientos/                 Recordatorios agrupados por urgencia + mapa
      calendario/                     Vista mensual/semanal/diaria de trabajos
      configuracion/                  Datos de empresa y parámetros de cotización (admin-only)
      loading.tsx en cada ruta         Skeleton de carga mientras se piden los datos a Supabase
    api/
      cotizaciones/[id]/pdf/        Route handler: genera el PDF y lo sube a Storage
      cron/recordatorios/           Cron diario: push de mantenimientos próximos/vencidos
  components/
    calculadora/                  Botón flotante global + panel de calculadora de presupuesto
    mapa/                         Selector de ubicación y mapa de mantenimientos (Leaflet)
    finanzas/                     Formularios de cobro y gasto (inserción "a ciegas" para operador)
    ui/                           Primitivas compartidas (skeleton.tsx)
    selector-kva.tsx              Selector estandarizado de kVA (lista de potencias + manual)
  lib/
    calculo/                    Funciones puras: totales, redondeo, monto en letras (con tests)
    validaciones/                Esquemas zod por entidad
    supabase/                   Clientes de Supabase (browser, server, middleware, admin) y tipos
    pdf/                        Documento del PDF (@react-pdf/renderer)
    notificaciones/             Suscripción del navegador y envío de Web Push
    ui/confirmar.ts             Confirmación de borrado vía toast (Sonner), reemplaza window.confirm
supabase/
  migrations/0001..0009         Esquema + RLS + fixes incrementales (ver AGENTS.md o git log)
  seed.sql                      Datos de ejemplo (ejecutar una sola vez)
public/
  manifest.webmanifest, sw.js, icons/   PWA (el sw también maneja push/notificationclick)
vercel.json                             Cron diario del endpoint de recordatorios
```

## Features implementadas

- Catálogo de servicios/mano de obra/repuestos con **stock** y descuento asignado a un presupuesto.
- Clientes, ubicaciones (mapa Leaflet), equipos (kVA estandarizado), historial de servicios y fotos.
- Cotizaciones: ítems manuales (van al PDF) + importación desde la **Calculadora** de presupuesto
  (uso interno, no van al PDF ni suman al total mostrado al cliente), observaciones por defecto,
  generación/regeneración de PDF con diseño a medida.
- Finanzas (admin-only): cobros, egresos y dashboard con gráfico Recharts.
- Mantenimientos agrupados por urgencia + mapa + notificaciones push automáticas (Web Push).
- Calendario de trabajos, configuración de empresa, PWA instalable, toasts de Sonner y skeletons
  de carga en toda la app.

Para el detalle de convenciones de desarrollo, decisiones de diseño no obvias y la bitácora
cronológica de cambios, ver [`AGENTS.md`](./AGENTS.md).

## Qué queda para fases siguientes

- Facturación electrónica (SIFEN/Marangatu) — evaluado, requiere certificado digital y firma XML;
  ver `AGENTS.md` para el resumen de la investigación.
- Multi-sucursal real (ofrecer la app a otros talleres) — el esquema ya soporta varias
  organizaciones vía `organizacion_id`, pero no hay flujo de alta de nuevas organizaciones.
