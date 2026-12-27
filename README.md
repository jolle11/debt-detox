# Debt Detox

Debt Detox es una aplicación web para controlar deudas, préstamos y financiaciones desde un único sitio. Permite registrar cuotas, ver el progreso real de amortización, gestionar pagos extra, compartir financiaciones con otra cuenta y generar enlaces privados para enseñar tu situación sin dar acceso a tu cuenta.

Producción: [debtdetox.app](https://debtdetox.app)

## Funcionalidades

- **Dashboard** con deuda total, cuota mensual agregada, progreso medio, financiaciones activas/completadas y widgets configurables.
- **Financiaciones**: alta, edición, eliminación lógica y cierre manual. Entrada inicial, cuota final, entidad y datos financieros (TIN, TAE, etc.).
- **Pagos**: marcar cuotas mensuales, registrar pagos históricos al crear una deuda que empezó en el pasado y corregir importes.
- **Pagos extra** con tres estrategias: solo registrar, reducir número de cuotas o reducir importe mensual.
- **Detalle por deuda** con fechas, estructura, evolución, actividad y métricas rápidas.
- **Próximos pagos** en el dashboard: vencidos, de este mes y del que viene, con «marcar todos».
- **Cuotas domiciliadas**: un cron de PocketBase marca cada cuota como pagada el día que vence (la cuota final, no).
- **Plan de pago** (`/strategy`): bola de nieve y avalancha con un extra mensual, comparadas con el plan actual.
- **Importación** de financiaciones desde CSV, con plantilla, revisión previa y detección de repetidas.
- **Métricas** (`/metrics`) y **simulador de financiación** (`/simulator`, público e indexable, con exportación).
- **Colaboración**: invitar por correo a otras personas a una financiación, tengan cuenta o no; todos ven el historial y el dashboard aplica el porcentaje de cada uno. Ver [`docs/FINANCING-COLLABORATION.md`](docs/FINANCING-COLLABORATION.md).
- **Enlaces públicos temporales** para una deuda o un perfil resumido, con opciones de privacidad y revocación.
- **Recuperación de contraseña** por correo (`/reset-password`). Necesita SMTP configurado en PocketBase.
- **Perfil**: nombre, email, contraseña y moneda preferida. Exportación de deudas.
- **i18n**: `es`, `en`, `fr`, `de`, `pt`, `nl`, `it`, `ca`, `gl`, `eu`.
- **SEO**: metadata, Open Graph localizado, datos estructurados, FAQ, sitemap y `robots`.
- **PWA**: manifest y caché básica del app shell en producción.

## Stack

- Next.js 16 (App Router, Turbopack) + React 19 + TypeScript
- Tailwind CSS v4 + DaisyUI
- TanStack Query, react-hook-form + zod, sonner, Phosphor Icons
- next-intl
- PocketBase 0.39 (auth, datos, hooks JS y migraciones)
- Biome, commitlint + husky
- Despliegue en Railway

## Estructura

```text
app/[locale]/       Rutas localizadas: landing, dashboard, debt/[id], metrics, profile, simulator, strategy
app/share/          Vistas públicas compartidas (Server Components, fuera del routing de locale)
app/reset-password/ Nueva contraseña, fuera del routing de locale y sin analítica
app/api/health      Healthcheck de la web
components/         UI por dominio (auth, dashboard, debt, profile, landing, share...)
contexts/           Estado global (auth, deudas)
hooks/              Hooks de TanStack Query contra PocketBase
lib/                Cliente PocketBase, tipos, schemas, fechas, ordenación, formato, SEO, simulador
utils/              Cálculos puros de deuda y cuotas
messages/           Traducciones
i18n/, proxy.ts     Configuración y middleware de next-intl
pocketbase/         Dockerfile, pb_hooks (rutas personalizadas) y pb_migrations (esquema)
tests/              unit, ui e integration
docs/               Colaboración y runbook de Railway
```

## Flujo de datos

- El cliente usa el SDK compartido de [`lib/pocketbase.ts`](lib/pocketbase.ts); la sesión vive en `pb.authStore` ([`contexts/AuthContext.tsx`](contexts/AuthContext.tsx)).
- **Todas las escrituras** de deudas y pagos pasan por rutas personalizadas en [`pocketbase/pb_hooks/`](pocketbase/pb_hooks) (crear, editar, completar, eliminar, pagos, pagos extra, históricos, importación, colaboración). Las reglas de las colecciones bloquean escrituras directas.
- El esquema se versiona en [`pocketbase/pb_migrations/`](pocketbase/pb_migrations); cualquier cambio de colecciones va en una migración nueva.
- La lógica de fechas de [`lib/`](lib) replica [`pocketbase/pb_hooks/lib/dates.js`](pocketbase/pb_hooks/lib/dates.js) (hay un test de paridad).
- El plan de cuotas y el saldo se calculan en [`lib/paymentPlan.ts`](lib/paymentPlan.ts), que replica [`pocketbase/pb_hooks/lib/plan.js`](pocketbase/pb_hooks/lib/plan.js). Solo cuentan los pagos registrados: una cuota vencida sin registrar sigue pendiente.
- Las páginas compartidas se resuelven en servidor con [`lib/shareData.ts`](lib/shareData.ts), a través de `GET /api/debt-detox/share/debt` y `/share/profile`. Esas rutas devuelven solo lo que el propietario eligió mostrar; el token no da acceso a las colecciones.

## Puesta en marcha

Requisitos: Node.js 20+, pnpm 9 y Docker.

```bash
pnpm install
pnpm pb:up     # PocketBase en http://127.0.0.1:8090 con migraciones aplicadas
pnpm dev       # http://localhost:3000
```

Crea un `.env.local`:

```bash
NEXT_PUBLIC_POCKETBASE_URL=http://127.0.0.1:8090
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Los datos locales de PocketBase se guardan en `pocketbase/pb_data`. Más detalles en [`pocketbase/README.md`](pocketbase/README.md).

## Variables de entorno

| Variable | Requerida | Descripción |
| --- | --- | --- |
| `NEXT_PUBLIC_POCKETBASE_URL` | Sí | URL pública de PocketBase usada por el navegador. |
| `POCKETBASE_URL` | No | URL privada de PocketBase para peticiones desde el servidor (p. ej. red interna de Railway). Si falta, se usa la pública. |
| `NEXT_PUBLIC_SITE_URL` | No | URL canónica para SEO, Open Graph y sitemap. Por defecto `https://debtdetox.app`. |

## Scripts

```bash
pnpm dev                     # Desarrollo con Turbopack
pnpm build / pnpm start      # Build y servidor de producción
pnpm lint                    # Biome (biome check .)
pnpm test:unit               # Tests unitarios y de UI (node --test)
pnpm test:pb                 # Tests de integración contra PocketBase (requiere pb:up)
pnpm pb:up / pb:down / pb:logs
pnpm pb:reset-user-password  # Resetear la contraseña de un usuario de PocketBase
```

## Rutas

- `/` o `/<locale>`: landing
- `/<locale>/dashboard`: resumen de financiaciones
- `/<locale>/debt/[id]`: detalle de una deuda
- `/<locale>/metrics`: métricas
- `/<locale>/simulator`: simulador de financiación
- `/<locale>/strategy`: plan de pago (bola de nieve y avalancha)
- `/reset-password`: elegir contraseña nueva desde el correo
- `/<locale>/profile`: ajustes de usuario
- `/share/[token]` y `/share/profile/[token]`: vistas públicas compartidas

## Despliegue

Cada push a `main` pasa por [`ci.yml`](.github/workflows/ci.yml) (lint, tests y build) y Railway espera a que termine bien. Web y PocketBase se despliegan en Railway (healthchecks en `/api/health` y `/api/debt-detox/health`, backups automáticos de PocketBase). El procedimiento de migración, despliegue y rollback está en [`docs/POCKETBASE-RAILWAY-RUNBOOK.md`](docs/POCKETBASE-RAILWAY-RUNBOOK.md).

## Convenciones

- Formato con Biome, indentación con tabs (ancho 4).
- Commits con [Conventional Commits](https://www.conventionalcommits.org/) (validados por commitlint en husky).

## Notas

- El service worker solo se registra en producción; no hay modo offline completo para los datos.
- La imagen de producto se muestra si existe en el registro, pero la UI de subida aún no está terminada.

## Documentación adicional

- [`POCKETBASE-SCHEMA.md`](POCKETBASE-SCHEMA.md): esquema y reglas de referencia
- [`docs/FINANCING-COLLABORATION.md`](docs/FINANCING-COLLABORATION.md): financiaciones entre dos usuarios
- [`docs/POCKETBASE-RAILWAY-RUNBOOK.md`](docs/POCKETBASE-RAILWAY-RUNBOOK.md): operación en Railway
- [`FEATURES.md`](FEATURES.md), [`DEVELOPMENT_PLAN.md`](DEVELOPMENT_PLAN.md), [`SEO-CONTENT-PLAN.md`](SEO-CONTENT-PLAN.md): backlog y planificación
