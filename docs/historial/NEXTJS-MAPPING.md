# Mapeo a Next.js 16 App Router (`NEXTJS-MAPPING.md`)

Esta demo se construyó en **React 19 + Vite 8 + TypeScript + Tailwind CSS v4 + React Router 8** porque el entorno de ejecución de Google AI Studio provee una plantilla Vite lista para compilar y servir en el puerto 3000 (`vite build` / `vite --port=3000`).

La estructura de módulos (`data/`, `lib/`, `src/components/`, `src/routes/`) está diseñada para portarse 1:1 a **Next.js 16 App Router** sin reescribir la lógica de negocio ni los primitivos de UI SDK.

| Ruta en esta demo (Vite + React Router) | Ruta equivalente en Next.js 16 App Router | Renderizado y caché recomendados |
|---|---|---|
| `/` (`src/routes/DoorPage.tsx`) | `app/page.tsx` + `app/loading.tsx` | Server Component estático (`'use client'` solo en el deslizador/botón). Cero carga de datos. |
| `/home` (`src/routes/HomePage.tsx`) | `app/home/page.tsx` + `app/home/loading.tsx` | Server Component con `'use cache'`, `cacheLife('hours')`, `cacheTag('featured')`. Buscador y tour en islas cliente. |
| `/map` (`src/routes/MapPage.tsx`) | `app/map/page.tsx` + `app/map/loading.tsx` | Server Component calcula conteos por región (`'use cache'`); el mapa SVG interactivo es un leaf `'use client'`. |
| `/collection` (`src/routes/CollectionPage.tsx`) | `app/collection/page.tsx` + `app/collection/loading.tsx` | Dinámico por `searchParams` (`museum`, `region`, `culture`, `q`, `page`); resultados sin caché global, facetas cacheadas con `cacheTag('facets')`. |
| `/object/[id]` (`src/routes/ObjectDetailPage.tsx`) | `app/object/[id]/page.tsx` + `app/object/[id]/loading.tsx` | `generateStaticParams` + `'use cache'`, `cacheLife('days')`, `cacheTag('object-' + id)`. Tabs, zoom y guardar en hojas cliente. |
| `/timeline` (`src/routes/TimelinePage.tsx`) | `app/timeline/page.tsx` + `app/timeline/loading.tsx` | Server Component agrupa por eras con `groupObjectsByEra` (`'use cache'`); selector vertical y vista Lista en cliente. |
| `/games` (`src/routes/GamesPage.tsx`) | `app/games/page.tsx` + `app/games/loading.tsx` | Server Component pasa las 19 obras como props; Memorama y Guía son hojas `'use client'`. |
| `/museums` (`src/routes/MuseumsPage.tsx`) | `app/museums/page.tsx` + `app/museums/loading.tsx` | 100 % Server Component estático (0 KB de JS de página). |

## Notas adicionales para el port a Next.js 16

- **Imágenes:** sustituir `ArtworkImage` por `next/image` con `remotePatterns` para `thumb.wikimedia.org`, `upload.wikimedia.org` y `openaccess-cdn.clevelandart.org`, manteniendo `sizes`, `width`, `height` y `priority` en el héroe.
- **View Transitions:** en Next.js 16 con `experimental.viewTransition: true` se puede reemplazar el helper `runViewTransition` (`document.startViewTransition`) por `<ViewTransition name={...}>` nativo de React sin cambiar los nombres `object-${id}` ni las reglas CSS de `src/index.css`.
- **UI SDK (`@ui-sdk/react` + `@ui-sdk/core`):** los archivos `SearchField.tsx`, `FilterListbox.tsx`, `CommandPalette.tsx` y `QuickViewDrawer.tsx` se copian intactos agregando `'use client'` en su primera línea.
