# Rendimiento de Amatohtli — Diagnóstico, Demo y Plan de Producción (`PERFORMANCE.md`)

## 1. Qué hacía lenta la versión anterior (hechos medidos)

- **Descarga monolítica:** `GET /api/objects` entregaba los 681 objetos completos en un solo JSON de **760 KB** sin paginación, sin compresión gzip/brotli y sin cabecera `Cache-Control`.
- **Arranque en frío del servidor:** el backend en Render (plan gratuito) tardaba **10–15 s** en despertar antes de responder el primer byte, bloqueando toda la interfaz.
- **Miniaturas sobredimensionadas:** tarjetas de ~200 px descargaban imágenes de **960 px (260–380 KB cada una)**.
- **El frontend nunca fue el cuello de botella:** Vercel servía HTML estático en 459 bytes con `cache HIT`.

---

## 2. Cómo lo resuelve esta demo

1. **Puerta estática sin red (`/`):** `DoorPage` no importa `data/objects.json`, `AppShell` ni `@ui-sdk/react`, y no dispara peticiones API. Las rutas secundarias, `CommandPalette`, `QuickViewDrawer` y `data/objects.json` (**34.2 KB sin comprimir / 5.5 KB gzip**) se cargan de forma diferida al entrar en el museo.
2. **Presupuesto de bundle medido (`vite build`, v6 vs v5 vs v4 vs v2):**
   - **Entrada inicial en `/` (Puerta con animación RAF de 1,2 s al clic/teclado, escriba maya de 140 px, brecha cálida de 12 px sin líneas rojas, `DoorExpeditionThread` sin `motion/react` y permanencia de 1,8 s sin auto-navegación):**
     - **v6:** `index` **157.11 KB JS gzip** (+2.64 KB frente a v5 `154.47 KB`; **42.89 KB por debajo del techo de 200 KB**) y **15.69 KB CSS gzip** (+0.59 KB frente a v5 `15.10 KB` por la cinta en movimiento de 12 s, fondo difuminado de obra, salto de 2 cuadros de figuras y sacudida del reto geográfico).
     - **v5 (referencia):** `index` **154.47 KB JS gzip** y **15.10 KB CSS gzip**.
     - `motion/react`, `@ui-sdk` (`popup` **36.47 KB** + `sheet` **12.90 KB** gzip) y `data/objects.json` (**5.50 KB gzip**) **siguen sin descargarse en `/`**; `DoorExpeditionThread.tsx` y `RouteSheet.tsx` se mantienen aislados sin importar `motion/react`.
   - **Coste medido de la multitud unificada (19 figuras) y «Guardián de la colección» en mapa real (presupuesto ≤ 30 KB):**
     - `CrowdFigureGlyph` + lógica compartida `lib/guardian-game.ts`: **3.60 KB gzip** (`9.72 KB` minificados — **8.3× por debajo del techo de 30 KB**).
     - `ExpeditionThread` (cinta en movimiento de 12 s + línea de 2 px en pie de página): **1.55 KB gzip** (`4.44 KB` minificados).
   - **Chunks diferidos en v6:** `ObjectDetailPage` (motor focal `lib/focal.ts` + `LookingRoomZoom` lupa opt-in + sección «El taller de la pieza») **12.79 KB gzip**, `MapPage` (19 figuras unificadas sin puntos negros + viaje determinista por región + lavados suavizados + rueda nativa `{ passive: false }`) **12.37 KB gzip** (−0.71 KB frente a v5 `13.08 KB`), `GamesPage` («Guardián» sobre costa real de las Américas con tutorial de 15 s y lista de 19 brechas + Night Drive con mini-mapa) **12.23 KB gzip**, `HomePage` (rejilla equilibrada de 3 rutas + `RouteSheet` instantáneo + visita guiada con `scroll-margin-top: 150px`) **10.58 KB gzip**, `CollectionPage` (4 vistas con `[ DIAMANTE ]` persistente y cabecera fija con 0 px de salto) **9.21 KB gzip**, `MuseumsPage` (nuevo «Comparador de museos» de 8 campos + fichas de prueba en las 9 recomendaciones) **8.09 KB gzip**, `TimelinePage` (bloqueo de salto sin rebote + carril lineal puro `data-rail-mode="linear"`) **5.54 KB gzip**, `AppShell` (contrato de scroll en 4 reglas con `behavior: 'instant'` y `useNavigationType() === 'POP'`) **4.32 KB gzip**, `Passport` **1.86 KB gzip**.
   - **Sin librerías pesadas añadidas:** 0 KB de Three.js, GSAP, Lenis, Rive, Lottie o WebXR.
   - **Verificación en Chromium local (`http://localhost:3000`):** **0 errores de consola**, **0 errores de página**, **0 imágenes rotas** en las 19 obras, **0 px de desbordamiento horizontal** en escritorio (`1440×900`) y móvil (`390×844`) en las 8 rutas, **0 px de salto en la cabecera de Colección** entre los 4 modos (`GRILLA`, `LISTADO`, `GALERÍA`, `DIAMANTE`), **0 px de desbordamiento en el recuadro focal** de la Faja textil inca vertical (`rietberg-2025-936`), secuencia de viaje en Mapa **Andes → Mesoamérica → Caribe** (`rietberg-2025-614` → `cleveland-1962-32` → `cleveland-1995-244`), contrato de scroll **Inicio `1200` → Museos `0` → Inicio `0`**, carril cronológico estrictamente monotónico (`[0,1,2,3,3,3,3,3,3,3]`, `backwardBounce: false`), paradas guiadas despejadas (`121 / 150 / 150 / 150 / 153 px`), Guardián con **0 círculos punteados** y coste 0 de atención al tocar azul (`"Esa ya está rescatada"`), y **26/26 pruebas unitarias** aprobadas (`lib/*.test.ts`).
3. **Primera pantalla inmediata (`/home`):** el héroe destacado (`Panel con mujer noble maya`, Cleveland Museum of Art `1962.32`) pinta de inmediato con `fetchPriority="high"` sin esperar al JSON completo.
4. **Imágenes responsivas verificadas (`lib/images.ts`) y CLS ≈ 0:**
   - **Buckets oficiales verificados de Wikimedia Commons:** `500w`, `960w`, `1280w` y `1920w` (HTTP 200 verificados; Wikimedia Thumbor devuelve HTTP 400 para `800px`, `1200px` y `1600px`, documentado en `data/NOTES.md`).
   - **Peso medido del héroe (`Clevelandart_1962.32.jpg`):** `500w` (v2 borroso) = **91.8 KB** (`93,965 B`); `960w` (v4 móvil, `naturalWidth: 960`) = **324.9 KB** (`332,715 B`); `1280w` (v4 escritorio, `naturalWidth: 1280`) = **569.1 KB** (`582,731 B`, glifos mayas totalmente legibles frente a 9.45 MB del original); `1920w` = **1.23 MB** (`1,284,574 B`).
   - En tarjetas de colección, línea de tiempo y paleta rápida se conserva `500w` (~25–92 KB) con `loading="lazy"` bajo el pliegue; la faja inca `rietberg-2025-936` (original de 452 px) nunca se reescala.
   - Todas las imágenes declaran `decoding="async"`, `sizes` apropiados y fondo del `dominant_tone` para mantener CLS ≈ 0.
5. **Paginación real de 20 piezas por página:** el cliente pagina resultados en bloques de 20 y mantiene filtros y galerías personalizadas (`/collection?gallery=…`) en la URL sin recargar la página.

---

## 3. Plan real para producción (681+ obras y múltiples museos)

1. **API paginada y proyección de campos:**
   - Sustituir `GET /api/objects` por `GET /api/objects?museum=&region=&culture=&era=&material=&q=&sort=&page=1&limit=20`.
   - En listados devolver solo los 9 campos que necesita la tarjeta (`id`, `title_es`, `culture`, `region`, `date_label`, `museum`, `image_thumb_400`, `dominant_tone`, `featured`); reservar descripción, procedencia y enlaces completos para `GET /api/objects/:id`.
2. **Compresión y caché HTTP explícito:**
   - Activar `compression` (brotli/gzip) en el API.
   - Enviar `Cache-Control: public, s-maxage=3600, stale-while-revalidate=86400` en listados y `s-maxage=86400` en fichas individuales.
3. **Alternativa sin base de datos en caliente (JSON estático precompilado):**
   - Dado que las colecciones museísticas cambian semanal o mensualmente, generar un índice JSON paginado y particionado por museo/región en tiempo de compilación (o en un job programado hacia CDN/Vercel Blob) elimina los 10–15 s de arranque en frío y reduce la latencia a < 50 ms globales.
4. **Transformación de miniaturas en el borde:**
   - Usar buckets estándar de Wikimedia (`500px` / `330px`) o un proxy de imágenes (`next/image` o Cloudinary `w_400,q_auto,f_auto`) para garantizar WebP/AVIF ≤ 40 KB por tarjeta.
5. **Alojamiento siempre cálido si se conserva backend:**
   - Mantener el frontend en Vercel y migrar el API fuera de un tier gratuito que hiberna (por ejemplo, Cloud Run con `min-instances=1`, Fly.io o Next.js Route Handlers con `use cache`).

---

## 4. Evolución implementada (Bun 1.4+, Offline-First y 3 Vías)

- **Limpieza de dependencias y bundler:** Se eliminaron dependencias de servidor y SDKs innecesarios (`express`, `dotenv`, `autoprefixer`, `esbuild`, `tsx`, `@ui-sdk/core`), el directorio `.aistudio/` (~31 MB) y código muerto; se consolidó **Bun 1.4.5+** con `bun.lock` único (`bun test`, `tsc --noEmit`, `vite build`).
- **Carga Offline-First sin bloqueo de backend:** `CollectionContext` inicializa con los registros verificados de `data/objects.json` (`loading = false` desde el primer frame) y fusiona en segundo plano `/api/artworks` y `/api/collections/readiness` mediante `AbortController` (timeout de 6 s) y proxy Vite (`/api`, `/images`).
- **Imágenes no-Wikimedia (Cloudinary / Birmingham) optimizadas en grilla:** `lib/images.ts` respeta la variante `card` usando `image_thumb_400` en lugar de descargar `image_full` cuando el host no usa Thumbor de Wikimedia.
- **Lupa 2.5× y mapa escalable:** `LookingRoomZoom` calcula coordenadas exactas sobre el rectángulo zoom+pan sin desplazar la lente; `MapPage` aplica agrupación regional cuando el catálogo supera 30 obras.
