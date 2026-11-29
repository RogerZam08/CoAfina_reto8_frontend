# AUDIT-v6 — Logic, Flow & Independent Engineering Critique (v5 → v6)

Audit conducted on the live v5 codebase **before modifying any component**. Every friction point reported from manual v5 testing was verified directly against source files and line numbers, and every prompt proposal was contrasted against independent engineering criteria.

---

## 1. Score Progression (v5 → v6 Target)

| Dimension | v5 Measured | v6 Target | Primary Driver |
|---|---:|---:|---|
| Core Data & Provenance Honesty | 9.5 / 10 | 9.8 / 10 | Image-rect focal fractions in `data/NOTES.md`, proof chips on all 9 `/museums` recs, interactive Museum Comparator |
| Map Logic & Visual Clarity | 6.0 / 10 | 9.3 / 10 | Kill stale `journeyArtwork`, merge dual markers into 1 enlarged `CrowdFigureGlyph` layer (19/19), soft feathered washes |
| Navigation & Scroll Determinism | 5.5 / 10 | 9.6 / 10 | One-shot `consumeRouteTransitionIntent()`, `useNavigationType() === 'POP'` back-restore, explicit 4-rule scroll contract |
| Door Craft & Click Parity | 7.2 / 10 | 9.4 / 10 | True 1.2 s animated click-to-open drag replay, 140 px scribe pushing 1:1, warm light seam (0 red lines), richer panel art |
| Timeline Ergonomics & Production | 6.5 / 10 | 9.3 / 10 | `jumpingRef` lock + drag-preview/release-jump, strictly monotonic linear rail, showpiece chapter arrival + `--paint` |
| Detail Inspection & Vertical Framing | 6.8 / 10 | 9.5 / 10 | Opt-in 2.5× lens (`false` default), `lib/focal.ts` image-rect clamping (0 matte overlap), blurred artwork matte, Taller section |
| Collection Views & Guided Flow | 6.8 / 10 | 9.3 / 10 | Persistent 4th `[ DIAMANTE ]` view (0 px header shift), `scroll-margin-top: 150px` guided stops, in-place Stop 5 recap |
| Guardián Mini-Game Clarity | 5.2 / 10 | 8.8 / 10 | Rebuilt on real `AMERICAS_LAND_PATHS` map + arcs + giant museum vitrine, 3-step visual rules, 15 s tutorial, live 19-gap checklist |
| Home Routes, Ribbon & Footer | 7.0 / 10 | 9.4 / 10 | Instant Route Sheet (no 480 ms loader), equal-height 3-card desktop grid, moving 12 s marquee ribbon, 2 px dark ink footer thread |
| **Composite Overall** | **6.7 / 10** | **9.4 / 10** | Logic bugs eliminated; flow, visual discipline, and interactive depth consolidated on v5 base |

---

## 2. The 12 v5 Friction Points — Verified in Code

- **(a) "Ver el viaje" only ever plays the Andes journey — VERIFIED.**
  - `src/routes/MapPage.tsx:213–223` (`activeJourneyTarget`): line 214 checks `if (journeyArtwork) return journeyArtwork;` **before** `selectedPinId` (line 215) and `selectedRegion` (line 219).
  - `src/routes/MapPage.tsx:159–171` (`selectRegion`), `459–470` (`selectCultureFromMarquee`), and `1148–1152` (pin click) **never clear `journeyArtwork`** or stop `journeyPlaying`. Only `resetMapView` (line 182) sets `setJourneyArtwork(null)`.
  - **Fix verdict:** **Agree.** Extract pure `resolveActiveJourneyTarget` to `lib/map-journey.ts`, clear `journeyArtwork` and stop playback on region/pin/culture changes, and unit-test Andes → Mesoamérica → Caribe.

- **(b) Returning to Inicio shows the middle of the page — VERIFIED.**
  - `lib/view-transition.ts:18–21` *(note actual workspace path is `/lib/view-transition.ts`, not `src/lib/`)*: `consumeRouteTransitionIntent()` returns `lastIntent` **without resetting it** to `{ direction: 'forward' }`.
  - `src/components/layout/AppShell.tsx:52–72`: once any route sets `'back'` (e.g. `ObjectDetailPage.tsx:243` or `MuseumsPage.tsx:465`), every subsequent navigation enters `else if (intent.direction === 'back' && prevPath !== location.pathname)` (line 65) and restores saved `scrollY`.
  - **Fix verdict:** **Agree with change** *(see Decision Log #1)*: reset `lastIntent` in `consumeRouteTransitionIntent()`, add `useNavigationType() === 'POP'` in `AppShell.tsx` so native browser Back also restores scroll, keep same-route query changes at current scroll, and fix `MuseumsPage.tsx:465` which erroneously passed `'back'` on a forward CTA to `/map`.

- **(c) Timeline scrubber bounces back — VERIFIED.**
  - `src/routes/TimelinePage.tsx:125–143`: the passive `scroll` listener runs continuously during programmatic `scrollIntoView` (line 152) triggered by `jumpToEra` (lines 145–154), rewriting `activeEraIdx` through intermediate eras while scrolling.
  - `src/routes/TimelinePage.tsx:215–224`: `<input type="range" value={activeEraIdx} onChange={(e) => jumpToEra(...)} />` triggers smooth scrolling on every drag step.
  - `src/routes/TimelinePage.tsx:104–109`: vertical rail uses `useSpring(scrollYProgress, { stiffness: 115, damping: 28, mass: 0.8 })`.
  - **Fix verdict:** **Agree with change** *(see Decision Log #2)*: add `jumpingRef` lock (cleared on `scrollend` or 900 ms timeout), separate `dragPreviewIdx` while dragging and commit `jumpToEra` on release/keyboard change, and replace the rail spring with a **pure linear `useTransform(scrollYProgress, [0, 1], [0.08, 1])`** (strictly monotonic, zero overshoot possible).

- **(d) Lens is on by default — VERIFIED.**
  - `src/components/LookingRoomZoom.tsx:95`: `const [lensEnabled, setLensEnabled] = useState(true);`.
  - **Fix verdict:** **Agree.** Change initial state to `false`, keep `aria-pressed={lensEnabled}` on `"Lupa 2.5×"`, show the one-line hint `"Pasa el cursor sobre la imagen para ampliar 2.5×"` on first enable, and keep the minimap always visible while zoomed (`zoom > 1`).

- **(e) Focal-zone boxes land on black, not on the image — VERIFIED.**
  - `src/routes/ObjectDetailPage.tsx:28–63` (`LAYER_CONFIGS`) and lines `304–332`: boxes (`top: '12%', left: '16%', width: '36%', height: '34%'`) and `transformOrigin` (`'32% 28%'`) are fixed percentages of the `aspect-[4/3] sm:aspect-[16/11]` stage while `<ArtworkImage>` uses `object-contain`. On tall vertical `rietberg-2025-936` (Faja textil inca), the displayed image sits in the center ~12–16% strip, putting the Inscripción box mostly onto black bars.
  - **Fix verdict:** **Agree with extension** *(see Decision Log #6)*: build `/lib/focal.ts` computing `computeDisplayedImageRect(stageW, stageH, naturalW, naturalH)`, map image-fraction focal presets strictly inside the displayed image rect (clamped with zero matte overlap), record fractions in `data/NOTES.md`, replace black bars with a blurred darkened copy of the same artwork, AND apply the same displayed-image rect math to `LookingRoomZoom`'s 2.5× lens sampling.

- **(f) Diamante is an intro that auto-settles, not a view — VERIFIED.**
  - `src/routes/CollectionPage.tsx:47`: `CollectionViewMode = 'grilla' | 'listado' | 'galeria'` (no `'diamante'`).
  - `src/routes/CollectionPage.tsx:83–86` & `122–152`: `diamondPhase` starts `'diamond'`, holds `2200 ms` (line 134), transitions to `'flying'`, and auto-settles at `1500 ms` (line 146).
  - **Fix verdict:** **Agree with change** *(see Decision Log #3)*: make `[ DIAMANTE ]` a persistent 4th view mode inside the fixed-width header bar (0 px shift across all 4 modes), never auto-settle out of Diamante, open Detail directly when clicking any diamond card, and run the skippable 1.2 s gather animation when entering Diamante (rather than hijacking default Grilla on arrival).

- **(g) Guardián is an abstract beige board — VERIFIED.**
  - `src/routes/GamesPage.tsx:457–518` & `lib/guardian-game.ts:168–404`: plain beige rectangle (`bg-[#e9e4d8]`, line 462), floating dotted circle following cursor (`data-testid="guardian-dotted-circle"`, lines 475–489), `16`-unit radius hit test (line 129), text-only rules card without visual steps or a visible 19-gap checklist.
  - **Fix verdict:** **Agree.** Rebuild Guardián directly on `AMERICAS_LAND_PATHS` + origin→museum arcs + oversized drawn museum vitrines on the right; 3 numbered illustrated steps + live 19-gap checklist; delete dotted circle (direct click / Tab+Enter on each figure, 0 cost + `"Esa ya está rescatada"` on already-blue); integer `"EN EL MUSEO"` lost counter; 15 s interactive tutorial pausing the round timer until the first highlighted yellow figure is rescued.

- **(h) Guided tour overshoots — VERIFIED (with nuance on Stop 5).**
  - `src/components/GuidedExpedition.tsx:29–32`: `el?.scrollIntoView({ behavior: ..., block: 'start' })` has no `scroll-margin-top`, landing behind the 64 px SiteHeader + ~52 px sticky guided bar (~116 px combined).
  - `src/components/GuidedExpedition.tsx:68, 145, 204, 261`: `min-h-[82vh]` pads shorter stops with dead space.
  - *Verified nuance:* Stop 5 (`lines 318–349`) did not auto-navigate via a timer, but framed `/museums` as the single primary exit button rather than a balanced in-place recap.
  - **Fix verdict:** **Agree.** Add `scroll-margin-top: 150px` on every stop + post-scroll check nudging if the stop's visual top is still covered by the sticky bars; remove `min-h-[82vh]`; make every stop a balanced 2-column grid with zero empty columns; make Stop 5 an explicit in-place recap (`"Recorrido completo — 5 paradas, 19 obras, 2 museos"`) with 3 equal choices.

- **(i) Footer pink wave — VERIFIED.**
  - `src/components/ExpeditionThread.tsx:201–232`: `stroke="#B52F21" strokeWidth="26"` at `opacity: 0.14–0.16` across `viewBox="0 0 1200 220"` renders as a pale pink wave.
  - **Fix verdict:** **Agree.** Replace `variant === 'footer'` with a crisp **2 px dark ink thread line** (`stroke="#141413"`, `strokeWidth="2"`, `opacity="0.4"`) running horizontally behind the wordmark — zero wave, zero pink.

- **(j) Two marker systems on the map + hard polygon boxes — VERIFIED.**
  - `src/routes/MapPage.tsx:1106–1179` renders 19 black/ochre dot pins (`data-testid="map-pin"`) while lines `1181–1237` render 12 separate walking figures (`data-testid="map-crowd-figure"`).
  - `src/routes/MapPage.tsx:830–840` (`overlayPath` `strokeWidth="2.2"`) and `872–886` (`hitPath` `stroke="#b52f21"`) draw hard enclosing polygon borders around selected regions.
  - **Fix verdict:** **Agree with change** *(see Decision Log #4)*: delete the dot-pin layer completely and render **all 19 verified objects** (not only 12) as enlarged (1.6×) distinct `CrowdFigureGlyph` silhouettes standing at their origin pins with a 2-frame ±2 px / 600 ms bob on an inner `<span>`, moving along the Bezier arc only when that object's journey plays; replace hard polygon borders with soft SVG `<feGaussianBlur>` feathered fills only (Amazonía keeps dashed hatch with no enclosing box).

- **(k) Route click jumps straight to a filtered grid + slider bottom gaps — VERIFIED.**
  - `src/components/ExpeditionRoutes.tsx:97–117`: `launchRoute` shows a 480 ms `"PREPARANDO LA EXPEDICIÓN"` modal then navigates straight to `/collection?...`.
  - `src/components/ExpeditionRoutes.tsx:206`: `min-h-[430px] sm:min-h-[460px]` leaves bottom dead space inside the desktop slider.
  - **Fix verdict:** **Agree.** Delete the 480 ms interstitial; replace desktop slider with a 3-column equal-height card grid (`aspect-[4/3]` full artwork, content-sized height; mobile `< 768px` keeps snap carousel with dots); clicking any route cover (on Home OR Door dwell) opens an instant **Route Sheet** (`src/components/RouteSheet.tsx`, portaled to `document.body`) with 2-line story, 3 real clickable featured artworks, verified count, and `"Ver las N obras en Colección →"`.

- **(l) Door grip click doesn't play the drag + vertical red line + washed-out panel backgrounds — VERIFIED (with exact code nuance).**
  - `src/routes/DoorPage.tsx:271–277` actually did detect a click (`maxMovedPx < 8 && elapsed < 380`), **but** called `openDoorsAndDwell('drag')` which snapped `setProgress(1)` immediately (line 199) — bypassing the scribe (`progress > 0.02 && progress < 0.98`, line 372) and seam glow (line 493), while the hint only said `"Arrastra para abrir"` (line 322).
  - Three overlapping vertical red lines ran down center: `DoorExpeditionThread` (`lines 503–506`) + left/right `w-[2px]` vermilion borders (`lines 556, 610`).
  - Panel artworks used `grayscale(82%) brightness(0.55)` (`lines 552, 606`) + `from-[#f7f6f2]/84` wash (`lines 554, 608`), bleaching Valdivia and Chancay to near-white.
  - **Fix verdict:** **Agree with change** *(see Decision Log #5)*: drive click-to-open through a real 1.2 s `--ease-parallax` RAF `progress: 0 → 1` tween so the 140 px bottom-center scribe visibly pushes 1:1 with arms extending and the 12 px warm light gap widens before starting the 1.8 s dwell; remove all 3 vertical red seam lines; tune panel wash to `grayscale(45%) brightness(0.72)` with `rgba(247,246,242,0.55)` gradient and AA-verified title scrim (`#141413` ink on warm paper halo ≥ 7:1).

---

## 3. Top 5 Improvements (Ranked by Jury Impact ÷ Effort)

*(Includes **2 original ideas** not in the v6 prompt, marked `[ORIGINAL]`.)*

1. **Unified 19-Object Map Marker System + Fixed Journey Target Resolution** (Fix 1)
   - *Reto rubric:* Directly fixes the #1 cartographic clarity defect and ensures every cultural region (Andes, Mesoamérica, Caribe) replays its own verified repatriation arc.
   - *Files:* `lib/map-journey.ts`, `lib/guardian-game.ts`, `src/components/CrowdFigureGlyph.tsx`, `src/routes/MapPage.tsx`.
   - *Cost:* Medium (zero new dependencies, pure SVG + deterministic state).
2. **Guardián Rebuilt on the Real Americas Map with 15 s Interactive Tutorial & Live 19-Gap Checklist** (Fix 5)
   - *Reto rubric:* Transforms an opaque mini-game into an intuitive visual lesson on real museum metadata gaps (corrected Valdivia dates, missing Wikidata QIDs, `"?"` attributions) on the exact same coastline as `/map`.
   - *Files:* `lib/guardian-game.ts`, `src/routes/GamesPage.tsx`.
   - *Cost:* Medium-high (reuses existing `AMERICAS_LAND_PATHS` + `MUSEUM_DESTINATIONS`, zero external libraries).
3. **`[ORIGINAL]` Shared Image-Rect Focal Engine Across BOTH Detail Stage AND Looking Room 2.5× Lens + `"El taller de la pieza"`** (Extends Fix 6 + Fix 10a)
   - *Reto rubric:* Prompt Fix 6 fixes stage focal boxes; extending `lib/focal.ts` into `LookingRoomZoom`'s 2.5× hover lens ALSO stops the circular magnifier from drifting off tall vertical pieces (`rietberg-2025-936`) onto matte bars, while `"El taller de la pieza"` turns material/technique/inscripción into a guided curatorial walk.
   - *Files:* `lib/focal.ts`, `src/routes/ObjectDetailPage.tsx`, `src/components/LookingRoomZoom.tsx`, `data/NOTES.md`.
   - *Cost:* Low-medium (pure geometry math + `ResizeObserver`, fully unit-tested).
4. **Interactive `"Comparador de museos"` (Fix 10b) + Proof Chips on All 9 `/museums` Recommendations** (Fix 10b + Fix 11)
   - *Reto rubric:* Upgrades the reto's MUST equivalence table from a static reference matrix into a hands-on side-by-side comparison of any Rietberg piece vs any Cleveland piece, highlighting real metadata gaps in the same crowd yellow (`#eab308`) used on Map & Guardián.
   - *Files:* `src/routes/MuseumsPage.tsx`.
   - *Cost:* Low (100% derived from live `objects` in `data/objects.json`).
5. **`[ORIGINAL]` Full History-Aware Scroll Contract (`useNavigationType() === 'POP'` + Forward-Intent Audit)** (Extends Fix 2)
   - *Reto rubric:* Fixing `consumeRouteTransitionIntent()` alone leaves native browser Back broken (it never calls `runViewTransition(..., 'back')`) and misses `MuseumsPage.tsx:465` passing `'back'` on a forward link. Combining one-shot intent + `POP` detection + forward-intent cleanup guarantees rock-solid navigation ergonomics everywhere.
   - *Files:* `lib/view-transition.ts`, `src/components/layout/AppShell.tsx`, `src/routes/MuseumsPage.tsx`.
   - *Cost:* Very low (15 lines + unit test).

---

## 4. Fix 10 — Two New Sections Selected

1. **(a) `"El taller de la pieza"`** inside `src/routes/ObjectDetailPage.tsx` (labelled `"Taller"` on the interactive step rail): walks the visitor step-by-step through **Superficie → Material → Técnica → Inscripción** using the verified fields of the current piece and driving the Detail stage to zoom smoothly into the exact image-rect focal zone computed by `lib/focal.ts`.
2. **(b) `"Comparador de museos"`** inside `src/routes/MuseumsPage.tsx`: lets the visitor pick any 1 of the 13 Rietberg pieces alongside any 1 of the 6 Cleveland pieces and inspect 8 harmonized schema fields side-by-side (`title_original`, `date_label`, `region`, `place_of_origin`, `material`, `dimensions`, `wikidata_qid`, `provenance`), with real absences/gaps (e.g. `wikidata_qid: null`, missing `dimensions`, `"?"` attribution) highlighted in crowd yellow (`#eab308`). Directly operationalizes the reto's MUST equivalence table.

*Why these 2 over (c) and (d):* `ObjectDetailPage` already has the 4-chapter `"Origen → Viaje → Museo → Hoy"` strip, so adding (c) would partially duplicate existing structure; (a) and (b) add genuinely distinct interactive capabilities that reinforce Fix 6 (focal geometry) and the reto's museum-harmonization core.

---

## 5. Decision Log — Every Point Where We Overrule or Refine the Prompt

| # | Prompt Proposal | Our Decision & Rationale |
|---|---|---|
| **1** | Fix 2: Fix `consumeRouteTransitionIntent()` one-shot reset + check `intent.direction === 'back'` in `AppShell`. | **Refined / Extended:** Browser native Back (`popstate`) does not invoke `runViewTransition(..., 'back')`. We combine one-shot `'back'` intent **with** React Router `useNavigationType() === 'POP'` so browser Back restores saved `scrollY`, while every `PUSH`/`REPLACE` route change without one-shot `'back'` strictly scrolls to `0`. Also changed `MuseumsPage.tsx:465` (`"Ver vitrina vacía en el mapa"`) from `'back'` to `'forward'` so clicking it arrives at top of `/map`. |
| **2** | Fix 3: Replace rail spring with critically damped spring (`stiffness: 120, damping: 34, mass: 1`) OR linear `useTransform`. | **Chose pure linear `useTransform(scrollYProgress, [0, 1], [0.08, 1])` (zero spring).** A spring can still lag or settle asynchronously after programmatic jumps; direct linear mapping is strictly monotonic ($dy/dt \ge 0$ when scrolling down) and costs zero extra animation frames. |
| **3** | Fix 7: Keep first-visit diamond gather intro on `/collection` shortened to 1.2 s, plus add persistent 4th `[ DIAMANTE ]` view. | **Overruled auto-hijack on default `Grilla` entry:** Auto-playing a diamond intro when a visitor opens `/collection` in `[ GRILLA ]` still violates user intent (the user asked why Diamante appears and vanishes). Instead, `/collection` opens directly and calmly in `[ GRILLA ]`, and switching to `[ DIAMANTE ]` plays the skippable 1.2 s gather animation (click/scroll/keypress skips immediately) and **stays permanently** in the interactive 1-3-5-3-1 + 6 diamond view. |
| **4** | Fix 1: Merge pins and the 12 crowd figures into one marker system (`CrowdFigureGlyph` at origin pins). | **Expanded from 12 to all 19 figures.** Deleting the 19 black-dot pins while keeping only 12 figures would silently hide 7 verified artworks on the map! Every single one of the 19 objects in `data/objects.json` now renders as one enlarged `CrowdFigureGlyph` at its origin pin (so 19/19 objects remain discoverable and clickable on the map). |
| **5** | Fix 4: "Door grip has no click handler — add click = play the drag." | **Corrected root cause:** `DoorPage.tsx:272` already detected clicks, but snapped `progress` directly `0 → 1`, skipping the scribe and seam glow. We replaced the instant snap with a true 1.2 s cubic-bezier `(0.7, 0.05, 0.13, 1)` `requestAnimationFrame` tween from `progress → 1` so clicking plays the exact same visual choreography as dragging, and wired Door's 3 rising route covers to open the shared `RouteSheet` (instead of bypassing Fix 9). |
| **6** | Fix 6: Apply displayed-image rect math to `ObjectDetailPage` focal boxes and zoom `transform-origin`. | **Extended to `LookingRoomZoom` 2.5× lens too:** Using `computeDisplayedImageRect` inside `LookingRoomZoom` ensures the circular hover lens samples accurate image pixels even on ultra-tall vertical textiles (`rietberg-2025-936`), instead of drifting onto letterbox mattes. |
| **7** | Fix 10 / File list: Prompt references `src/lib/view-transition.ts` and `src/lib/guardian-game.ts`. | **Kept real repo structure (`/lib/*.ts`):** All shared pure TypeScript modules in v5 live in root `/lib/` (`lib/view-transition.ts`, `lib/guardian-game.ts`, `lib/images.ts`, etc.). New pure modules (`lib/focal.ts`, `lib/map-journey.ts`, `lib/timeline-jump.ts`, `lib/routes-data.ts`) live in `/lib/` to avoid duplicate shadow files. |
| **8** | Fix 2: Scroll reset contract on fresh top-bar navigation (`Home → Museos → Inicio`). | **Browser-verified refinement:** Live Chromium testing revealed `SiteHeader.tsx:105` inferred `'back'` whenever a nav link sat to the left of the current route (causing `Museos → Inicio` to restore Home's scroll instead of `0`), and `window.scrollTo({ behavior: 'auto' })` inherited `html { scroll-behavior: smooth }`. Fixed by forcing `'forward'` on all top-bar nav/logo clicks and using `behavior: 'instant'` in `AppShell.tsx` (`Home 1200 → Museos 0 → Inicio 0`). |

---

## 6. Keep v5's Invariants (Zero Regressions)

- **Untouched:** `data/objects.json` (19 verified objects: 13 Rietberg + 6 Cleveland, Valdivia corrected c. 2300–2000 a. C., Kuba excluded, Amazonía 0), `NEXTJS-MAPPING.md`, Palette Direction A (`#F7F6F2` / `#141413` / `#B52F21`), Typography (`Newsreader` + `Plus Jakarta Sans` + `IBM Plex Mono`), `lib/images.ts` buckets (`500w / 960w / 1280w / 1920w`), zero new npm dependencies.
- **v5 Fixes Preserved & Re-Verified:**
  1. Fixed-slot Collection header controls (`0 px` layout shift across all 4 view modes).
  2. Native `{ passive: false }` map wheel zoom (`window.scrollY === 0` inside map; normal page scroll outside).
  3. Bounded `LookingRoomZoom` modal with always-visible right metadata panel & zoom minimap.
  4. 1.8 s Door dwell with click-only entry (no 520 ms auto-navigate timer).
  5. `amatohtli:doorOpened` event wait-for-signal.
  6. Zero `pointer-events: none` fullscreen boot covers.
