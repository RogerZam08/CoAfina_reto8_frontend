# Rendimiento de Amatohtli — Diagnóstico, Demo y Plan de Producción (`PERFORMANCE.md`)

## 1. Qué hacía lenta la versión anterior (hechos medidos)

- **Descarga monolítica:** `GET /api/objects` entregaba los 681 objetos completos en un solo JSON de **760 KB** sin paginación, sin compresión gzip/brotli y sin cabecera `Cache-Control`.
- **Arranque en frío del servidor:** el backend en Render (plan gratuito) tardaba **10–15 s** en despertar antes de responder el primer byte, bloqueando toda la interfaz.
- **Miniaturas sobredimensionadas:** tarjetas de ~200 px descargaban imágenes de **960 px (260–380 KB cada una)**.
- **El frontend nunca fue el cuello de botella:** Vercel servía HTML estático en 459 bytes con `cache HIT`.

---

## 2. Cómo lo resuelve esta demo

1. **Puerta estática sin red (`/`):** `DoorPage` no importa `data/objects.json`, `AppShell` ni `@ui-sdk/react`, y no dispara peticiones API. Las rutas secundarias, `CommandPalette`, `QuickViewDrawer` y `data/objects.json` (**34.2 KB sin comprimir / 5.5 KB gzip**) se cargan de forma diferida al entrar en el museo.
2. **Presupuesto de bundle medido (`vite build`, v9 vs v8 vs v7 vs v6 vs v5):**
   - **Entrada inicial en `/` (Puerta «Sala oscura» `#141413` sin tarjeta de título + Valdivia `2025.614` + Maya `1962.32` + Damasco vivo SVG `240×240` al 15% + 6 figuras artesanales `72–96 px` en banda media con ciclo de marcha real de 2 cuadros):**
     - **v9 (final):** `index` **165.30 KB JS gzip** (`559.42 KB` raw; +2.36 KB frente a v8 `162.94 KB`; **34.70 KB por debajo del techo de 200 KB**) y **17.77 KB CSS gzip** (`104.18 KB` raw; +0.87 KB frente a v8 `16.90 KB` por el ciclo de marcha de 2 cuadros a `500 ms` / `650 ms`, los corredores laterales, el bucle LTR del pie y el pulso único `600 ms` de Geografía). Tiempo de compilación `vite build`: **792 ms**.
     - **v8 (referencia):** `index` **162.94 KB JS gzip** y **16.90 KB CSS gzip** (`803 ms`).
     - **v7 (referencia):** `index` **158.09 KB JS gzip** y **16.22 KB CSS gzip** (`777 ms`).
     - **v6 (referencia):** `index` **157.11 KB JS gzip** y **15.69 KB CSS gzip**.
     - **v5 (referencia):** `index` **154.47 KB JS gzip** y **15.10 KB CSS gzip**.
     - `motion/react`, `@ui-sdk` (`popup` **36.47 KB** + `sheet` **12.90 KB** gzip) y `data/objects.json` (**5.50 KB gzip**) **siguen sin descargarse en `/`**; `LivingDamask.tsx` y `DoorExpeditionThread.tsx` no importan `motion/react` ni ninguna imagen externa.
   - **Coste medido de los módulos reconstruidos en v9:**
     - `lib/guardian-game.ts` (motor de tablero ajedrez/shogi 6×5 «El tablero del archivo», torre/alfil/caballo, captura shogi con reclutamiento azul y Relevo Shogi, 0 reloj / 0 halos): **3.83 KB gzip** (`10.41 KB` minificados).
     - `lib/explorer-game.ts` (flujo geográfico de un solo viaje con anclaje directo en origen y pulso único de museos): **2.99 KB gzip** (`7.08 KB` minificados).
     - `ExpeditionThread.tsx` (cinta senoidal sin botón + hilo vertical bermellón grueso de **8 px** con punta bermellón de **8 px** y collarín de papel): **6.33 KB gzip** (`17.59 KB` minificados).
     - `GamesPage` (tablero 6×5 + minimapa de referencia + Geografía de un solo viaje con teclado completo): **14.04 KB gzip** (`63.46 KB` minificados).
     - `TimelinePage` (barra fija única sin `<input type="range">` + hilo bermellón 8 px junto al contenido + dibujos de época de **64 px** + boom 300 ms): **5.64 KB gzip** (`18.20 KB` minificados; −0.08 KB frente a v8).
     - `AppShell` (con `SiteFooter` vivo de 19 figuras artesanales `40–56 px` en procesión izquierda→derecha de `36 s` con dos ritmos `500/650 ms`): **6.13 KB gzip** (`22.26 KB` minificados).
     - **Otros chunks diferidos en v9:** `ObjectDetailPage` **14.89 KB gzip**, `MapPage` **13.04 KB gzip**, `HomePage` **11.37 KB gzip**, `CollectionPage` **9.23 KB gzip**, `MuseumsPage` **8.23 KB gzip**, `ColophonPage` **4.11 KB gzip**, `Passport` **1.89 KB gzip**, `JurorModeBar` **1.77 KB gzip**.
   - **Sin librerías pesadas añadidas:** 0 KB de Three.js, GSAP, Lenis, Rive, Lottie o WebXR; **0 paquetes npm añadidos**.
   - **Verificación en Chromium local (`http://localhost:3000`, v9):** **0 errores de consola**, **0 errores de página**, **0 px de desbordamiento horizontal** en escritorio (`1440×900`) y móvil (`390×844`) en `/`, `/home`, `/games`, `/timeline`, `/colofon`, `/map`, `/collection`, `/object/cleveland-1962-32` y `/para-museos`. Puerta lista en **771–982 ms**, arrastre→opciones clicables en **604 ms** (≤ 1.2 s), damasco `240×240` al **15%** con **6 figuras artesanales (`72–96 px`)** (4 visibles en corredores laterales en banda media con puerta cerrada + 2 centrales), pie de página vivo = **272 px** en escritorio (≤ 320 px) con 19 figuras (`40–56 px`, dos ritmos `500/650 ms`, bucle LTR `36 s` con mitades exactas `1390 px = 1390 px`), Guardián 6×5 (30 casillas, 4 números HUD, 0 halos/`✋`, primer rescate en **210 ms**, reclutamiento shogi azul jugable en Ronda 2, partida estratégica `19/19` ganada en ≤ 12 rondas), Geografía de un solo viaje (regiones `48 px`, museos **`64 px`**, anclaje directo en origen sin prompt duplicado, recorrido 100% teclado aprobado), Línea de tiempo con **0** `<input type="range">` / **0** `timeline-range`, hilo bermellón **8 px** + punta **8 px** sincronizado **1:1** (`0%=0%`, `50%=50%`, `100%=100%`), dibujos de **64 px**, y **38/38 pruebas unitarias** aprobadas (`lib/*.test.ts`).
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
