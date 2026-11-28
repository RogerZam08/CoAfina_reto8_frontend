# AMATOHTLI — AI Studio Prompt v5: CONSOLIDATION — KEEP THE V4 BASE, FIX THE FRICTION, ADD THE CROWD

You are rebuilding **on top of the attached v4 project** (ZIP attached to this message). Do not start from scratch. Do not rebuild the shell, the data, the palette, the typography, or the routes. **Patch only the files listed in § Files.** Everything that works in v4 stays; everything below is a correction pass on top of it.

Do not translate this prompt to Spanish. The app UI itself stays in Spanish.

**What v5 is:** v4 was a good iteration — the user says it finally looks like a real website — but it has friction the user felt by hand, and it never received the four research addenda that were written after it (v4.1 Don't Look Up, v4.2 deep scraping, v4.3 Dot's Two26 audit, v4.4 huyml re-audit). Those addenda were **never sent to you**, which is why the Don't Look Up crowd, the Guardián game, the one-thread motif and the huyml corrections are absent from v4. **v5 fuses them all into one build, on the v4 base.** If a fix below would break something that works, keep the working version, say so in the summary, and propose the fix as a documented next step instead of shipping a regression. Reverting a bad change is always acceptable; shipping a regression is not.

---

## PHASE 0 — AUDIT-V5 FIRST, BEFORE TOUCHING ANY COMPONENT (MANDATORY)

Write `AUDIT-v5.md` **before coding**. It must contain, in this order:

1. **Rubric scores for v4** (copy AI Studio's own AUDIT-v4.md scores as the starting point, then re-score after reading the v4 code in the attached ZIP — do not copy the scores blindly): Integración, Metadatos, Recomendaciones, Variantes, Fluidez/Craft. For each, one line of root evidence from the code, not from the summary.
2. **The user's 7 friction points, each verified in code** (the user reported them by hand; your job is to find the exact line that causes each one and quote file + line):
   - (a) Collection view switcher: the "Diamante" replay button is rendered only when `viewMode === 'grilla' && diamondPhase === 'settled'` (`src/routes/CollectionPage.tsx`, the conditional around the replay button). Switching to Listado/Galería removes it, the header shrinks, the layout jumps right, and switching back restores it. Confirm this in code.
   - (b) Detail zoom dialog (`src/routes/ObjectDetailPage.tsx`, the `zoomOpen` dialog): full-screen, `overflow-auto`, image `max-h-full max-w-full object-contain`, no magnifier, no minimap, no zoom controls except close. Confirm what is missing.
   - (c) Door (`src/routes/DoorPage.tsx`, `completeOpenAndEnter`): after full drag it navigates to `/home` after a **520 ms** `setTimeout`. The question "¿Qué quieres descubrir hoy?" is behind the doors and is only fully visible at progress = 1, so the visitor sees it for ~0.5 s before the route changes. Confirm the 520 ms value. Also confirm the closed door is empty: at progress = 0 the panels show the title on plain paper, the hero image behind them at brightness 0.54, with no artwork visible.
   - (d) Map wheel (`src/routes/MapPage.tsx`, `handleWheel` at ~line 385): it calls `e.preventDefault()` inside a React `onWheel` handler. In React, wheel listeners attached at the root are **passive**, so `preventDefault()` is ignored and the page scrolls instead of the map zooming. Confirm the handler and the `touchAction: 'pan-y'` style on the viewport, which lets vertical scroll pass through to the page.
   - (e) Games (`src/routes/GamesPage.tsx`): grep for "Guardián", "Guardian", "DontLook", "crowd" — confirm **zero hits**. The Don't Look Up game was never implemented because the addendum was never sent. Confirm this.
   - (f) Map crowd: grep `src/routes/MapPage.tsx` for crowd/figure/person — confirm there is no crowd layer, only pins, arcs and fragments.
   - (g) Timeline (`src/routes/TimelinePage.tsx`): the user has not examined it closely. Read it yourself and list 3 concrete things to improve (transitions, era chapters, or scrub), with file + line for each.
3. **Your own top 5 improvements, ranked by jury impact ÷ effort. At least 2 must be your own ideas, not from this prompt.** For each: what it is, why it matters for the reto rubric, what file it touches, and what it costs (KB, risk).
4. **Palette/typography: keep v4's.** Direction A "Caliza y Obsidiana" (Limestone Paper `#F7F6F2`, Volcanic Obsidian `#141413`, Cochineal Vermilion `#B52F21` / `#F07465` in one role only), Newsreader display + Plus Jakarta Sans UI + IBM Plex Mono labels, all AA ratios from AUDIT-v4.md. Do not propose a new palette. If you think one colour is wrong, say which, why, and what you would replace it with — but do not change it without a reasoned paragraph in AUDIT-v5.md.
5. **Images: keep v4's `lib/images.ts`.** Verified Wikimedia buckets 500w/960w/1280w/1920w (Thumbor returns HTTP 400 on 800/1200/1600w), 3 stale Rietberg MD5 hashes self-healed at runtime, hero 1280w desktop / 960w mobile. Do not change the buckets. Do not touch `data/objects.json`.

Reasoned, documented deviation from this prompt is success. Silent obedient implementation is failure. If a fix below conflicts with something in AUDIT-v4.md, say which one wins and why.

---

## THE DESIGN SYSTEM, RESTATED SO NOTHING DRIFTS (KEEP V4'S)

- **Curves, defined once in `src/index.css`:** `--ease-magic: cubic-bezier(.33, 0, 0, 1)`, `--ease-osmo: cubic-bezier(0.625, 0.05, 0, 1)`, `--ease-parallax: cubic-bezier(0.7, 0.05, 0.13, 1)`. Zero routes use a plain fade. Every transition in v5 must name its direction, duration and curve in the summary (any plain fade = FAILED).
- **Three signature gestures (v4, keep):** (1) 197 diamond-gather on /collection first entry; (2) 197 + AUGE shutter-wave + two-curtain reveal on Collection → Detail; (3) 197 scroll-painted ink (`--paint`) on Detail and /museums prose.
- **Directional sheet (Polpharma, v4, keep):** forward = new page rises `y: +28vh → 0`, 1.2 s, `--ease-parallax`, under an 0.8 → 0 obsidian veil; back = reverse `y: -16vh → 0`, 0.9 s. The Door → Home transition must use the same sheet, not a bare `navigate()` after a timer (see § Fix 3).
- **No new library.** Everything with the installed `motion` package + CSS/SVG. No Three.js, no GSAP, no Lenis, no Rive, no Lottie, no WebXR, no sound. (The research found Three.js on Sweet Tape, Rive on huyml's Contact panel, and Lottie on huyml's intro — all verified in code — and all three are explicitly **not** to be copied: the 617 KB Lottie and the 10–15 s black intro are the anti-pattern, see § Fix 9.)

---

## FIX 1 — COLLECTION VIEW SWITCHER: THE HEADER MUST NEVER MOVE (HIGHEST PRIORITY)

**The bug (verified):** the "Diamante" button is conditionally rendered only in Grilla. Switching views removes a button from the header, the header's right cluster shrinks, the remaining controls shift, and the visitor reads the jump as a bug. This is the single most important fix in v5.

**Build it like this:**
1. **Fixed header slot.** The header's right cluster (`[ GRILLA ] [ LISTADO ] [ GALERÍA ]` + "Crea tu galería" + "Diamante") lives in a container with a **fixed width and fixed height** that never changes between views. Reserve the Diamante slot permanently: the button is **always rendered**, and outside Grilla it is `disabled` with `aria-disabled="true"`, `opacity: 0.4`, and a tooltip/title "Disponible en Grilla" — never unmounted. Same for "Crea tu galería": always present, same position, same size, in all three views.
2. **View change is a crossfade + layout morph, not a remount.** Switching Grilla ↔ Listado ↔ Galería must:
   - keep the header, the filter bar, the result count and the scroll position exactly where they were (no scroll jump, no header reflow);
   - animate the content area with `motion` `layout` + `AnimatePresence mode="popLayout"`, 320 ms, `--ease-magic`: outgoing content fades + scales 0.98, incoming fades + scales 1.02 → 1, staggered 40 ms/card, max 6 cards;
   - never unmount the whole page — only the content grid/list/gallery swaps, inside one stable container with a fixed `min-height` so the footer does not jump.
3. **Listado rows** keep the huyml format (title + culture + date + museum + 3 colour swatches per object, swatches sampled once from each photograph and stored in `data/NOTES.md`, not computed at runtime, not invented). **Galería** keeps the single-artwork stage with prev/next and a filmstrip.
4. **Reduced motion:** the view change collapses to a 200 ms crossfade, no layout animation.
5. **Acceptance:** switch Grilla → Listado → Galería → Grilla 3 times at 1440×900 and at 390×844; the header's bounding box must be pixel-identical in all 4 states (state the measured widths in the summary). Any header movement = FAILED.

## FIX 2 — DETAIL ZOOM: A LOOKING ROOM, NOT A FULL-SCREEN IMAGE

**The bug (verified):** the zoom dialog is a full-screen `fixed inset-0` box with one image and a close button. On a desktop the image is too large, the visitor scrolls up and down, and the metadata is nowhere in the dialog — information is lost below the fold.

**Build it like this:**
1. **Bounded stage.** The dialog is no longer full-screen. It is a centred panel, max-width 1200 px, max-height 88 vh, with two columns on desktop (image stage left ~62%, metadata right ~38%) and stacked on mobile (image first, metadata below, never requiring horizontal scroll). The image stage itself is max 76 vh. The metadata column (title, culture, date, origin, museum, licence, provenance, "Ficha transparente") is **always visible beside the image**, never below the fold on desktop.
2. **Lens magnifier (the user's idea, implement it).** On hover over the image stage (desktop, pointer: fine), a circular lens (180 px) follows the cursor and shows a 2.5× magnified view of the region under the cursor, using the 1920w source. On touch, the lens is replaced by pinch/drag to pan (see § 3). The lens must not cover the metadata column.
3. **Minimap (the user's idea, implement it).** Bottom-right of the image stage, a 140 × 100 px minimap showing the whole artwork with a rectangle marking the currently visible viewport. Clicking/dragging on the minimap moves the viewport. The minimap is always visible while zoomed, and hidden at fit-to-screen.
4. **Zoom controls.** Bottom-left of the image stage: `−` / `+` buttons, a zoom percentage, "Ajustar" (fit) and "100%" toggle, and a reset. Wheel over the image stage zooms the image (native non-passive listener, see § Fix 4 — do not repeat the Map bug here). Drag pans when zoomed past 100%. Keyboard: `+`/`-` zoom, arrows pan, `0` fit, `Esc` closes. All controls have visible focus states.
5. **Keep v4's pipeline:** zoom starts on the 1280w intermediate, then loads the full original; the crosshair focal-zone telemetry (Prägen "Capas de la pieza", v4) stays, now linked to the lens position — the readout shows which verified metadata field the lens is over.
6. **Acceptance:** at 1440×900, open the zoom on the Maya glyph object, zoom to 200%, pan to a glyph, and confirm in a screenshot that the title, culture, date and licence are all visible without scrolling. Any metadata below the fold on desktop = FAILED.

## FIX 3 — DOOR: FILL THE EMPTY PANELS, THEN LET THE QUESTION BREATHE

**The bug (verified):** at progress = 0 the door is two empty beige panels with a title. The visitor drags, the question "¿Qué quieres descubrir hoy?" appears behind the doors, and 520 ms after full drag the app navigates to /home — the visitor sees the question for half a second and the change feels abrupt, like a bug.

**Build it like this:**
1. **The closed door is not empty.** At progress = 0, each panel shows a dimmed, desaturated artwork (two of the 19 verified objects, 960w, brightness 0.55, one per panel), with the title AMATOHTLI over them and the grip. As the visitor drags, the panels part and the hero behind brightens (the existing brightness 0.54 → 0.92 ramp stays). The door must never be a blank surface.
2. **The question gets a dwell, not a timer.** When the drag completes (progress = 1, snap ≥ 65% or flick > 0.5 px/ms, as in v2/v3):
   - the doors finish opening with the Polpharma sheet (1.2 s, `--ease-parallax`);
   - the question "¿Qué quieres descubrir hoy?" stays fully visible for **1.8 s**, with the 3 route covers (Ruta Maya, Ruta Andina, Ruta del Oro y el Textil) rising beneath it, staggered 120 ms each;
   - then a button "Entrar a la expedición →" appears (or the visitor clicks a route cover, which navigates directly to that filtered Collection);
   - **navigation happens only on that click** — never on a timer. The 520 ms `setTimeout` navigate is deleted. If the visitor does nothing, the question stays. `Saltar` still navigates immediately.
3. **The figure (huyml transfer, v4.4, optional but preferred).** If it fits the budget, add our own line-drawn figure (a Maya scribe / Valdivia potter, in the site's line style, SVG/CSS with `motion`, no Lottie, no 617 KB asset) pushing the door from inside during the drag — the figure's push progress is driven by the drag progress, 1:1. If it does not fit, omit the figure and say so in the summary; do not fake it.
4. **Fire the event.** When the door finishes opening, fire `amatohtli:doorOpened` (v4.3). Home's title sequence and the Collection's diamond-gather entry must listen to it and must not start before it (v4.4 § wait-for-signal).
5. **Acceptance:** screenshots `r5-door-closed.png` (artwork visible on both panels), `r5-door-question.png` (question + 3 routes, doors open, no navigation yet). The 520 ms timer must not exist in the code — grep and state the result.

## FIX 4 — MAP: THE WHEEL BELONGS TO THE MAP (BUG FIX, NON-NEGOTIABLE)

**The bug (verified):** `handleWheel` calls `e.preventDefault()` in a React `onWheel` handler, which is passive at the root — the call is ignored, the page scrolls, the map does not zoom. The viewport also has `touchAction: 'pan-y'`, letting vertical scroll pass through.

**Build it like this:**
1. **Native non-passive listener.** Attach the wheel handler with a `ref` + `addEventListener('wheel', handler, { passive: false })` in a `useEffect`, and remove it on cleanup. Inside it: `e.preventDefault()` + `e.stopPropagation()`, then `adjustZoom(deltaY < 0 ? +0.2 : -0.2)`. React's `onWheel` prop is removed from the viewport entirely. This is the fix; do not "try" `preventDefault` in React again.
2. **Contract, stated on the page:** wheel over the map viewport = zoom the map, always. Wheel anywhere else = scroll the page. When the map is zoomed past 1×, drag pans. Add a small hint under the map: "[ Rueda sobre el mapa: zoom · Arrastrar: desplazar · Fuera del mapa: scroll de página ]". On touch: one finger pans the map when zoomed, two fingers pinch-zoom; the page scrolls normally outside the viewport (`touchAction: none` only when zoomed, `pan-y` otherwise — state the rule in code comments).
3. **Keep v4's map:** Natural Earth 1:110m coastline, 19 pins, 1.6× zoom, arcs, "Ver el viaje" playback (2.5 s dot + typed Nyx guide card + live progress table), pinned 3-chapter scroll, origins marquee, river preview, Amazonía empty vitrine. None of that is removed; the wheel fix is additive.
4. **Acceptance:** a wheel event over the viewport must change `zoom` and must not change `window.scrollY` (state how you verified it — a unit test on the handler or a manual check with the values). A wheel event outside the viewport must scroll the page normally.

## FIX 5 — MAP CROWD + "GUARDIÁN DE LA COLECCIÓN" (DON'T LOOK UP, FINALLY BUILT)

This is the v4.1/v4.2 transfer, which v4 never received. Build it now, on the v4 map.

**The source (verified by playing it live, 27 Nov 2026):** https://www.dontlookup.app/ — Awwwards SOTD 1 Nov 2026. You are a rich giant, only legs in pinstripe trousers and white Oxford shoes visible, ground-level camera. The crowd holds you up and pays you. Goal: $1 TRILLION. Fee starts 5%, ceiling ~30%. Crowd colours: white = pays; **yellow = noticed the fee, pays nothing, walks to your feet**; blue = believes; red = arguing. Distractions (Big match, Cute cat, Binge TV, Viral dance) are dropped in a dotted circle and wear off. Bottom-left bar "AT YOUR FEET". Defeat: "OH NO! THEY LOOKED UP!". **Correction, keep it:** the little figures are generic minimalist doodle people, NOT Aztec figures — the pre-Columbian crowd is our adaptation, not the game's.

**Build it like this:**
1. **Map crowd layer.** On the map, ≤ 12 line-drawn figures (SVG/CSS only, ≤ 30 KB added JS, no canvas, no Rive, no Lottie) in the style of real Valdivia/Maya/Chancay figurines, walking slowly along the routes between origin and museum. Colour states, re-skinned from the game: **yellow = found a metadata gap, walks toward the museum pin**; **blue = Passport stamped**; **red = contested object / incomplete provenance**. Hover/focus on a figure shows a speech bubble with a real fact from the data ("Esta pieza viajó de Valdivia a Zúrich en 2025" — only real data, never invented). The museum pin grows huge on zoom, like the giant's shoe in the game.
2. **HUD, re-skinned.** The game's fortune HUD becomes an expedition HUD: progress **0/19** (objects seen), regions visited, Passport stamps — never money, never a fee. The "AT YOUR FEET" bar becomes "EN EL MUSEO" (yellow figures gathering at the museum pin).
3. **New mini-game: "Guardián de la colección"** (on /games, alongside the v4 Explorer Challenge and Quiz — do not replace them). Invert the satire: you are the guardian, not the exploiter. 90-second round. Drop real-fact **Pistas** (from `data/objects.json` only) on yellow figures inside a dotted placement circle; Pistas cost attention points; a figure turns blue when its gap is filled. Win at 19/19: "¡EXPEDICIÓN COMPLETA!". Lose when the "EN EL MUSEO" bar fills: "¡SE PERDIÓ EL RASTRO!". Keep Night Drive's explicit rules card (rules, score, combo, grace window) and the rating ladder from v4. The game must be playable with keyboard only (Tab to a figure, Enter to drop a Pista).
4. **Acceptance:** screenshots `r5-map-crowd.png` (figures on the map, at least one yellow, one blue, one red, with a speech bubble), `r5-map-crowd-zoom.png` (museum pin grown huge), `r5-game-guardian.png` (rules card + dotted circle + HUD). Any invented fact in a bubble = FAILED.

## FIX 6 — TIMELINE: READ IT YOURSELF, THEN POLISH IT

The user has not examined the Timeline closely. You must. In AUDIT-v5.md list 3 concrete improvements with file + line, then implement them. Minimum requirements:
- Era chapters as full-width editorial chapters (Huxley, v4), each with Highlight + "Por qué importa" (Lumen, v4), not a flat list.
- The vertical scroll-filling progress rail (Delta, v4) on the side, filling as the visitor scrolls.
- Directional transitions between eras (forward = from right, back = reverse), never a plain fade; the Timeline's own scrub uses the pinned values from v4.3 (scrub 0.6 < 992 px, 0.8 above).
- The "Línea de tiempo viva" scrubber (2300 a.C.–1533) from v3's candidates: dragging the scrubber moves the era, the cards follow. If it does not fit, say so in AUDIT-v5.md and implement the two items above instead.

## FIX 7 — /MUSEUMS: FROM FLAT MEMO TO EDITORIAL PAGE

v4's own audit scored Recomendaciones 7.5/10: all 9 recommendations present, but structured like a flat memo with proof stats buried below prose. Fix it:
1. **Proof-first stats strip at the top** (La boite, v4): 19 objects, 2 museums, 0 Amazonía, 3 stale hashes healed, licences (CC0), all as numbers before any prose.
2. **FAQ accordion (Dot, v4.3):** the 9 recommendations as an accordion — first open, rest on click, open width 50% desktop / 75% mobile, keyboard accessible, visible focus, reduced-motion collapses to instant. Motion intensity lowers before the footer.
3. **Colour chapters per act (La boite, v4):** each recommendation group has its own chapter background from v4's 4 chapter colours, AA-checked.
4. **Candid FAQ-voice intro (Two26, v4):** one short paragraph in the voice of the page, not a formal memo. Keep the scorecard and the metadata equivalence table (2–3 museums) — they are the reto MUST, do not remove them.
5. **"Taller" (huyml Playground transfer, v4.2):** a small section on /museums or in the footer with 3–4 honest experiments, labelled as experiments (e.g. the page-curl Collection mode, the lens zoom, the crowd layer), each with one line on what it tests. This is where half-finished ideas live, honestly labelled, not hidden.

## FIX 8 — THE ONE-THREAD MOTIF (DOT'S TWO26 AUDIT, V4.3)

Define **one visual motif that is Amatohtli's own** and make it appear in 2–3 important moments before adding any other motion. The proposal, to be confirmed in AUDIT-v5.md (you may replace it with your own, with reasons): a **single expedition thread / route line** — a hand-drawn line in Cochineal Vermilion, the site's single accent — that changes function exactly like Two26's orange stroke:
1. **Door:** the thread is the door's seam / the drag track.
2. **Hero → routes:** the thread becomes a curved ribbon with repeated text on a `textPath` ("AMATOHTLI · RIETBERG · CLEVELAND ·" repeated), entering laterally, reveal at `top 85%`, +0.3 s delay under 991 px (Dot's numbers).
3. **Journey:** the thread becomes the path connecting the 4 chapters (Origen → Viaje → Museo → Hoy) and the map arcs — drawn with scroll, `scrub: 1.2`, `top 70%` to `bottom 70%`, alternative SVG for mobile, per-step states.
4. **Footer:** the thread ends as a huge background graphic behind the wordmark, with one elastic deformation (the only bounce allowed on the site).
Implement the thread as **one SVG path component (`src/components/ExpeditionThread.tsx`) reused in 4 places with different props**, not 4 separate drawings. If a section moves, the path must be recalibrated — document the calibration in AUDIT-v5.md.

## FIX 9 — HUYML CORRECTIONS (V4.4, DO NOT REPEAT THEIR MISTAKES)

Verified in code (28 Nov 2026): huyml's 10–15 s black screen is 3 layers — boot cover (up to 8 s, `pointer-events:none`, which is why clicks passed through) + Lottie intro (617 KB, 116 frames, 3.69 s, SVG renderer, **not** Rive) + WebGL list intro (2 s). All movement is vertical (`scrollX`/`uSpeedX` = 0). The only Rive is an ornament inside the Contact panel. **Rules for v5:**
- No boot cover anywhere. Grep `pointer-events:none` on any full-screen cover in the summary — the result must be none.
- No Rive, no Lottie, no 617 KB intro asset. The door figure (§ Fix 3) is SVG/CSS with `motion` or it does not exist.
- No 5–6 s black curtain between pages. Page transitions are the Polpharma sheet (1.2 s) or faster.
- The Collection entry waits for `amatohtli:doorOpened` before starting (wait-for-signal pattern). State how you verified it.

## FIX 10 — GLOBAL FLOW: NOTHING MAY FEEL ABRUPT

The user's core complaint about v4 is not one bug but a feeling: things change too abruptly and the visitor reads the jump as a defect. Apply everywhere:
- Every route change uses the directional sheet (§ Design System), with direction passed explicitly at every navigate. No bare `navigate()` without a transition intent. Audit every `navigate(` call in the codebase and list any that lacks one.
- Every state change that swaps visible content (view switcher, zoom open/close, game start, gallery open, accordion) uses a 200–320 ms choreographed transition on `--ease-magic` or `--ease-parallax`, never an instant swap. Content that appears must arrive (fade + rise 8–12 px + stagger), never pop in.
- Scroll position is preserved across view switches and back-navigation (Collection → Detail → Collection returns to the same card and the same scroll offset — verify and state it).
- The Home's "Visita guiada (5 paradas)" toggle (Lumen, v4) and "Exploración libre" must coexist and be escapable at any point; the guided tour never traps the visitor.
- Reduced motion: everything collapses to a 200 ms crossfade, the door becomes a single "Entrar a Amatohtli" button, the diamond-gather skips to the settled grid. Verify and state it.

## FILES

Patch (on top of the v4 ZIP): `src/routes/CollectionPage.tsx` (Fix 1 + wait-for-signal), `src/routes/ObjectDetailPage.tsx` (Fix 2), `src/routes/DoorPage.tsx` (Fix 3 + fire `amatohtli:doorOpened`), `src/routes/MapPage.tsx` (Fix 4 + Fix 5 crowd layer), `src/routes/GamesPage.tsx` (Fix 5 Guardián), `src/routes/TimelinePage.tsx` (Fix 6), `src/routes/MuseumsPage.tsx` (Fix 7), `src/components/ExpeditionThread.tsx` (new, Fix 8), `src/routes/HomePage.tsx` (Fix 3 dwell + Fix 8 ribbon + Fix 10), `src/index.css` (thread tokens, lens, minimap, view-switcher keyframes), `lib/images.ts` only if the lens needs a new variant (do not change the buckets), `data/NOTES.md` (record the per-object swatches + any new verified fact).
Do NOT touch: `data/objects.json`, `NEXTJS-MAPPING.md`, the palette, the typography, the 19 objects, the Valdivia correction, the Kuba exclusion, Amazonía 0. No new library. No login, no price, no cart, no countdown, no invented data.

## VERIFICATION (ADD TO THE V4 CHECKLIST)

1. Build + 17/17 existing tests + new tests for: view-switcher header stability, wheel handler (map zooms, page does not scroll), zoom lens/minimap presence, door dwell (no navigate before the button click), Guardián win/lose. `tsc --noEmit` clean.
2. New screenshots, named `r5-*`, in the same `.tempmediaStorage/` folder: `r5-door-closed.png`, `r5-door-question.png`, `r5-collection-listado.png` (header identical to Grilla), `r5-collection-galeria.png`, `r5-detail-zoom.png` (lens + minimap + metadata visible), `r5-map-crowd.png`, `r5-map-crowd-zoom.png`, `r5-game-guardian.png`, `r5-museums.png`, `r5-timeline.png`, `r5-thread-ribbon.png`. Do not reuse r1–r4 screenshots. Do not fake a screenshot for a feature you did not build — omit it and say why.
3. Per-transition direction/duration/curve report (any plain fade = FAILED). Header bounding-box measurements for Fix 1. Wheel verification for Fix 4. Grep results for: the 520 ms timer (must be gone), `pointer-events:none` full-screen covers (must be none), "Memorama" (must be only in comments saying it was deleted), "Guardián" (must exist).
4. Keyboard-only walkthrough (Door → Home → Map → Collection → Detail zoom → Games Guardián) and reduced-motion walkthrough, both stated pass/fail.
5. Performance vs v4 (Door first-paint 152.50 KB JS gzip / 13.86 KB CSS gzip): state v5's numbers. Door JS budget stays under 200 KB gzip. Crowd layer ≤ 30 KB added JS.

## OUTPUT

- The patched project as a ZIP, with the new `r5-*` screenshots inside it.
- A short summary in English: (1) AUDIT-v5.md scores vs v4 and your own top 5 (mark which 2 are your own ideas); (2) the 7 friction points: what caused each one in code, what changed; (3) the crowd + Guardián: what it is, where it lives, what the colours mean; (4) the thread: where it appears; (5) the map wheel fix: how it was fixed and how it was verified; (6) acceptance checklist with pass/fail per item; (7) performance vs v4.
- Do not add a login, a price, a shopping cart, a countdown, or any invented object, museum, date, story, or figure. If a fact is uncertain, simplify — do not invent.
