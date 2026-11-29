# AMATOHTLI — Consolidation Audit & v5 Architecture (`AUDIT-v5.md`)

> Written **before modifying any component** in v5. Re-audits the v4 codebase line by line, verifies all 7 hand-reported friction points with exact file and line citations, inspects `TimelinePage.tsx`, confirms the v4 palette/typography/image pipeline stays intact, calibrates the One-Thread motif, and ranks the top 5 improvements (including 2 original ideas).

---

## 1. Re-Scored Rubric for v4 (Code-Verified, Not Copied)

| Criterion | v2 Score (`AUDIT-v4.md`) | v4 Re-Score (Code Audit) | One-Line Root Evidence from v4 Code |
|---|---:|---:|---|
| **Integración (2–3 museos + tabla de equivalencias)** | 8.5 / 10 | **9.2 / 10** | `data/objects.json` holds 19 verified objects (13 Rietberg + 6 Cleveland), `lib/images.ts:18-44` self-heals 3 stale Rietberg MD5 hashes at runtime, and `src/routes/MuseumsPage.tsx:55-86,220-248` renders the schema equivalence table. |
| **Metadatos (honestidad, citas, licencias, procedencia)** | 8.0 / 10 | **9.0 / 10** | `src/routes/ObjectDetailPage.tsx:569-606` surfaces UNESCO `"Ficha transparente"` (known vs. unknown + corrected Valdivia dates), and `src/routes/MapPage.tsx` designs Amazonía as an empty vitrine; metadata disappears inside the zoom dialog (`ObjectDetailPage.tsx:642-696`). |
| **Recomendaciones (`/museums`)** | 7.5 / 10 | **8.0 / 10** | `src/routes/MuseumsPage.tsx:109-123` elevates the proof-first strip to the top and `lines 16-53` uses Two26 FAQ voice, but `lines 192-206` still renders all 9 recommendations as a static ungrouped list without colour chapters, accordion focus, or a `"Taller"` experiments section. |
| **Variantes (tema, función innovadora, narrativa)** | 5.0 / 10 | **8.2 / 10** | Memorama is deleted (`src/routes/GamesPage.tsx:49`), replaced by Night Drive + Delta quiz + UNESCO custom galleries + Lumen 5-stop guided tour; however, the v4.1–v4.4 research addenda (Don't Look Up crowd, `"Guardián de la colección"`, One-Thread motif, huyml swatch list) were never merged. |
| **Fluidez / Craft (estándar Awwwards)** | 4.5 / 10 | **7.0 / 10** | Strong typography/palette/1280w images, but 4 real interaction bugs break fluidity: Collection header jumps on view switch (`CollectionPage.tsx:373`), Door cuts off the question after 520 ms (`DoorPage.tsx:126-129`), Map wheel is passive (`MapPage.tsx:385-389,552`), and `AppShell.tsx:38` resets scroll to `0` on every back navigation. |

---

## 2. Verification of the 7 User Friction Points (Exact File & Line)

### (a) Collection View Switcher Header Jump — CONFIRMED
- **File & Lines:** `src/routes/CollectionPage.tsx:331-385`, specifically **`lines 373-384`**:
  ```tsx
  {!prefersReduced && viewMode === 'grilla' && diamondPhase === 'settled' && (
    <button data-testid="replay-diamond-btn" ...>
  ```
- **Cause:** The `"Diamante"` replay button is conditionally unmounted whenever `viewMode !== 'grilla'` or `diamondPhase !== 'settled'`. Because the right header cluster (`line 331`: `flex flex-wrap items-center gap-2`) has no fixed width/slot, unmounting the button shrinks the cluster width, shifting `[ GRILLA ] [ LISTADO ] [ GALERÍA ]` and `"Crea tu galería"` to the right on every switch to Listado/Galería and back again on Grilla. Additionally, view content swaps instantly (`lines 788, 863, 939`) without `AnimatePresence` crossfade or a minimum container height.

### (b) Detail Zoom Dialog Full-Screen Without Lens, Minimap, or Metadata — CONFIRMED
- **File & Lines:** `src/routes/ObjectDetailPage.tsx:642-696`:
  - `line 647`: `className="fixed inset-0 z-50 flex flex-col bg-[#0e0e0d]/96 text-[#f7f6f2] p-4 sm:p-6"` (full-screen takeover).
  - `line 668`: `className="relative flex-1 overflow-auto flex items-center justify-center py-4"` (single image area, zero metadata column).
  - `lines 676, 690`: `max-h-full max-w-full object-contain` with only a single Close (`X`) button (`lines 658-665`).
- **Missing:** Bounded desktop modal (`max-w-[1200px]`, `max-h-[88vh]`), persistent right metadata column (~38%), 180 px circular 2.5× hover lens magnifier (using 1920w), 140×100 px bottom-right interactive minimap, `− / + / % / Ajustar / 100% / Reset` zoom controls, non-passive wheel zoom, drag pan, keyboard controls (`+`, `-`, arrows, `0`, `Esc`), and lens-linked Prägen focal-zone readout.

### (c) Door 520 ms Abrupt Auto-Navigation & Empty Closed Panels — CONFIRMED
- **File & Lines:** `src/routes/DoorPage.tsx:109-130`, specifically **`lines 125-129`**:
  ```tsx
  setProgress(1);
  navTimerRef.current = window.setTimeout(() => {
    enteredRef.current = true;
    navigate('/home', { replace: true });
  }, 520);
  ```
- **Cause 1 (Abrupt cutoff):** The question `"¿Qué quieres descubrir hoy?"` (`lines 303-305`) sits behind the doors (`opacity: clamp(0.18 + progress * 1.25, 0.18, 1)`), becoming fully unobstructed only at `progress = 1`, yet `520 ms` later the timer forces `navigate('/home')` before the visitor can read it or choose a route.
- **Cause 2 (Empty closed panels):** At `progress = 0`, the left and right panels (`lines 346-421`) paint only plain limestone CSS gradients (`from-[#faf9f6] via-[#f4f2ec] to-[#e9e5dc]`) with `"AMATOHTLI"` over empty beige, while the Maya relief behind sits hidden at `brightness(0.54)` (`line 286`). No artwork is visible on the closed panels, and no `amatohtli:doorOpened` event is dispatched.

### (d) Map Wheel Ignored Due to Passive React `onWheel` & `touchAction: 'pan-y'` — CONFIRMED
- **File & Lines:** `src/routes/MapPage.tsx:385-389`, **`line 552`**, and **`lines 565, 568`**:
  - `lines 385-389`: `handleWheel = (e: React.WheelEvent<HTMLDivElement>) => { if (!e.ctrlKey && Math.abs(e.deltaY) < 4) return; e.preventDefault(); adjustZoom(...); }`
  - `line 552`: `onWheel={handleWheel}` — React registers root `wheel` listeners as **passive**, so `e.preventDefault()` is silently ignored by Chromium/Safari/Firefox and the page scrolls while the map ignores normal scroll gestures.
  - `lines 565, 568`: `touchAction: zoom > 1 ? 'none' : 'pan-y'` — permits vertical scroll pass-through at default 1× zoom (keep `pan-y` at 1× for touch scroll outside zoomed panning, switch to `none` when `zoom > 1`, and document the rule explicitly in code comments).

### (e) Games Page Missing Don't Look Up / `"Guardián de la colección"` — CONFIRMED
- **Grep verification:** `grep -rnE 'Guardián|Guardian|DontLook|crowd' src/routes/GamesPage.tsx` returned **0 hits**.
- **State:** `src/routes/GamesPage.tsx` currently contains Night Drive `"¿De dónde viene? ¿Dónde está hoy?"`, Delta `"¿Cuál es tu perfil de explorador?"`, and the honest data guide, with Memorama already deleted (`line 49` comment only). Adding `"Guardián de la colección"` alongside them completes the v4.1/v4.2 transfer without displacing v4's working functions.

### (f) Map Page Missing Pre-Columbian Crowd Layer — CONFIRMED
- **Grep verification:** `grep -rnE 'crowd|figure|person' src/routes/MapPage.tsx` returned **0 hits**.
- **State:** `src/routes/MapPage.tsx` renders Natural Earth paths, 19 pins, quadratic Bézier arcs, and drifting translucent fragments, with no SVG line-drawn crowd figures, no yellow/blue/red state encoding, no giant-on-zoom museum pin, and no `"EN EL MUSEO"` progress bar.

### (g) Timeline Close Reading (`src/routes/TimelinePage.tsx`) — 3 Concrete Improvements
Reading all 290 lines of `src/routes/TimelinePage.tsx` surfaced three specific defects:
1. **Static header readout with no interactive `"Línea de tiempo viva"` chronological scrubber (`lines 124-133`):** Visitors see `01 / 06` but cannot scrub across `2300 a. C. → 1533 d. C.` to jump to eras or filter the timeline dynamically. **Fix:** Add an interactive draggable chronological scrubber (`2300 a. C. – 1533 d. C.`) that highlights and scrolls/focuses the matching era chapter with directional feedback.
2. **Un-smoothed raw scroll rail & static chapter reveals without directional era motion (`lines 72-76, 137-153, 227-232`):** `lineScaleY` binds directly to raw `scrollYProgress` without v4.3's viewport-tuned spring scrub (`scrub 0.6` below `992 px`, `0.8` at `≥ 992 px`), the desktop side rail (`lines 137-153`) is `pointer-events-none` instead of clickable chapter anchors, and era transitions use a generic vertical `y: 18` fade rather than directional horizontal era transitions (forward = from right, back = from left) with explicit Prev/Next era controls.
3. **Hero artwork duplicated immediately as card #1 inside the same chapter (`lines 160 & 267`):** `heroPiece = eraItems[0]` (`line 160`) renders as the chapter's large representative cover (`lines 226-261`), and immediately below it `eraItems.slice(0, 3)` (`line 267`) renders `eraItems[0]` a second time inside the card grid. **Fix:** Render `eraItems.slice(1, 4)` when an era has multiple pieces (falling back to a concise catalog note when the era has 1 piece) so every photograph in a chapter is distinct.

---

## 3. Top 5 Improvements Ranked by Jury Impact ÷ Effort

Items marked **[ORIGINAL IDEA]** were proposed from this audit and are not prescribed by the prompt.

1. **Zero-Jump Collection Header + Smooth View Morph + Real Sampled Swatches (`src/routes/CollectionPage.tsx`, `lib/swatches.ts`, `data/NOTES.md`)**
   - *Rubric impact:* Directly fixes the #1 visual defect the user felt by hand (Fluidez/Craft) and adds huyml's real 3-swatch Listado signature sampled once from all 19 verified photographs.
   - *Cost / risk:* ~1.4 KB JS (static swatch map + `AnimatePresence`), zero runtime canvas cost, very low regression risk.
2. **Native Non-Passive Map Wheel Zoom + Don't Look Up Pre-Columbian Crowd & `"Guardián de la colección"` (`src/routes/MapPage.tsx`, `src/routes/GamesPage.tsx`, `lib/guardian-game.ts`)**
   - *Rubric impact:* Fixes broken Map zoom ergonomics AND delivers the signature interactive innovation across both Map and Games (Variantes + Fluidez/Craft).
   - *Cost / risk:* ~7–10 KB lazy-loaded JS (well under the 30 KB crowd cap; 0 KB added to Door `/`), pure SVG/CSS figures, deterministic pure game engine unit-tested in `lib/guardian-game.test.ts`.
3. **Bounded Looking Room Detail Zoom (180 px Lens + 140×100 px Minimap + Always-Visible Metadata) (`src/routes/ObjectDetailPage.tsx`)**
   - *Rubric impact:* Eliminates desktop image overflow and keeps institutional provenance/licence/Ficha transparente permanently beside high-res inspection (Metadatos + Craft).
   - *Cost / risk:* ~3.5 KB lazy-loaded JS inside `ObjectDetailPage`, native non-passive wheel listener on stage, zero external dependencies.
4. **Scroll-Position & Card-Focus Memory on Back-Navigation + Line-Drawn Maya Scribe Pushing the Door Seam (`src/components/layout/AppShell.tsx`, `src/routes/DoorPage.tsx`) — [ORIGINAL IDEA]**
   - *Rubric impact:* Fixes v4's abrupt scroll-reset (`AppShell.tsx:38`) so `Collection → Detail → Collection` returns smoothly to the exact scroll offset and card, while a lightweight `< 1.5 KB` SVG line-drawn Maya scribe pushing from inside the parting door seam connects Door's 1:1 drag physically to the pre-Columbian crowd motif without adding Lottie/Rive or blowing the 200 KB Door budget.
   - *Cost / risk:* ~1.5 KB inline SVG + 25 lines in `AppShell.tsx`, zero new libraries, Door remains < 165 KB gzip.
5. **Metadata-Gap Bridge from Map Crowd Bubbles Directly to Detail `#ficha-transparente` (`src/routes/MapPage.tsx`, `src/routes/ObjectDetailPage.tsx`) — [ORIGINAL IDEA]**
   - *Rubric impact:* Turns the Don't Look Up yellow/red crowd figures from ambient animation into an investigative tool: clicking `"Abrir ficha transparente →"` inside a yellow/red figure's speech bubble jumps directly (with Polpharma `'forward'` sheet) to `#ficha-transparente` on that artwork's Detail page, uniting Variantes + Metadatos into one cohesive narrative loop.
   - *Cost / risk:* ~0.4 KB JS, zero invented data (every bubble quotes verified fields from `data/objects.json` only).

---

## 4. Palette, Typography & Images Contract (Kept Intact from v4)

- **Palette:** Keeping v4 Direction A (*"Caliza y Obsidiana"*): Limestone Paper `#F7F6F2`, Volcanic Obsidian `#141413`, single Cochineal Vermilion accent `#B52F21` (light) / `#F07465` (dark), and all 4 AA-verified chapter backgrounds (`#141413`, `#171C24`, `#F7F6F2`, `#EDE5DB`). No colour changes needed; every contrast ratio from `AUDIT-v4.md` (5.72:1 to 17.05:1) remains valid.
- **Typography:** Keeping `Newsreader` (display), `Plus Jakarta Sans` (UI/body), and `IBM Plex Mono` (archival bracket labels) unchanged.
- **Images:** Keeping `lib/images.ts` verified Wikimedia buckets (`500w / 960w / 1280w / 1920w`) and the 3 runtime stale-hash rewrites (`2025.389`, `2025.343`, `2025.424`) untouched. `data/objects.json` and `NEXTJS-MAPPING.md` remain 100% untouched.

---

## 5. One-Thread Motif Calibration (`src/components/ExpeditionThread.tsx`) & Global Flow Audit

- **Motif Confirmed:** Single Cochineal Vermilion (`#B52F21` / `#F07465`) hand-drawn SVG expedition thread component reused in 4 roles via `variant` prop:
  1. `variant="door"` — Vertical seam / drag track in `DoorPage.tsx` (draws/parts 1:1 with drag progress, zero `motion/react` import inside Door to protect the 200 KB budget).
  2. `variant="ribbon"` — Curved horizontal `textPath` ribbon (`"AMATOHTLI · RIETBERG · CLEVELAND · "` repeated) transitioning Hero → Expedition Routes on `HomePage.tsx`, revealing laterally at `top 85%` (`amount: 0.15`, `+0.3 s` delay under `991 px`).
  3. `variant="journey"` — Scroll-drawn path connecting Detail's 4 chapters (`Origen → Viaje → Museo → Hoy`, responsive mobile vertical SVG vs desktop horizontal SVG, smooth spring scrub `1.2` across `top 70% → bottom 70%`) and Map's route header connector.
  4. `variant="footer"` — Oversized translucent background graphic behind `AMATOHTLI` in `AppShell.tsx` footer with one subtle elastic deformation on view/hover (the only bounce allowed on the site).
  - *Recalibration rule:* All 4 variants use normalized `viewBox` coordinates (`preserveAspectRatio="none"` for horizontal spans, fixed aspect ratio for ribbon/footer) so section height adjustments never clip or detach the stroke endpoints.
- **Full-screen `pointer-events:none` & `navigate(` Audit (Fix 9 & Fix 10):**
  - `AppShell.tsx:102` previously rendered the Polpharma transition veil as `pointer-events-none fixed inset-0 z-20`. In v5, we move the veil inside `<main>` as a scoped `absolute inset-0 z-10` layer (not a full-screen `fixed` boot cover) so **zero** `fixed inset-0 pointer-events-none` covers exist anywhere in the codebase.
  - All 34 interior `navigate(` calls already use `runViewTransition(..., 'forward' | 'back')`. Only `DoorPage.tsx:100,120,128` and `AppShell.tsx:150` (`<Link to="/">`) bypassed `runViewTransition`; all will pass explicit directional intent in v5, and `DoorPage.tsx:126-129` (the 520 ms timer) will be completely deleted.
  - `amatohtli:doorOpened` custom event will fire when the door finishes opening (`DoorPage.tsx`), and both `HomePage.tsx` title sequence and `CollectionPage.tsx` diamond-gather will listen for it (falling back gracefully when landing directly on `/home` or `/collection` in a deep link, while waiting strictly whenever the door session is active).
