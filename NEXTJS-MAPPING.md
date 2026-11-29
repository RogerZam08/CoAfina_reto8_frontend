# Mapeo a Next.js 16 App Router (`NEXTJS-MAPPING.md`)

Esta demo se construyó en **React 19 + Vite 8 + TypeScript (strict) + Tailwind CSS v4 + React Router 7/8** gestionado con **Bun 1.4.5+** (`bun.lock`).

La estructura de módulos (`data/`, `lib/`, `src/components/`, `src/routes/`) está diseñada para portarse 1:1 a **Next.js 16 App Router** sin reescribir la lógica de negocio, contratos API (`lib/api.ts`) ni los primitivos de `@ui-sdk/react`.

| Ruta en esta demo (Vite + React Router) | Ruta equivalente en Next.js 16 App Router | Renderizado y caché recomendados |
|---|---|---|
| `/` (`src/routes/DoorPage.tsx`) | `app/page.tsx` + `app/loading.tsx` | Server Component estático (`'use client'` solo en el deslizador/botón). Cero carga de datos. |
| `/home` (`src/routes/HomePage.tsx`) | `app/home/page.tsx` + `app/home/loading.tsx` | Server Component con `'use cache'`, `cacheLife('hours')`, `cacheTag('featured')`. Buscador y rutas en islas cliente. |
| `/map` (`src/routes/MapPage.tsx`) | `app/map/page.tsx` + `app/map/loading.tsx` | Server Component calcula conteos por región (`'use cache'`); el mapa SVG interactivo es `'use client'`. |
| `/collection` (`src/routes/CollectionPage.tsx`) | `app/collection/page.tsx` + `app/collection/loading.tsx` | Dinámico por `searchParams` (`museum`, `region`, `culture`, `channel`, `q`, `sort`, `page`). |
| `/object/[id]` (`src/routes/ObjectDetailPage.tsx`) | `app/object/[id]/page.tsx` + `app/object/[id]/loading.tsx` | `generateStaticParams` + `'use cache'`; tabs, `LookingRoomZoom` y `PluralVoicesPanel` en islas `'use client'`. |
| `/timeline` (`src/routes/TimelinePage.tsx`) | `app/timeline/page.tsx` + `app/timeline/loading.tsx` | Server Component agrupa por eras con `groupObjectsByEra`; filtros de museo/cultura y paralelo Mesoamérica–Andes en cliente. |
| `/games` (`src/routes/GamesPage.tsx`) | `app/games/page.tsx` + `app/games/loading.tsx` | Server Component pasa catálogo inicial como props; *Guardián*, reto geográfico y `CuratorialGuide` como `'use client'`. |
| `/museums` (`src/routes/MuseumsPage.tsx`) | `app/museums/page.tsx` + `app/museums/loading.tsx` | Portal 3-Vías (`/api/collections/readiness`), tabla Open Datasets, exportaciones y comparador visual lado a lado. |

## Notas adicionales para el port a Next.js 16

- **Capa BFF y API (`lib/api.ts`):** Todas las llamadas (`/api/artworks`, `/api/collections/readiness`, `/api/export/:format`, `/api/artworks/:id/contributions`, `/api/ai/guide`) están aisladas en `lib/api.ts` con respaldo offline automático y sin llaves de IA expuestas al cliente.
- **Imágenes:** Sustituir `ArtworkImage` por `next/image` con `remotePatterns` para `thumb.wikimedia.org`, `upload.wikimedia.org`, `openaccess-cdn.clevelandart.org` y `res.cloudinary.com`, conservando `sizes`, `dominant_tone` y `fetchPriority="high"` en el héroe.
- **View Transitions:** En Next.js 16 con `experimental.viewTransition: true` se puede reemplazar `runViewTransition` por `<ViewTransition name={...}>` sin cambiar `object-${id}` ni `src/index.css`.
- **UI SDK (`@ui-sdk/react`):** `CommandPalette.tsx` y `QuickViewDrawer.tsx` se copian agregando `'use client'` en su primera línea; `CuratorialGuide.tsx` y `PluralVoicesPanel.tsx` también actúan como islas cliente.
