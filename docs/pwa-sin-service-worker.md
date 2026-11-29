# App instalable sin service worker (T-067)

**Qué hay:** `public/manifest.webmanifest` (nombre, `theme_color` obsidiana `#141413`, `background_color` papel `#F7F6F2`, iconos 192/512/maskable en `public/icons/`, atajos a Atlas, Colección y Museos) enlazado desde `index.html`. Sirve para «Añadir a la pantalla de inicio» y abre en `/home` a pantalla completa.

**Qué NO hay, a propósito:** ningún service worker (`public/sw.js` de Anghelo, f54e985, no se trajo) y ningún `navigator.serviceWorker.register`.

**Por qué:** un service worker con caché del «app shell» puede dejar a un visitante con una versión vieja del sitio justo el día de la entrega, cuando se redespliega varias veces. Sin él, cada visita pide el HTML y los chunks nuevos al servidor. El costo es que la app instalada no abre sin conexión; el catálogo ya cae a la muestra curada embebida si la API no responde (ver `CollectionContext`), pero el shell sí necesita red.

**Cómo se reactiva después de la entrega:** añadir un `sw.js` con versión en el nombre de la caché, `skipWaiting` + `clients.claim`, estrategia «red primero» para `index.html`, y registrarlo en `src/main.tsx`. Hasta entonces, el manifiesto no depende de nada más.
