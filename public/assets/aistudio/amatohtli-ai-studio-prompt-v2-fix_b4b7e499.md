# AMATOHTLI — AI Studio Prompt v2: FIX THE DOOR, THE MAP, AND THE FLOW

Copy everything below the line into Google AI Studio, **with the v1 project ZIP attached again** (the same ZIP the user just sent you: `amatohtli-27-nov-2026-5-21-55-p-m.zip`).

Do not translate this prompt to Spanish. The app UI itself stays in Spanish.

---

## ROLE AND TASK

You are the same senior front-end engineer who built v1. This is a **correction pass, not a rebuild**.

Patch the existing project in the attached ZIP. Keep everything that already works. Fix only what is listed below, in the files listed below. Do not regenerate the whole app, do not change the dataset, do not change the correct dates, do not invent objects, museums, dates, or images.

User feedback, verbatim in spirit: *"It has several UI errors, the flow needs improving, and it did not surprise me at all. Remember more or less how the flow was in the video. The slide-to-enter at the start is badly made and badly implemented. The map is also very badly made and does not surprise at all."*

Your job in v2 is three things, in this order of priority:
1. **A real, tactile, working slide-to-open door** — not a form control pretending to be one.
2. **A real, recognisable, surprising map** — not hand-drawn blobs.
3. **A flow with scenes and reveals** — the video's structure, translated to a museum expedition — not a flat dashboard with a banner on top.

## WHAT V1 GOT RIGHT — DO NOT BREAK IT

- `data/objects.json`: 19 verified objects, 13 Museum Rietberg + 6 Cleveland Museum of Art, CC0, with corrected Valdivia dating (c. 2300–2000 a. C.), Kuba cup (2025.336) excluded, Amazonía honestly at 0.
- Collection page: square cards, filters, quick view, saves. Detail page: `object-contain` hero, tabs, source links, provenance feed. Timeline: honest era ranges, separate "Fecha desconocida" group.
- Performance: Door first-paint JS 147.1 KB gzip (under the 200 KB budget), lazy interior chunks, 0 console errors, 0 broken images (500 px Wikimedia thumbs, because `/400px-` returns HTTP 400 — **do not revert to 400 px**).
- No login wall, no invented data, Spanish UI.

If a v2 change would break any of the above, do not make that change. Say so in the summary instead.

## AUDIT OF V1 — THE EXACT BUGS YOU MUST FIX (WITH EVIDENCE)

Read these files in the ZIP before you change anything. The bugs are in the code, not in the user's taste.

### Bug 1 — The door is a range input, not a door (`src/routes/DoorPage.tsx`)

- The "slide" is `<input type="range" min={0} max={100}>`. Its thumb is a tiny green dot. The track is almost invisible. That is a form control, not a door handle. A user drags a dot and nothing physical happens.
- The door panels move only `translateX(${sliderValue * 0.22}%)`. At 100% dragged, each panel has moved **22%**. The doors never open visually. The panel transform is capped at 22% by construction.
- The panels are inside a `pointer-events-none absolute inset-0` container, behind a centred plaque card (`z-20`) that covers the middle of the screen. Even if the panels moved, the user would mostly see the plaque, not a door opening.
- There are two competing controls saying the same thing in different words: a slider labelled "Desliza el control hacia la derecha para abrir la vitrina" and a button labelled "Desliza o haz clic para entrar". A button cannot be "desliza". Pick one gesture and make it real.
- The opening animation is a View Transition on the panels (`vt-door-left` / `vt-door-right` in `src/index.css`, 420 ms, ending at `opacity: 0.4`), while the root fades to the next page. The result is a fade, not a door swinging/sliding open with light coming through the crack.
- There is no artwork on the door. The screenshot (`r1-door-desktop.png`) shows two empty beige rectangles with a thin border. No object peeks through, no texture, no light, nothing to be curious about.
- The fill bar is fake: `width: calc(${Math.max(sliderValue, 12)}% - 4px)` — it shows 12% even at 0.

**Fix it as specified in § Door v2 below. Delete the range input entirely.**

### Bug 2 — The map is hand-drawn blobs (`src/routes/MapPage.tsx`)

- The "Americas" is a hand-written SVG, `viewBox="0 0 500 520"`, with four invented polygons. North America is a trapezoid. Mesoamérica is a green blob. The Caribbean is a small pink blob. The Andes are a vertical strip. Amazonía is a dashed grey shape. It is not recognisable as the Americas at first glance.
- Labels are outside the shapes, connected by thin leader lines, and they collide with the shapes: in the screenshot (`r1-map-desktop.png`) "Mesoamérica (8)" overlaps the bottom edge of the green blob, and "Andes (10)" sits far below its strip, detached from it.
- Clicking a region only changes the list on the right. The map itself barely changes (a fill colour). There is no zoom, no pan, no pins, no preview on the map, no journey, no animation.
- There are no object markers. A map of 19 objects with zero dots on it is a diagram, not a map.
- The idea from the challenge annex — a visual link between place of origin and current location (museum) — is missing entirely. No arcs, no lines, no "this object travelled from here to Zürich / Cleveland".
- Amazonía (0 obras) is a dashed grey void and a dead end. Honest, yes — but it reads as a broken region, not as "next expedition".
- The methodological note ("Nota metodológica…") is a long grey box at the top of the page, before the map. It reads like a disclaimer, not like an expedition briefing. Move it, shorten it, do not let it dominate the page.

**Fix it as specified in § Map v2 below. Delete the hand-drawn polygons.**

### Bug 3 — The flow is a flat dashboard, not a story (`src/routes/HomePage.tsx`)

- The first thing on Home is a tour banner: "Guía rápida · Paso 1 de 3 — Busca por cultura, material o museo". A banner at the top is not a tour, and it pushes the hero down. It is the first thing the user sees after the door, and it is the least interesting thing on the page.
- The hero is a split layout: question on the left, featured artwork in a card on the right. The artwork is a card, not a full-bleed image. The question is a heading, not a moment.
- Below it: a stats strip (19 / 2 / 100%), then three generic route cards ("01. Entra por el mapa", "02. Recorre los horizontes", "03. Estándar para museos") that look like a footer, not like a choice.
- Then "Destacadas" and "Novedades" are two identical 4-card grids, one after the other. There is no scene change, no reveal, no progression, no reason to scroll. Every screen after the door looks like the same admin template with a different title.
- Nothing is unlocked, stamped, collected, or revealed. The user never feels they have *entered* somewhere.

**Fix it as specified in § Flow v2 below. The video is the model — see the translation table.**

## THE VIDEO FLOW — WHAT TO COPY (STRUCTURE, NOT THEME)

The reference video is the "Clínica Plastik Fantastik" murder-mystery dinner site. Do NOT copy its theme (no murder, no clinic, no pink/green palette, no price/booking funnel). Copy its **mechanics**, translated to Amatohtli:

| Video mechanic | Amatohtli translation (build this) |
|---|---|
| A closed door, "slide to enter", one gesture | The door (§ Door v2): a real drag, a crack of light, the hero artwork visible through the gap |
| Magazine-style character covers, one per person, full-bleed, editorial type | **Expedition routes as magazine covers** (§ Flow v2, Act 1): one full-bleed cover per route, real artwork, big serif title, era + count + "Empezar esta ruta" |
| The menu presented as a medical prescription | **The object detail presented as an "expediente"** — already in v1, keep it, but make the reveal feel like opening a file: stamp, seal, "Expediente nº …" |
| Crime-scene tape as a section divider | **Archival tape divider**: a repeating strip "ARCHIVO ABIERTO · 681 OBRAS · 2 MUSEOS · ACCESO LIBRE ·" in small caps, slightly rotated, used once between the routes and the timeline — not on every section |
| "How the evening works" in 3 steps | **"Cómo funciona la expedición" in 3 scenes** (§ Flow v2, Act 2): horizontal scenes with big numbers 01 / 02 / 03, not a banner, not a bullet list |
| A detective kit (the tools you get) | **The explorer's kit**: search (`/`), map, saved collection ("Mi colección"), and the guide — presented as four tools in a kit strip, each with one line explaining when to use it |
| Booking card with a countdown | **The passport / progress card**: "Expedición: X de 4 regiones · Y de 19 obras vistas" with stamps collected as the user visits regions and opens objects — this is the only "progress" element, and it lives in the header area of Collection/Detail, not as a popup |

If you cannot say which video mechanic a new element translates, do not add that element.

## DOOR v2 — EXACT SPECIFICATION (THE HIGHEST PRIORITY)

Replace `src/routes/DoorPage.tsx` entirely. Also update `src/index.css` (door transition) and `lib/view-transition.ts` only if needed for the new animation. Do not keep any part of the old slider.

### What the door IS
- A full-screen double door, edge to edge, no centred plaque card covering the middle. The title AMATOHTLI and the one-line promise sit **on** the doors (left half / right half), in large serif type, so that when the doors part, the title splits apart with them. That is the moment.
- Behind the doors is the Home hero: the featured Maya panel, full-bleed, slightly darkened, with the question "¿Qué quieres descubrir hoy?" visible through the crack as it widens. The user must see the destination *before* they arrive.
- A vertical seam of light runs down the centre. As the doors open, the light widens into the hero image. This is the surprise. No fade to black, no fade to white.

### The gesture — Pointer Events, NOT a range input
- **Delete `<input type="range">`.** Do not use a slider, a checkbox, a button labelled "desliza", or any form control as the door handle.
- The handle is a single large circular grip, 64–72 px diameter, centred on the seam, with a grip icon (two horizontal lines / a door handle), a visible ring, and a label under it: "Arrastra para abrir". It must be obviously draggable at first glance, on desktop and on mobile.
- Implement with Pointer Events on the grip (and on the door seam area): `pointerdown` → `setPointerCapture`, `pointermove` → update progress, `pointerup` / `pointercancel` → decide snap. `touch-action: none` on the drag area so the page does not scroll while dragging. This must work with mouse, touch, and pen.
- Progress is **1:1**: `progress = clamp(dragDistancePx / doorHalfWidthPx, 0, 1)`. Left panel: `translateX(-progress * 100%)`. Right panel: `translateX(+progress * 100%)`. At 50% dragged, the gap is 50% of the screen width and the hero is 50% visible. At 0%, closed. At 100%, gone. There is no `* 0.22` factor, no fake fill, no minimum 12%.
- The drag must feel physical: while dragging, panels follow the pointer with **no transition** (immediate, `transition: none`); on release, animate with a spring / `cubic-bezier(0.2, 0, 0, 1)`, 450–600 ms.
- Snap rules, exact: release with `progress >= 0.65` **or** flick velocity `> 0.5 px/ms` in the opening direction → animate to 100% and navigate to `/home`. Release with `progress < 0.35` and slow velocity → spring back to 0% (closed). Between 0.35 and 0.65 with slow velocity → animate to the nearer end. Never leave the door half-open after release.
- While dragging, show a live hint that changes with progress: 0–30% "Sigue arrastrando…", 30–65% "Ya se ve la sala…", >65% "¡Suelta para entrar!". The hint is small text under the grip, not a modal.
- The doors must also open on **click on the grip** (a click without drag animates to 100% and enters) and on **keyboard**: focus the grip (it is a `role="slider"` with `aria-valuenow` = progress %, `aria-label="Arrastra para abrir la puerta del museo"`), `ArrowRight` / `ArrowUp` increases progress by 15% per press, `Enter` opens fully. `Escape` does nothing on the door (there is nowhere to go back to).
- `Saltar` stays, top right, small, and it must work instantly. `?autostart=1` stays.
- Reduced motion (`prefers-reduced-motion: reduce`): no drag animation is required — show a single button "Entrar a Amatohtli" that plays a simple 600 ms crossfade to Home. Do not show a broken drag handle in this mode.

### What must NOT happen
- No range input, no tiny dot thumb, no fake progress fill, no button that says "Desliza o haz clic", no plaque card in the middle, no empty beige rectangles, no fade-only transition, no door that moves 22%.

### Door acceptance tests (run all of them, report pass/fail)
- [ ] Drag the grip to 50% and hold: the gap is ~50% of the viewport width and the hero image is visible through it.
- [ ] Release at 20%: the doors spring back to fully closed.
- [ ] Release at 80% (or flick fast): the doors animate to fully open and the app navigates to `/home`.
- [ ] Click the grip without dragging: the doors open and navigate.
- [ ] Keyboard only: Tab to the grip, press ArrowRight 5 times, press Enter: the doors open.
- [ ] Mobile 390 px wide: the grip is ≥64 px, draggable with one finger, page does not scroll while dragging.
- [ ] Reduced motion on: a single "Entrar" button appears, no drag handle, one crossfade to Home.

## MAP v2 — EXACT SPECIFICATION

Replace `src/routes/MapPage.tsx` entirely. Add a new data file, e.g. `src/routes/map-data.ts`, for the geography. Do not keep the hand-drawn polygons.

### Geography — it must be recognisable
- The coastline must be a **real, simplified outline of the Americas**, not invented polygons. Use a simplified Natural Earth / `world-atlas` land outline (or an equivalent simplified GeoJSON you embed as a static file), projected to fit the panel. The Yucatán peninsula, the Central American isthmus, the Caribbean islands, the west coast of South America, the Amazon basin, and the taper to Patagonia must all be recognisable at first glance.
- If you cannot embed a real coastline in this environment, use a traced, geographically faithful SVG path (with the features above) and **say so in the summary** — but do not ship the v1 blobs again. A slightly simplified real coast is acceptable; an invented blob is not.
- Regions are **overlays on the real coast**, not the coast itself: Mesoamérica, Caribe, Andes, Amazonía as translucent fills with accurate-ish boundaries, each with its badge **inside** the region (name + count, e.g. "Mesoamérica · 8"), never outside with a leader line, never overlapping a shape edge.
- The methodological note shrinks to one line under the map title: "Lugar de origen (región), no coordenadas de hallazgo. Los museos rara vez publican el sitio exacto." The long grey box goes away.

### Pins, arcs, and the journey
- **One pin per object (19 pins)**, placed at its region's anchor point, jittered slightly so pins in the same region do not stack exactly. A pin is a 28–32 px dot with the museum colour (Rietberg = green, Cleveland = terracotta) and a white ring. Hover / focus on a pin shows a small tooltip with the object's 80 px thumbnail, Spanish title, and culture. Clicking a pin opens the existing QuickView drawer. Keyboard: pins are focusable buttons in DOM order, `Enter` opens QuickView.
- **Origin → museum arcs:** two museum markers sit outside the map, top-right, labelled "Museum Rietberg, Zúrich" and "Cleveland Museum of Art". From each selected region, draw curved SVG arcs (dashed, animated `stroke-dashoffset` on selection, 600 ms) from the region to each museum that holds objects from that region. This is the annex idea made visible: the object travelled from here to there. When no region is selected, show all arcs faintly (opacity 0.25).
- **Zoom and pan:** clicking a region zooms the map to that region (`transform: scale(1.6)` centred on the region, 500 ms, `transform-origin` set to the region centre), with a "Volver al mapa completo" button appearing. Also `+` / `−` buttons and wheel zoom (scale 1–2.5), and drag-to-pan when zoomed. On mobile the map is full-width, the region list goes below it, pins are ≥44 px touch targets.
- The right-hand region list stays, but it is now **secondary**: selecting a region in the list must also zoom the map and highlight the region and its pins. Selecting on the map must also highlight the list item. They are one state, not two.
- Amazonía (0 obras): dashed outline with a light hatch pattern, badge "0 obras verificadas", and a real action: "Próxima expedición — ¿Qué museo debería publicar sus datos? Ver Para los museos →" linking to `/museums`. It is an invitation, not a void. Do not invent an Amazonian object.

### Map acceptance tests
- [ ] At first glance the shape is recognisably the Americas (Yucatán, isthmus, Caribbean, Andes coast, Patagonia taper all visible).
- [ ] All 19 pins are on the map; hovering one shows its thumbnail + title; clicking one opens QuickView.
- [ ] Clicking Mesoamérica zooms to Mesoamérica, draws arcs to Zürich and Cleveland, and highlights the list item.
- [ ] "Volver al mapa completo" returns to scale 1.
- [ ] Amazonía shows 0, a hatch, and a link to `/museums` — no invented object, no dead end.
- [ ] Mobile 390 px: map full-width, pins tappable, list below, no horizontal overflow.

## FLOW v2 — EXACT SPECIFICATION (HOME)

Rewrite `src/routes/HomePage.tsx`. Keep the search, the chips, the featured artwork data, and the `OnboardingTour` component — but change where and how they appear.

### New Home order (top to bottom, no exceptions)
1. **Full-bleed hero, not a split card.** The featured artwork (Maya panel) is full-bleed across the whole hero (minimum 70 vh on desktop, 60 vh on mobile), with a dark gradient at the bottom. The question "¿Qué quieres descubrir hoy?" sits **on** the image in large serif type, with the one-line promise under it, then the search field (white, full-width, max 640 px), then the chips. No stats strip at the top. No tour banner at the top.
2. **The tour becomes contextual, not a banner.** Delete the top "Guía rápida · Paso 1 de 3" banner. The 3-step tour appears as small tooltips anchored to the real controls (search → map → save), only on first visit, dismissible with one "Omitir", never blocking the hero.
3. **Act 1 — Elige tu expedición (magazine covers).** Three full-bleed route covers in a row (stacked on mobile), each a real artwork from `data/objects.json`, each with editorial type: big serif route name, era, count, and one line. The routes are:
   - **Ruta Maya** — Panel con mujer noble maya (Cleveland), "Mesoamérica · c. 750–850 · 8 obras" → filters to Maya / Mesoamérica.
   - **Ruta Andina** — Figura Valdivia (Rietberg), "Andes · 2300 a. C.–1533 · 10 obras" → filters to Andes.
   - **Ruta del Oro y el Textil** — Tejido con motivos animales / orfebrería (Rietberg + Cleveland), "Oro, hueso y textil · 2 museos" → filters to material Oro y metalurgia + Textil.
   Each cover zooms slightly on hover (`scale 1.03`, 300 ms), has a "Empezar esta ruta →" button, and navigates to `/map` or `/collection` with the filter already applied. Do not invent a route, a count, or an artwork — use the real counts from the data.
4. **Archival tape divider (once).** Between the routes and the next section, one repeating strip: "ARCHIVO ABIERTO · 681 OBRAS · 2 MUSEOS · ACCESO LIBRE ·" in small caps, slightly rotated (-1deg), ochre on dark green. Use it once on Home. Do not put it on every page.
5. **Act 2 — Cómo funciona la expedición (3 scenes).** A horizontal scroll-snap row of three scenes, each a numbered card (01 / 02 / 03) with a small image and one sentence:
   - 01 Elige tu ruta — "Tres expediciones, tres miradas sobre América."
   - 02 Sigue el mapa — "Del lugar de origen al museo que hoy la conserva."
   - 03 Abre el expediente — "Cada pieza con su historia, su fecha real y su enlace al catálogo."
   This replaces the three generic route cards in v1. It is a scene, not a footer.
6. **The explorer's kit (one strip, not a page).** Four tools in a row: Buscar (`/`), Mapa, Mi colección (guardadas), Guía ("No lo sé a partir de estos datos"). One line each, with its icon. This is the video's detective kit, translated. Keep it to one strip.
7. **Destacadas (keep, but only once).** One grid of featured works, 4 cards, as in v1. Delete the second identical grid ("Novedades de la colección armonizada") — it added nothing and made the page feel endless.
8. **Passport / progress (subtle, persistent).** Add a small progress element (new component, e.g. `src/components/Passport.tsx`, localStorage, same store as saves): "Expedición: X de 4 regiones visitadas · Y de 19 obras vistas". Visiting a region (clicking it on the map) stamps that region; opening an object detail stamps that object. Show it as a small card in the Collection header and on the Detail page ("Sello: Mesoamérica ✓ · Obra 5 de 19"), with a stamp animation (a rotated bordered "SELLO" mark appearing, 300 ms) the first time a region/object is stamped. No popup, no confetti, no gamification noise. When the user has visited all 4 regions, show one line: "Expedición completa en esta muestra — la próxima, con más museos." Do not block anything behind progress.

### What NOT to change on Home
- Do not change the search behaviour, the chips' destinations, or the featured artwork.
- Do not add a login, a price, a booking, or a countdown timer.
- Do not add a second "Novedades" grid, a stats dashboard, or a tour banner.

## FILES TO CHANGE — AND FILES NOT TO TOUCH

Change only:
- `src/routes/DoorPage.tsx` (rewrite)
- `src/routes/MapPage.tsx` (rewrite)
- `src/routes/HomePage.tsx` (rewrite)
- `src/index.css` (door + map + tape + stamp animations only)
- `lib/view-transition.ts` (only if the new door needs it)
- New: `src/routes/map-data.ts` (real coastline + region anchors + pins), `src/components/ExpeditionRoutes.tsx` (the three covers), `src/components/Passport.tsx` (stamps/progress), and any small CSS they need.
- `src/App.tsx` only if a new route or lazy import is genuinely needed.

Do NOT touch:
- `data/objects.json`, `data/NOTES.md` (no data changes, no new objects, no date changes)
- `src/routes/CollectionPage.tsx`, `src/routes/ObjectDetailPage.tsx` (except wiring the Passport stamp on open — one hook call, no redesign), `src/routes/TimelinePage.tsx`, `src/routes/GamesPage.tsx`, `src/routes/MuseumsPage.tsx`
- `PERFORMANCE.md`, `NEXTJS-MAPPING.md` (update the performance numbers only if they actually changed, and say what changed)

## VERIFICATION — PROVE IT WITH SCREENSHOTS AND TESTS

Before you say "done":
1. Run `npm run build` (or the AI Studio equivalent) and fix every error. Run the existing tests (`lib/collection.test.ts`, 9/9 in v1) — they must still pass.
2. Take **new** screenshots, named `r2-door-desktop.png`, `r2-door-mid-drag.png` (grip held at ~50%, gap visible), `r2-map-desktop.png`, `r2-map-zoomed.png`, `r2-home-desktop.png`, at 1440×900, and `r2-door-mobile.png`, `r2-map-mobile.png` at 390×844. Put them in the same `.aistudio/artifacts/brain/<id>/.tempmediaStorage/` folder as the v1 screenshots, so the user can compare r1 vs r2 side by side. **Do not reuse the v1 screenshots.**
3. Run every acceptance test in § Door v2 and § Map v2, and report pass/fail for each one by name. If a test fails, fix it — do not report it as "known limitation".
4. Check: 0 console errors, 0 broken images, 0 px horizontal overflow at 1440×900 and 390×844, keyboard-only walkthrough of Door → Home → Map → Collection → Detail still passes, `prefers-reduced-motion` still respected.

## OUTPUT

- The patched project as a ZIP (same format as v1), with the new `r2-*` screenshots inside it.
- A short summary in English, in this exact shape:
  1. **What changed in v2** (Door / Map / Flow, one paragraph each, with the file names).
  2. **The door, in one paragraph**: how the drag works now, with the snap thresholds and the keyboard alternative.
  3. **The map, in one paragraph**: where the coastline came from, how many pins, how the arcs and zoom work.
  4. **The flow, in one paragraph**: the acts in order, and which video mechanic each one translates.
  5. **Acceptance tests**: the full checklist with pass/fail per item (do not summarise as "all passed" — list them).
  6. **What you deliberately did NOT change** (data, Collection, Detail, Timeline) and why.
  7. **Measured performance**: Door first-paint JS/CSS gzip, and whether the numbers moved vs v1 (147.1 KB JS / 9.7 KB CSS).
- Do not add a login, a price, a shopping cart, a countdown, or any invented object, museum, date, or coastline feature. If a geographic fact is uncertain, simplify the coast — do not invent a coastline.
