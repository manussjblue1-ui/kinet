<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

---

# KINET EAS — contexto para agentes de IA

> **Leé esto completo antes de tocar código.** Es la fuente de verdad compartida para cualquier
> agente que trabaje en este repo (Claude Code, Codex, o el que sea) — así todos arrancan con el
> mismo contexto real, no uno desactualizado. **Actualizá la sección "Bitácora de cambios" al
> final de este archivo vos mismo** cada vez que mergees algo relevante a `main`, con fecha y un
> resumen de 1-3 líneas. Si no lo hacés, el próximo agente (humano o IA) pierde la pista.

## Qué es esto

Sistema de gestión (PWA) para **KINET EAS**, empresa paraguaya de instalación, mantenimiento y
reparación de generadores. Un solo administrador hoy (más usuarios se crean a mano desde
Supabase, pidiendo nombre/correo/password — no hay registro público).

## Stack

- **Next.js 16 (App Router)** + TypeScript + **Tailwind v4**.
- **Supabase**: Postgres + Auth + Storage + RLS. **No hay base de datos local** — el dev server
  siempre habla con el proyecto real de Supabase (`ggsbdmqhpvxhnxzzwgak`). El navegador llama a
  Supabase directo (`src/lib/supabase/client.ts`); los route handlers de Vercel se usan solo
  donde hace falta lógica server-only (generar PDF, cron de recordatorios).
- **PWA**: manifest + service worker (app shell + catálogo cacheados, push).
- **PDF**: `@react-pdf/renderer`, documento en `src/lib/pdf/cotizacion-pdf.tsx`, generado en
  `src/app/api/cotizaciones/[id]/pdf/route.ts`.
- **Toasts/confirmaciones**: `sonner` (ver `src/lib/ui/confirmar.ts`).
- **Mapas**: `leaflet` + `react-leaflet` (OpenStreetMap, sin costo).
- **Gráficos**: `recharts` (paleta validada contra ceguera al color).
- **Validación**: `zod`. **Tests**: `vitest`, solo para funciones puras de `src/lib/calculo/`.
- Arquitectura "zero-cost": todo corre en los tiers gratis de Vercel + Supabase. Evitá agregar
  servicios de pago sin avisar al usuario primero.

## Convenciones de trabajo (obligatorias, no opcionales)

1. **Flujo git**: crear una rama por feature/fix desde `main` → implementar → validar local
   (`npx tsc --noEmit`, `npm run lint`, `npx vitest run`, los tres en cero) → commitear →
   **mergear (`--ff-only`) y pushear a `main` SOLO cuando el usuario lo pide explícitamente**
   ("mergealo y pushealo", "sí, hazlo", etc.). Nunca lo des por sobreentendido, incluso si el
   trabajo ya está validado y "parece obvio" que hay que subirlo.
2. **Migraciones de Supabase**: se escriben como archivo versionado en `supabase/migrations/*.sql`
   **Y** se aplican directo contra el proyecto real (vía MCP tool `apply_migration` o el SQL
   Editor del dashboard). El archivo solo no alcanza — no hay paso de "deploy" separado que las
   aplique solo.
3. **RLS**: patrón general "todos los miembros de la organización leen/crean/editan, solo admin
   borra" (ver `supabase/migrations/0001_esquema_inicial.sql`, grupo 8.2). `cobros`/`egresos` son
   insert-only para no-admins (el operador carga "a ciegas"). Los buckets de Storage necesitan
   políticas **INSERT + UPDATE + DELETE por separado** — faltar la de UPDATE ya causó un bug real
   en producción (no se podía regenerar un PDF existente, migración `0006`).
4. **Funciones `SECURITY DEFINER`** para escrituras controladas cross-permiso (`descontar_stock`,
   `recalcular_cotizacion`) — siempre con `set search_path = public` (lo pide el security advisor
   de Supabase).
5. **`src/lib/supabase/types.ts` está escrito a mano**, no autogenerado — permite uniones
   literales más estrictas que el generador. Hay que actualizarlo a mano cada vez que una
   migración cambia el esquema (columna nueva, tabla nueva, función nueva).
6. **Confirmación de borrado**: toda acción de eliminar/quitar en la UI pide confirmación
   explícita antes de ejecutarse — hoy vía toast de Sonner con botones Eliminar/Cancelar
   (`confirmarEliminar()` en `src/lib/ui/confirmar.ts`), nunca borrar directo al primer click. Si
   el toast se cierra solo sin click, cuenta como cancelar.
7. **ESLint `react-hooks/set-state-in-effect`**: dispara con cualquier `setState` síncrono dentro
   de un `useEffect`, aunque solo resetee estado. El fix establecido en este proyecto es sacar la
   lógica del `useEffect` y ponerla directo en el handler del evento que la dispara (no uses
   `eslint-disable` para esto).
8. **Cálculos puros** viven en `src/lib/calculo/` con tests en Vitest. Cualquier cambio ahí debe
   actualizar los fixtures del `.test.ts` correspondiente, y **debe seguir coincidiendo con la
   función SQL `recalcular_cotizacion`**, que es la fuente de verdad real del total de una
   cotización (no el cálculo del cliente, que es solo preview).
9. **Ítems ocultos de cotización** (`oculto_en_pdf = true`, los que vienen de la calculadora) NO
   suman al `subtotal_gs`/`total_gs` — son solo referencia interna. El total real lo define el o
   los ítems visibles que sí ve el cliente en el PDF. No revertir esto sin que el usuario lo pida.
10. **Debugging de PDF**: para iterar visualmente, escribir un script descartable en una carpeta
    `scripts/` (fuera de `src/`, nunca commitear) que importe `CotizacionPdf`, llame
    `renderToBuffer`, escriba un `.pdf`, y usar la herramienta de lectura de archivos para
    verlo renderizado — es el método que funcionó para el rediseño pixel-perfect del PDF.
11. **Validar una migración SQL antes de aplicarla a producción**: no hay base de datos local, así
    que se prueba envolviendo la migración completa + llamadas de prueba en `begin; ... rollback;`
    contra el proyecto real vía `execute_sql` (nunca `commit`). Para simular `auth.uid()` sin
    cambiar de rol: `select set_config('request.jwt.claims', '{"sub":"<uuid-real-de-perfiles>","role":"authenticated"}', true);` — alcanza con eso, no hace falta `set local role`. Esto permite
    reproducir y confirmar bugs reales (ver el bug de `registrar_movimiento_inventario` en la
    bitácora) con cero costo y cero riesgo, sin crear un branch de Supabase (que sí tiene costo).
12. **Tablas sin políticas RLS + grants revocados + vistas `security_definer`** es un patrón válido
    para exponer datos con columnas condicionadas por rol (ver `v_inventario_materiales`): la vista
    corre como el dueño (bypassa RLS) y hace el filtrado/ocultamiento a mano con `mi_org()` y
    `case when es_admin() then col else null end`. El linter de seguridad de Supabase marca esto
    como `security_definer_view` (ERROR) — es un falso positivo conocido si la vista realmente
    filtra por organización y oculta las columnas sensibles; confirmarlo leyendo la vista, no
    descartarlo a ciegas.
13. **El login vive en `/admin`, sin ningún enlace visible desde la landing pública** — es
    "seguridad por oscuridad" a propósito (decisión explícita del usuario, "luego mejoraremos la
    seguridad"), no un control de acceso real. No confundir esto con protección de verdad: la
    autenticación/RLS sigue siendo la única barrera real; no agregar lógica que *asuma* que
    `/admin` es secreto.

## Estado actual (features implementadas)

- **Auth**: Supabase Auth, sin registro público. Roles `admin` / `operador` en tabla `perfiles`
  (campo `nombre` incluido — se usa para el saludo personalizado en Presupuestos).
- **Clientes**: alta/edición/baja (soft-delete), ubicaciones con mapa (Leaflet), equipos por
  ubicación (marca, modelo, **kVA vía selector estandarizado** — ver `selector-kva.tsx`, lista de
  potencias frecuentes + opción manual), historial de servicios, fotos por servicio (hasta 6,
  comprimidas client-side).
- **Catálogo comercial** (`/catalogo/comercial`): ítems de servicio/mano de obra/repuesto con
  precio/IVA para presupuestos. El `cantidad_stock` viejo queda como **legado**: solo editable si
  el ítem no migró a Inventario (bloqueado por trigger `proteger_stock_legado_migrado`).
- **Inventario** (`/catalogo`, reemplaza a la vieja pantalla de "Stock"): materiales físicos
  trazables con costeo por **promedio ponderado móvil** (`inventario_materiales` +
  `movimientos_inventario`, migración `0010`). Tipos de movimiento: entrada_inicial, reposición
  (opcionalmente genera o se vincula a un egreso de tipo material vía
  `asignaciones_egreso_inventario`), consumo (puede atarse a una cotización), ajuste, reversión,
  regularización de costo (para saldos migrados sin costo histórico). Todo pasa por RPCs
  `SECURITY DEFINER` con clave de idempotencia (`crear_material_inventario`,
  `registrar_movimiento_inventario`, `regularizar_costo_inventario`, `archivar_material_inventario`,
  `migrar_saldo_catalogo_a_inventario`, `revertir_movimiento_inventario`) — nunca INSERT/UPDATE
  directo (RLS habilitada sin políticas + grants revocados a `authenticated` en las 3 tablas;
  solo se lee vía las vistas `v_inventario_materiales`/`v_movimientos_inventario`, que ocultan
  costos y egresos a quien no sea admin). `descontar_stock` (legado) sigue funcionando para ítems
  no migrados, pero se bloquea solo si el ítem ya tiene un material de Inventario asociado.
  Prueba de costeo de referencia: 7 u. @ 200.000 + reposición de 4 u. @ 180.000 → 11 u. @
  192.727,272727 (coincide exacto entre SQL y `previsualizarReposicion` en `src/lib/calculo/inventario.ts`).
- **Cotizaciones**: alta/edición/estado (borrador→enviada→aceptada/rechazada), ítems manuales
  (van al PDF) separados de ítems importados de la Calculadora (uso interno, no van al PDF ni
  suman al total — ver punto 9 arriba), observaciones por defecto pre-cargadas, generación y
  regeneración de PDF, eliminar (solo admin, con confirmación).
- **Calculadora** (botón flotante global): suma ítems manuales o "Material con % de ganancia",
  toggle de IVA 10% sobre el total, guardar cálculos (vinculados o no a una cotización), pestaña
  "Guardados" con historial, importar un cálculo a una cotización como un solo ítem visible +
  detalle oculto.
- **Finanzas** (admin-only): cobros/egresos (antes "Egresos" era pantalla propia, ahora vive acá),
  dashboard con tarjetas Hoy/Semana/Mes + gráfico Recharts, edición/borrado de movimientos.
- **Mantenimientos**: próximos agrupados por urgencia (vencido/30/90/después), historial con
  filtro de fecha, mapa con marcadores por color, alta rápida de mantenimiento, notificaciones
  push (Web Push, VAPID) en umbrales de 30/15/7 días vía cron diario de Vercel.
- **Calendario**: vista mensual/semanal/diaria de servicios/trabajos agendados.
- **Configuración** (admin-only): logo, datos de empresa, firmante del PDF, parámetros de
  cotización (prefijo, IVA, redondeo, validez, condición de pago, entrega, texto intro).
- **Landing pública** (`/`, sin autenticación): página de captación de clientes con hero,
  servicios, beneficios, "por qué confiar", "cómo trabajamos", proyectos y formulario de
  presupuesto (arma un mensaje y abre WhatsApp con el número real de la empresa — no crea
  nada en el sistema). Contenido 100% editable desde **Web** (admin-only, bajo "Más"):
  textos e imágenes por sección, comprimidas a WebP al subir. El login vive en `/admin`, sin
  ningún enlace visible desde la landing.
- **UI/UX**: PWA instalable, banner de título con franjas diagonales + nav inferior flotante
  (branding real de KINET), **toasts de Sonner** (reemplazan `window.confirm`/mensajes genéricos
  del navegador en toda acción de eliminar), **skeletons de carga** (`src/components/ui/skeleton.tsx`)
  en cada ruta vía `loading.tsx`, saludo dinámico según hora de Paraguay en Presupuestos, fix de
  zoom automático de iOS Safari en inputs.
- **Pendiente / fuera de alcance todavía**: facturación electrónica (SIFEN/Marangatu — se evaluó,
  ver conversación; requiere certificado digital F1 y firma XML, probablemente conviene un
  proveedor intermediario tipo FactAPI/Sifende antes que integración directa), multi-sucursal real
  (el esquema soporta varias `organizacion_id` pero no hay flujo de alta de organizaciones), mini
  diálogo propio para reemplazar el único `window.prompt` que queda (calculadora → importar ítem).

## Historial de decisiones no obvias

- El **saludo de la base de datos no coincide con lo que el dueño del negocio espera** (`perfiles.nombre`
  tiene "Marcos Sanchez"; el administrador real dijo llamarse "Pedro Maldonado") — no se corrigió
  todavía porque no estaba confirmado si es un dato de prueba o el nombre real. Confirmar con el
  usuario antes de tocar esa fila.
- El **double-counting bug** de cotizaciones (ítems de calculadora sumando dos veces) se resolvió
  a nivel de SQL (migración `0009`), no con un parche de UI — la regla de negocio real es que el
  total depende únicamente de los ítems visibles.
- La **calculadora flotante** debe aparecer en TODA la app (se intentó limitarla a una sola
  pantalla y el usuario pidió revertirlo explícitamente).
- El **PDF de cotización** fue rediseñado pixel-a-pixel contra una imagen de referencia del
  cliente real — cualquier cambio visual ahí debe mantener esa fidelidad, no "mejorarlo" a
  criterio propio.

## Estructura relevante

```
src/
  app/
    page.tsx                      Landing pública corporativa (/, sin autenticación)
    _landing/                     Componentes de la landing (carpeta privada, fuera del ruteo)
    admin/                        Login (Supabase Auth, sin registro público) — URL sin enlace
                                   visible desde la landing a propósito (ver convención 13)
    (app)/                        Rutas autenticadas (nav inferior flotante)
      cotizaciones/ (+ [id], nueva)   Presupuestos: listado, detalle/edición, alta
      clientes/ (+ [id], nuevo)       Clientes, ubicaciones, equipos, servicios, fotos
      catalogo/                       Inventario (materiales físicos, ex "Stock")
      catalogo/comercial/             Catálogo comercial (precios/IVA para presupuestos)
      catalogo/inventario/ (+ [id], nuevo)  Alta, detalle y movimientos de un material
      finanzas/                       Dashboard cobros/egresos (admin-only)
      mantenimientos/                 Recordatorios por urgencia + mapa
      calendario/                     Vista mensual/semanal/diaria de trabajos
      configuracion/                  Datos de empresa y parámetros (admin-only)
      web/                            Editor de la landing pública (admin-only)
      loading.tsx en cada ruta         Skeleton de carga (Suspense automático de Next.js)
    api/
      cotizaciones/[id]/pdf/        Route handler: genera el PDF y lo sube a Storage
      cron/recordatorios/           Cron diario: push de mantenimientos próximos/vencidos
  components/
    calculadora/                  Botón flotante global + panel de la calculadora
    finanzas/                     Formularios de cobro/gasto
    mapa/                         Selector de ubicación + mapa de mantenimientos (Leaflet)
    ui/                           Primitivas compartidas (skeleton.tsx)
    selector-kva.tsx              Selector estandarizado de kVA (lista + manual)
    banner-titulo.tsx, franjas-diagonales.tsx   Branding compartido
  lib/
    calculo/                      Funciones puras (totales, fechas, montos en letras) + tests
    validaciones/                 Esquemas zod por entidad
    supabase/                     Clientes (browser/server/middleware/admin) + types.ts a mano
    pdf/                          Documento del PDF (@react-pdf/renderer)
    notificaciones/               Suscripción del navegador y envío de Web Push
    ui/confirmar.ts               Confirmación de borrado vía toast (Sonner)
    auth.ts                       obtenerPerfilActual() — perfil + rol del usuario logueado
supabase/
  migrations/0001..0011           Esquema + RLS + fixes incrementales (ver git log para detalle)
  seed.sql                        Datos de ejemplo (ejecutar una sola vez)
```

## Bitácora de cambios

> Más reciente arriba. Un párrafo corto por tanda de trabajo, no por commit individual.

- **2026-12-30** — Fix de los mapas (Clientes y Mantenimientos) apareciendo rotos/recortados al
  entrar a esa pestaña, y el botón Expandir/Achicar sin efecto confiable. Causa: Leaflet mide su
  contenedor una sola vez al montar, y con el import dinámico el alto real a veces no está
  asentado todavía; el parche anterior (`setTimeout` fijo de 220ms) no siempre alcanzaba. Se
  reemplazó por un `ResizeObserver` sobre el contenedor real del mapa en ambos componentes
  (`mapa-clientes.tsx`, `mapa-mantenimientos.tsx`), que reacciona a cualquier cambio de tamaño
  real en vez de adivinar un tiempo de espera.
- **2026-12-27** — Ronda de feedback tras dos días de uso real: editar/eliminar donde faltaba
  (servicios desde la ficha del cliente, Calendario y Mantenimientos > Historial, vía
  `src/components/boton-eliminar-servicio.tsx` compartido; eliminar equipo directo desde
  Mantenimientos > Próximos; editar un cálculo guardado de la calculadora, no solo eliminarlo).
  Fix de bug real: la sección de equipos de una ubicación desaparecía al editarla. Fotos de
  servicio: selección múltiple desde galería además de la cámara. Capacidades kVA de equipos
  ahora configurables por el admin en Configuración (migración `0012_capacidades_kva.sql`,
  antes fijas en `selector-kva.tsx`). Nuevo mapa en Clientes (independiente del de
  Mantenimientos): muestra todas las ubicaciones con coordenadas — tengan o no equipo con
  fecha — con filtros por estado de mantenimiento y por capacidad; ajusta el zoom para
  encuadrar todos los marcadores (el primer intento solo centraba en el primero). Finanzas:
  tarjetas de movimiento más altas con editar/eliminar como íconos siempre visibles en vez de
  menú "...". Fix de layout: el botón flotante de la calculadora tapaba el último ítem de
  listas cortas en toda la app (`pb-24` insuficiente para su alto real, ahora `pb-40`).
- **2026-12-27** — Animaciones en la landing pública. `RevealAlEntrar`
  (`src/app/_landing/reveal-al-entrar.tsx`, IntersectionObserver) agrega fade + desplazamiento
  suave la primera vez que cada sección entra en pantalla (Beneficios, Servicios, Por qué
  confiar, Cómo trabajamos, Proyectos, Solicitud de presupuesto). `RippleReveal`
  (`src/app/_landing/ripple-reveal.tsx`) es un efecto exclusivo del Hero: un filtro SVG
  (`feTurbulence` + `feDisplacementMap`) animado por JS que arranca con una distorsión tipo
  onda de agua y se asienta en nitidez en ~1.3s — construido a mano (sin la extensión paga de
  fullPage.js que pidió reproducir el usuario, que además solo funciona con scroll de página
  completa, no en una sola sección). Ambos efectos respetan `prefers-reduced-motion`. De paso
  se sacó la franja diagonal amarilla que atravesaba la imagen del Hero.
- **2026-12-27** — Auditoría de performance + 2 fixes: (1) `obtenerPerfilActual()` (en
  `src/lib/auth.ts`) ahora está envuelta en `cache()` de React — el layout `(app)` y el
  `page.tsx` de cada ruta la llamaban por separado, duplicando una verificación remota de
  sesión (`getUser()`) + consulta a `perfiles` en cada navegación, sumadas a la propia del
  middleware. (2) La lista de clientes para la calculadora flotante ya no se trae en el
  layout compartido en cada navegación — se carga del lado del cliente, una sola vez, recién
  al abrir el panel. Pendiente (requiere decisión explícita, no implementado): cambiar el
  middleware de `getUser()` a `getSession()` para el *gating* de rutas eliminaría la
  verificación remota más cara de cada navegación; RLS en Postgres seguiría validando el
  token igual, pero es un cambio de postura de seguridad a aprobar aparte.
- **2026-12-27** — Fix de notificaciones push con ícono en blanco en la barra de estado de
  Android: el campo `badge` apuntaba al ícono a color (`icon-512.png`), pero Android arma ese
  ícono como una silueta monocroma usando solo el canal alfa — como el PNG no tenía
  transparencia real, se veía como un cuadrado blanco liso. Se generó `icon-badge.png` (mismo
  logo recortado a su silueta, fondo transparente) específicamente para ese campo. De paso se
  agregó vibración explícita a las notificaciones (el sonido no es configurable vía la Web
  Notifications API, lo decide el canal de notificación de Android, no el código).
- **2026-12-27** — Fix de PWA instalada abriendo la landing pública en vez del admin: el
  service worker cacheaba `/manifest.webmanifest` con cache-first bajo una versión de caché
  que nunca se incrementaba, así que dispositivos que ya habían visitado el sitio podían
  instalar el acceso directo con el `start_url` viejo (`/`, de antes de que existiera la
  landing). Ahora ese archivo usa network-first (puede cambiar, a diferencia de
  `/_next/static` con hash) y se bumpeó `kinet-shell-v1`/`kinet-catalogo-v1` a `v2` para
  limpiar el caché en instalaciones ya afectadas. Dispositivos con el ícono ya instalado
  necesitan desinstalarlo, borrar datos del sitio en el navegador y reinstalar para que tome
  efecto — no se corrige solo.
- **2026-12-26** — Fix de sincronización landing ↔ admin: las ediciones desde "Web" no se veían
  en la landing pública hasta que expiraba el cache ISR de 1h (`revalidate = 3600` en
  `src/app/page.tsx`). Verificado contra producción que los datos sí se guardaban bien (DB y
  Storage correctos) — el problema era puramente de cache, no de persistencia. Ahora cada
  guardado/subida de imagen en los formularios de `/web` llama a `revalidarLanding()`, que
  pega a `POST /api/landing/revalidar` (admin-only) y dispara `revalidatePath("/")`, publicando
  al instante sin perder el beneficio de ISR entre ediciones. De paso se agregó un botón
  flotante de WhatsApp en la landing pública con mensaje predefinido ("Vengo desde la web,
  necesito presupuesto de generador"), usando el mismo normalizador de teléfono que el
  formulario de presupuesto.
- **2026-12-26** — Landing pública corporativa (`/`, antes esa ruta redirigía al sistema
  interno) + sección "Web" en el dashboard (admin-only, bajo "Más") para administrarla sin
  tocar código: textos e imágenes de inicio, servicios, beneficios, "por qué confiar", "cómo
  trabajamos" y proyectos — tabla `landing_contenido` (migración `0011`, una fila por
  organización, lectura pública/escritura admin) + primer bucket **público** del proyecto
  (`landing`; el resto son privados con URL firmada). El login se movió de `/login` a `/admin`
  sin ningún enlace visible desde la landing (seguridad por oscuridad a propósito, ver
  convención 13). Formulario de presupuesto público arma un mensaje y abre WhatsApp con el
  número real de la empresa — no crea clientes/presupuestos/registros financieros. De paso se
  corrigió un bug real en `comprimirImagen` (fotos de servicio con mucho detalle a veces no
  entraban en el límite de 500 KB ni a calidad mínima): ahora también reduce dimensiones
  progresivamente antes de rechazar la foto.
- **2026-12-26** — Inventario v2 (implementado por Codex en `feature/inventario-v2`, revisado,
  corregido e integrado): materiales físicos trazables con costeo por promedio ponderado móvil,
  migración `0010_inventario_v2.sql`. **Bug crítico encontrado y corregido antes de aplicar a
  producción**: `registrar_movimiento_inventario` referenciaba un parámetro inexistente
  (`p_costo_unitario` en vez de `p_costo_unitario_gs`) en 7 lugares — fallaba con "column does not
  exist" en TODA llamada real. Reproducido y luego verificado el fix contra el esquema real en
  Supabase usando transacciones `begin; ... rollback;` (sin crear un branch pago). También se
  corrigió un mojibake de encoding en mensajes de error SQL y un nombre de cliente hardcodeado
  ("Presupuesto") en el selector de cotizaciones del formulario de consumo. Ver puntos 11-12 de
  "Convenciones de trabajo" para el método de validación y una nota sobre el linter de seguridad.
  `/catalogo` ahora es Inventario; el catálogo comercial (precios para presupuestos) se movió a
  `/catalogo/comercial`.
- **2026-12-26** — Rediseño premium del dashboard de Finanzas (estilo app bancaria),
  reutilizando el sistema de diseño de Presupuestos. Nuevos componentes genéricos
  `ControlSegmentado` y `MenuContextual` (Editar/Eliminar dejan de estar siempre
  visibles). Tarjetas de indicadores con ícono + acento semántico; "Ganancia/Pérdida"
  ahora distingue positivo/negativo/cero (antes cero contaba como ganancia verde) —
  fórmula y denominación sin cambios, pendiente de decisión de negocio (ver nota:
  `ganancia = cobrado - inversión - gastos`, podría llamarse "Resultado neto de caja").
  Gráfico más bajo (210px) con selector de rango como dropdown. Sin cambios de esquema,
  RLS ni autenticación.
- **2026-12-26** — Documentación de contexto para agentes (`AGENTS.md`/`CLAUDE.md`) +
  rediseño premium mobile-first de Presupuestos y componentes globales (header, nav
  inferior, calculadora flotante): tokens de color/espaciado centralizados, notificaciones
  como ícono con 3 estados, resumen por estado como filtros rápidos, buscador por código
  y cliente, estados vacío/error diferenciados. Base de un sistema de diseño reutilizable
  (`src/components/ui/`) para extender a otros módulos. Sin cambios de esquema, RLS,
  autenticación, PDF ni cálculos.
- **2026-12-26** — Skeletons de carga (`loading.tsx` en cada ruta) + saludo dinámico
  ("Buen día/Buenas tardes/Buenas noches, {nombre}") arriba de Presupuestos, usando
  `perfiles.nombre` real y la hora de Paraguay.
- **2026-12-26** — Reemplazados los 7 `window.confirm` de la app por `confirmarEliminar()`
  (toast de Sonner con acción Eliminar/Cancelar) + toasts de éxito/error reales según el
  resultado de Supabase. `<Toaster />` global en `src/app/layout.tsx`.
- **2026-12-26** — Observaciones por defecto en cotizaciones nuevas (dos líneas fijas,
  editables) + selector de kVA estandarizado (11 potencias frecuentes + manual) en catálogo
  y equipos de cliente.
- **2026-12-25/26** — Corregido el salto de scroll al guardar un borrador de presupuesto.
- **2026-12-25** — Rediseño completo del PDF de cotización para igualar pixel-a-pixel una
  imagen de referencia del cliente (header, tabla de ítems, resumen, condiciones).
- **2026-12-25** — Corregido double-counting: los ítems ocultos (calculadora) dejaron de
  sumar al total (fix a nivel SQL, migración `0009`) + UI separa ítems manuales de los
  importados de la calculadora.
- **2026-12-25** — Stock de catálogo (`cantidad_stock` + RPC `descontar_stock`), Calculadora
  con modo "Material con % de ganancia" y toggle de IVA 10%.
- **2026-12-25** — Rediseño visual (banner de título, franjas diagonales, nav inferior
  flotante, logo real de KINET), Egresos absorbido dentro de Finanzas, calculadora flotante
  global (con un revert intermedio al intentar limitarla a una sola pantalla).
- **2026-12-21** — Fase 2 completa: finanzas (cobros/egresos/dashboard), configuración de
  empresa, fotos de servicio, mantenimientos + notificaciones push, calendario, menú de
  cuenta, varios fixes de responsive/mobile.
- **2026-12-20** — Fase 1: esquema inicial de Supabase, catálogo, clientes, cotizaciones,
  PDF, PWA, mapa de ubicaciones.

Para el detalle exacto de cada cambio, `git log` es la fuente completa — esta bitácora es un
resumen legible, no un reemplazo.
