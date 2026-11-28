# AMATOHTLI — AI Studio Prompt v6: LOGIC & FLOW — FIX WHAT V5 GOT WRONG, ON THE V5 BASE

You are patching **the attached v5 project**. Do not start from scratch. Do not rebuild the shell, the data, the palette, the typography, or the routes. **Patch only the files listed in § Files.** Everything that works in v5 stays; everything below is a correction pass on top of it, driven by the user testing v5 by hand and by a code audit of the v5 ZIP.

Do not translate this prompt to Spanish. The app UI itself stays in Spanish.

**How to work with this prompt (the user asked for this explicitly):** this prompt carries the assistant's ideas, verified against the v5 code. You must **contrast them with your own criteria** before coding: in `AUDIT-v6.md`, for each fix below, write whether you agree, disagree, or agree with a change — and if you disagree, say what you will do instead and why. A decision log at the end of `AUDIT-v6.md` must list every point where you overruled this prompt, with your reason. Blind obedience is failure; a reasoned counter-proposal that you then implement is success. Keep both criteria, not one.

---

## PHASE 0 — AUDIT-V6 FIRST, BEFORE TOUCHING ANY COMPONENT (MANDATORY)

Write `AUDIT-v6.md` **before coding**. It must contain, in this order:

1. **The v5 friction points, each verified in code** (the user reported them by hand; your job is to find the exact line that causes each one and quote file + line). The audit below gives you the file + line for most of them — verify each one yourself in the attached ZIP, do not copy blindly:
   - (a) **"Ver el viaje" only ever plays the Andes journey.** `src/routes/MapPage.tsx`, `activeJourneyTarget` (useMemo): `if (journeyArtwork) return journeyArtwork;` — once a journey has played, `journeyArtwork` is set and **always wins** over `selectedPinId` and `selectedRegion`. `selectRegion` never clears `journeyArtwork` (only `resetMapView` does). So after playing Andes once, clicking Mesoamérica + "Ver el viaje" replays the Andes object. Confirm this in code.
   - (b) **Returning to Inicio shows the middle of the page, not the top.** `src/lib/view-transition.ts`, `consumeRouteTransitionIntent()`: it returns `lastIntent` **without resetting it**. Once any navigation sets direction `'back'` (e.g. Detail → Collection), every later navigation is treated as back-navigation, and `src/components/layout/AppShell.tsx` restores the saved `scrollY` for the target route instead of scrolling to top. Confirm this in code.
   - (c) **Timeline scrubber bounces back.** `src/routes/TimelinePage.tsx`: the range input's `value={activeEraIdx}` is driven by a scroll listener that recomputes the active era from section tops during the smooth `scrollIntoView` triggered by `jumpToEra` — so the thumb walks back through intermediate eras while scrolling. Plus the progress rail uses `useSpring` (stiffness 115, damping 28, mass 0.8), which can overshoot. Confirm both mechanisms in code.
   - (d) **Lens is on by default.** `src/components/LookingRoomZoom.tsx`: `const [lensEnabled, setLensEnabled] = useState(true);` — the 2.5× lens appears on first hover with no action from the visitor. Confirm.
   - (e) **Focal-zone boxes land on black, not on the image.** `src/routes/ObjectDetailPage.tsx`, `LAYER_CONFIGS`: boxes are fixed percentages of the **stage** (`aspect-[4/3] sm:aspect-[16/11]` container), while the image inside is `object-contain`. For a tall vertical image (Faja textil inca, ~1:8), the image occupies only the centre ~12% of the stage width, so the "Inscripción" box (left 16%, width 36%) lands mostly on black background. The zoom `transform-origin` percentages have the same defect. Confirm.
   - (f) **Diamante is an intro that auto-settles, not a view.** `src/routes/CollectionPage.tsx`: `diamondPhase` starts `'diamond'`, a 2200 ms timer sets `'flying'`, then 1500 ms later `'settled'` — automatically, every first visit. Clicking "Diamante" replays the same timed sequence. There is no persistent diamond view. Confirm.
   - (g) **Guardián is an abstract beige board.** `src/routes/GamesPage.tsx` + `src/lib/guardian-game.ts`: the board is a plain rectangle, figures are tiny glyphs, the goal is a dotted circle that follows the mouse, and dropping a Pista requires clicking inside a 16-unit radius of a figure. Nothing shows *which* figure has *which* gap until you hover. Confirm by reading the rules screen and the board render.
   - (h) **Guided tour overshoots.** `src/components/GuidedExpedition.tsx`: `scrollToStop` uses `scrollIntoView({ block: 'start' })` with no offset for the sticky SiteHeader (~64 px) + the sticky guided bar (~52 px), so the stop's image lands under the bars and the visitor must scroll up. The last stop navigates away to `/museums`. Confirm.
   - (i) **Footer pink wave.** `src/components/ExpeditionThread.tsx`, `variant === 'footer'`: a 26 px-wide vermilion stroke at opacity 0.14–0.16, stretched across the footer — it reads as a pale pink wave. Confirm.
   - (j) **Two marker systems on the map.** `src/routes/MapPage.tsx`: 19 object pins (small circles, `#141413` when active, `#f7f6f2` otherwise) **plus** 12 crowd figures walking the arcs (`buildMapCrowdFigures`). In the Andes the pins cluster into a black-dot cloud next to the figures, and the visitor cannot tell what a black dot is versus a figure. Confirm both layers in code.
   - (k) **Route click jumps straight to a filtered grid.** `src/components/ExpeditionRoutes.tsx`, `launchRoute`: after a 480 ms "PREPARANDO LA EXPEDICIÓN" interstitial it navigates directly to `/collection?region=…` (or `?material=…` / `?era=…`). There is no route story, no featured pieces, no context for the filter. Confirm.
   - (l) **Door grip is drag-only.** `src/routes/DoorPage.tsx`: the grip has Pointer Events + keyboard, but no click handler — `openDoorsAndDwell('button')` is only wired to the reduced-motion button. A click on the grip does nothing. Confirm.
2. **Your own top 5 improvements, ranked by jury impact ÷ effort. At least 2 must be your own ideas, not from this prompt.** For each: what it is, why it matters for the reto rubric, what file it touches, what it costs.
3. **Decision log.** Every point where you disagree with this prompt, what you did instead, and why. If you agree with everything, say so in one line — but do not claim agreement you did not test.
4. **Keep v5's.** Palette Direction A, Newsreader + Plus Jakarta Sans + IBM Plex Mono, `lib/images.ts` buckets 500w/960w/1280w/1920w, `data/objects.json` untouched (19 objects, Valdivia corrected, Kuba excluded, Amazonía 0). The v5 fixes that worked stay: fixed-slot view switcher (580×40 / 358×88, 0 px shift), native non-passive map wheel, bounded Looking Room, 1.8 s door dwell with click-only entry, `amatohtli:doorOpened` wait-for-signal. Do not regress any of them — the verification in § Verification re-checks them.

---

## THE DESIGN SYSTEM, RESTATED (KEEP V5'S)

- **Curves, defined once in `src/index.css`:** `--ease-magic: cubic-bezier(.33, 0, 0, 1)`, `--ease-osmo: cubic-bezier(0.625, 0.05, 0, 1)`, `--ease-parallax: cubic-bezier(0.7, 0.05, 0.13, 1)`. Zero routes use a plain fade. Every transition in v6 must name its direction, duration and curve in the summary (any plain fade = FAILED).
- **No new library.** Everything with the installed `motion` package + CSS/SVG. No Three.js, no GSAP, no Lenis, no Rive, no Lottie, no WebXR, no sound.
- **New sections are welcome** (the user asked for them): the v5 sections are the base site's sections, and v6 must add at least 2 new sections that add a plus to the site (candidates in § Fix 10). A new section must be honest (real data, labelled if experimental) and must not duplicate an existing one.

---

## FIX 1 — MAP: ONE MARKER SYSTEM, AND "VER EL VIAJE" FOR EVERY REGION (HIGHEST PRIORITY)

**The bugs (verified, § Phase 0 a + j):** stale `journeyArtwork` wins over region/pin selection; two overlapping marker systems confuse the visitor; the selected region is enclosed by a hard polygon outline the user dislikes.

**Build it like this:**
1. **Fix the journey target (the logic bug).** `selectRegion`, pin selection, and culture selection must all clear `journeyArtwork` (set it to `null`) and stop any playing journey. `activeJourneyTarget` must resolve in this order, every time it is read: explicit argument → selected pin → first object of the selected region → default object. Never a stale stored artwork. Add a unit test in `lib/guardian-game.test.ts` style (new file `lib/map-journey.test.ts` or extend an existing test): select Andes, play, select Mesoamérica, play — the second journey's target must be a Mesoamérica object. State the test result in the summary.
2. **One marker system.** Delete the black-dot pins as a separate layer. Every object has **exactly one marker**: a small figure glyph (`CrowdFigureGlyph`) in its state colour (yellow = metadata gap, blue = Passport-stamped, red = contested), standing at its origin pin. The 12 walking figures are the same markers: when a journey plays, the selected object's marker walks its arc; the others rest at their origins. No separate pin layer, no black dots. The legend must say, in one line, what a marker is: "[ Una figurita = una obra · Amarillo = dato incompleto · Azul = sellada · Rojo = en duda ]".
3. **No enclosing boxes.** Remove the hard polygon outline around the selected region (`REGION_CONFIGS[region].overlayPath` stroke). A selected region is shown by a **soft wash only** (fill, no stroke, feathered edge) + its label. Amazonía keeps its dashed hatch (it is an empty vitrine, not a region) but without a hard border box. The map must never look like a part of it is fenced in.
4. **Bigger, better figures.** The crowd figures are too small and too similar. Make them 1.6× larger on the map, with 3 distinct silhouettes that are actually distinguishable at a glance (Valdivia figurine = rounded body + headdress; Maya scribe = tall + glyph staff; Chancay figure = textile pattern on the body). Each figure's walk is a 2-frame bob (translateY ±2 px, 600 ms), not a static glyph. Hover/focus shows the speech bubble with a verified fact + "Abrir ficha transparente →".
5. **Acceptance:** screenshots `r6-map-mesoamerica-journey.png` (journey playing for a Mesoamérica object, dot on its arc, guide card naming that object) and `r6-map-markers.png` (no black dots anywhere, one figure per object). Play Andes → Mesoamérica → Caribe in sequence and state the journey target for each.

## FIX 2 — SCROLL: FRESH NAVIGATION ALWAYS GOES TO THE TOP; BACK RESTORES (LOGIC BUG)

**The bug (verified, § Phase 0 b):** `consumeRouteTransitionIntent()` never resets, so a single `'back'` intent poisons every later navigation and AppShell restores saved scroll positions on fresh navigations.

**Build it like this:**
1. **Fix the intent.** `consumeRouteTransitionIntent()` must reset `lastIntent` to `{ direction: 'forward' }` after reading (one-shot). Add a test: set back, consume twice — first returns `'back'`, second returns `'forward'`.
2. **Fix the scroll rule in AppShell.** The rule is now explicit and must be written as a comment in the code:
   - **Fresh navigation to a different route** (nav link, route cover, search, logo) → `window.scrollTo({ top: 0 })`, always. No exceptions.
   - **Genuine back** (browser back button, or an explicit "← Volver" button that sets a one-shot `back` intent) → restore the saved `scrollY` for that route.
   - **Same-route navigation** (filter/query change on /collection) → keep scroll position.
   - **Hash navigation** (`#ficha-transparente`) → scroll to the element, with `scroll-margin-top` covering the sticky header.
3. **Acceptance:** navigate Home (scroll to 1200 px) → Museos → Inicio, and state `window.scrollY` on arrival (must be 0). Then Collection → Detail → back, and state the restored value (must equal the saved one). Both numbers go in the summary.

## FIX 3 — TIMELINE: KILL THE BOUNCE, THEN MAKE IT A SHOWPIECE

**The bug (verified, § Phase 0 c):** the scrubber thumb is driven by `activeEraIdx`, which the scroll listener rewrites mid-flight, so a manual jump to 700 BC walks the thumb back through intermediate eras; the rail spring overshoots.

**Build it like this:**
1. **Jump lock.** While a programmatic jump is in flight (`jumpToEra` → `scrollIntoView`), the scroll listener is suppressed (a `jumpingRef` flag, cleared on `scrollend` or after 900 ms, whichever first). During the jump, `activeEraIdx` is set once to the target and does not change until the jump ends. The range input's `onChange` must also debounce: while dragging, update the label live but only jump on release (`onPointerUp` / `onChange` end), so the thumb never fights the scroll.
2. **Critically damped rail.** Replace the rail spring with a critically damped one (damping ratio ≈ 1: stiffness 120, damping 34, mass 1 — or a linear `useTransform` of `scrollYProgress` with no spring at all). The rail must move monotonically with scroll, never overshoot, never rebound. State the shipped values.
3. **Make the Timeline a showpiece (the user asked for more production here).** As the visitor scrolls, each era chapter must *arrive*: the era title scales 0.96 → 1 + fades, the hero piece crossfades, the cards stagger 60 ms, and the background tone shifts per era (the 4 chapter colours, AA-checked). Add one "twist" per era from the scraping research: a scroll-painted paragraph (`--paint`, 197), a pinned moment (Polpharma, scrub 0.6/0.8), and a drifting fragment strip (La boite). Keep the "Línea de tiempo viva" scrubber and the vertical rail — they stay, fixed.
4. **Acceptance:** drag the scrubber from 2300 BC to 700 BC and record the thumb positions during the jump (must be monotonic, no backward step). Screenshot `r6-timeline-era.png` mid-scroll showing the arriving chapter.

## FIX 4 — DOOR: CLICK = PLAY THE DRAG; KILL THE RED LINE; FIX THE BACKGROUNDS

**The bugs (verified, § Phase 0 l + user report):** grip is drag-only; the small scribe + red centre line read as decoration, not as the door; the closed panels' background images are washed out / too white.

**Build it like this:**
1. **Click plays the drag.** Clicking (or tapping) the grip — a `pointerup` with < 6 px movement and < 300 ms — must run the **same** opening choreography as a full drag: panels part over 1.2 s on `--ease-parallax`, the scribe pushes 1:1 with the animated progress, the seam light widens, the question appears, the 1.8 s dwell runs, the 3 route covers rise. The drag stays as the primary gesture; the click is the same animation, auto-played. The hint under the grip becomes "Arrastra o haz clic para abrir". Keyboard Enter/Space on the grip already works — keep it.
2. **Redesign the scribe + seam.** The scribe grows to 140 px, stands at the bottom centre *behind* the grip (not floating mid-air), and its arms visibly extend as the doors part (arms driven by progress, 1:1). The red centre line is removed as a permanent element: the seam is now a **warm light gap** (paper-coloured glow, 12 px, fading as the doors open), with the vermilion thread appearing only as the grip's ring and as the route ribbon. No vertical red line down the middle of the screen at any point.
3. **Fix the closed-panel backgrounds.** The two panel artworks (Valdivia + Chancay) are currently grey-washed to near-white. Reduce the wash: grayscale 45% (not 82%), brightness 0.72 (not 0.55), gradient overlay from `rgba(247,246,242,0.55)` (not 0.84). Each panel keeps its caption chip ("Figura de la cultura Valdivia · c. 2300–2000 a. C."). The title must stay legible (AA on the panel) — measure and state the contrast in the summary.
4. **Acceptance:** screenshots `r6-door-closed.png` (artworks clearly visible, no red line) and `r6-door-click.png` (mid click-open, scribe pushing, seam as light gap). Click the grip and confirm the dwell + route covers appear exactly as after a drag.

## FIX 5 — GUARDIÁN: REBUILD IT ON THE REAL MAP, WITH A GOAL YOU CAN SEE

**The problem (verified, § Phase 0 g):** the game is an abstract board with tiny figures and a floating dotted circle; the goal is invisible; the user does not understand how it works and does not like it. The user also said: if this is a limitation, a later agent on his own server will do it — so v6 must ship the best version achievable now, and say honestly what it still lacks.

**Rebuild it like this (this replaces the v5 board, it does not patch it):**
1. **The board IS the map.** Reuse the map coastline (`AMERICAS_LAND_PATHS`) and the two museum destinations. Figures stand at their origin pins and walk toward their museum along the arcs. The museum is a visible place on the right (a drawn vitrine / the giant's shoe, from Don't Look Up — the museum pin grown huge). There is no abstract beige rectangle anymore.
2. **The goal is visible before play starts.** The rules screen shows, in 3 numbered steps with a tiny diagram each: (1) "Cada figurita guarda un dato incompleto" — one figure, one gap, labelled; (2) "Haz clic en una figurita para soltarle su Pista verificada" — the Pista is a real fact from the data, shown before you drop it; (3) "Rescata las 19 antes de 90 s o de que lleguen al museo". A visible checklist of the 19 gaps sits beside the board and ticks off live. The win/lose screens name the outcome in one line and offer "Jugar de nuevo" + "Ver las 19 fichas".
3. **Direct interaction, no floating circle.** Clicking (or Tab + Enter on) a figure drops its Pista directly on that figure — the dotted placement circle is deleted. A Pista costs 15 attention; a correct drop turns the figure blue with a +100 pop and a tick on the checklist; a wrong drop (figure already blue, or no gap) shows "Esa ya está rescatada" and costs nothing. Figures walk slowly toward the museum while playing; a figure that reaches the museum is lost (red X on the checklist). The "EN EL MUSEO" bar is the count of figures that arrived, not an abstract percentage.
4. **A 15-second interactive tutorial.** The first play starts with one highlighted yellow figure and the prompt "Haz clic en la figurita amarilla" — the round timer does not start until that first drop lands. After the first drop, the timer starts and the rest of the figures begin walking.
5. **Acceptance:** screenshots `r6-game-guardian-rules.png` (3 steps + checklist visible) and `r6-game-guardian-playing.png` (real map, figures on arcs, museum on the right, checklist ticking). State in the summary what the rebuild still lacks vs the Don't Look Up original (e.g. no contagion between figures, no distractions) so the user's later server agent knows where to start.

## FIX 6 — DETAIL: LENS OFF BY DEFAULT; FOCAL BOXES INSIDE THE IMAGE; NO BLACK BARS

**The bugs (verified, § Phase 0 d + e):** lens enabled by default; focal boxes/origins are stage percentages, so they land on black for vertical images; vertical images get black side bars.

**Build it like this:**
1. **Lens is opt-in.** `lensEnabled` starts `false`. The "Lupa 2.5×" button is a visible toggle in the zoom toolbar (with `aria-pressed`), and the lens appears only after the visitor enables it. The first time it is enabled, a one-line hint appears: "Pasa el cursor sobre la imagen para ampliar 2.5×". Keep the minimap (the user likes it) always visible while zoomed.
2. **Focal geometry from the displayed image, not the stage.** On image load, read `naturalWidth`/`naturalHeight` and the stage size, compute the displayed image rect inside the `object-contain` stage, and convert every focal box + zoom origin into that rect. Clamp every box inside the displayed rect (a box may never extend onto the matte). Store the per-layer focal points as **fractions of the image** (not of the stage) in a new `lib/focal.ts` (or in `data/NOTES.md` if static). For the Faja textil (tall), "Inscripción / Detalle" must land on the textile, not on black — verify with a screenshot.
3. **No black bars.** The stage background behind a contained image is no longer pure black: it is a **blurred, darkened copy of the same image** (CSS `filter: blur(40px) brightness(0.45) saturate(1.1)`, scaled 1.15, behind the sharp image). Vertical images get a textile-coloured matte, not black bars. The hero on Home gets the same treatment: the crossfading artwork is `object-cover` at scale 1.0 (no 1.04 upscale) with a blurred backdrop, so the Valdivia figure is appreciable and there are no hard edges.
4. **Acceptance:** screenshots `r6-detail-inscripcion.png` (Inscripción box fully on the textile, no black inside the box) and `r6-detail-zoom-vertical.png` (Faja textil zoomed, matte is textile-toned, metadata visible). State the measured displayed-rect computation in one line.

## FIX 7 — DIAMANTE: A VIEW THAT STAYS, NOT AN INTRO THAT LEAVES

**The problem (verified, § Phase 0 f):** Diamante is a 2.2 s intro that auto-settles into the grid. The user does not see the point of it.

**Build it like this:**
1. **Diamante becomes a 4th persistent view mode**, alongside Grilla / Listado / Galería: `[ GRILLA ] [ LISTADO ] [ GALERÍA ] [ DIAMANTE ]`. In Diamante view the 19 pieces stay in the 1-3-5-3-1 diamond (+ 6 edges), the layout never auto-settles, and clicking a card opens its Detail (it does not trigger a settle). The header slot keeps its fixed width (the v5 fix stays — the 4th button fits inside the same fixed-width bar; measure and state the new width).
2. **The first-visit intro is kept but shortened and skippable:** on first entry the diamond gathers over 1.2 s (not 2.2 s hold + 1.5 s settle), and any click / scroll / keypress skips it immediately to the settled diamond view. After that, Diamante is a view like any other.
3. **Acceptance:** click Diamante, wait 5 s, screenshot — the diamond must still be a diamond. Click a diamond card — it must open Detail, not settle the grid.

## FIX 8 — GUIDED TOUR: NO MORE OVERSHOOT, NO FORCED ENDING

**The bugs (verified, § Phase 0 h):** `scrollIntoView` with no offset lands stops under the sticky bars; the last stop forces a navigation to /museums.

**Build it like this:**
1. **Offset scrolling.** Every stop section gets `scroll-margin-top: 150px` (header 64 + guided bar 52 + breathing room). `scrollToStop` scrolls with that margin and then, after the smooth scroll ends, checks the stop's image is in view — if the image's top is still above the viewport, adjust by the remaining offset. State the margin in code comments.
2. **Fill the gaps.** Each stop is a 2-column layout (text left, visual right) with **no empty column**: the visual column always has content (map crop, artwork, or the journey arc for that stop). Remove `min-h-[82vh]` where it creates dead space — a stop is as tall as its content + 64 px padding, never taller. The "todo empieza en una región…" stop gets its map crop at the same height as its text, side by side.
3. **The tour ends in place.** The 5th stop is a recap *inside* the tour: "Recorrido completo — 5 paradas, 19 obras, 2 museos", with 3 choices (Volver a explorar libremente / Ir al mapa / Leer la guía para los museos). It never navigates on its own. The visitor always chooses.
4. **Acceptance:** click "Siguiente parada" 4 times and screenshot each arrival — the stop's image must be fully visible without manual scrolling. State the measured `scroll-margin-top` and the check.

## FIX 9 — HOME: FIX THE ROUTE FLOW, THE SLIDER GAPS, AND THE RIBBON

1. **Route click → route story, not a bare grid.** Clicking a route cover (on Home or on the Door dwell screen) no longer navigates directly to `/collection?…`. It opens a **route sheet** (one screen, same directional sheet): the route's story in 2 lines, its 3 featured pieces (real artworks, clickable to Detail), its count, and one button "Ver las N obras en Colección →" that navigates to the filtered Collection. "Entrar a la expedición" still goes to Home. The 480 ms "PREPARANDO LA EXPEDICIÓN" interstitial is deleted — the sheet *is* the preparation, and it is instant.
2. **Route slider gaps.** The 3 route covers are a draggable slider with `min-h-[430px]` cards whose content is shorter than the container — the bottom gap the user saw. Fix: on desktop the 3 routes are a **grid of 3 equal-height cards** (no slider, no min-height slack — the card height is set by its content, and the image area has a fixed aspect 4/3 on all three). The draggable slider survives only below 768 px, where it is a snap carousel with dots. The image area of each card shows its artwork fully (no cropped-to-nothing hero).
3. **The ribbon moves.** The ExpeditionThread ribbon ("AMATOHTLI · RIETBERG · CLEVELAND ·") becomes a **continuously moving marquee**: the text scrolls along the path in an infinite loop (12 s, linear, `--ease-magic` for entry only), pausing on hover/focus. It is never static. (The user read it as "Cleveland Red Bear" — the text must be legible at rest: when paused, the full words "AMATOHTLI · RIETBERG · CLEVELAND" are visible, never cut mid-word.)
4. **Footer: kill the pink wave.** The footer thread variant is replaced: a **2 px dark thread line** (ink, 40% opacity) runs behind the wordmark, no wave, no 26 px stroke, no pink. The footer keeps the wordmark, the 3 links, and the "SIN REGISTRO · METADATOS VERIFICABLES · ENLACES PERMANENTES" line. Screenshot the footer and confirm no pink wave.
5. **Acceptance:** screenshots `r6-home-routes.png` (3 equal cards, no bottom gap) and `r6-route-sheet.png` (route story + 3 featured pieces + CTA).

## FIX 10 — NEW SECTIONS (THE USER ASKED FOR A PLUS, NOT A COPY)

Add **at least 2** of these, on real data, integrated into the existing nav (do not add a 7th top-level nav item without a reason — put them inside existing routes or the footer):
- **(a) "El taller de la pieza" (Detail, new section):** for one object, show the *making* — material, technique, and the focal layers as a step-by-step (Superficie → Material → Técnica → Inscripción) with the image zooming to each step. Reuses the fixed focal geometry from Fix 6.
- **(b) "Comparador de museos" (Collection or /museums, new section):** the metadata equivalence table as an interactive comparator — pick 2 objects (one per museum) and see their fields side by side, with gaps highlighted in yellow (the same yellow as the crowd). This is the reto's MUST (equivalence table) made interactive, not a static table.
- **(c) "El viaje de una pieza" (Detail, new section):** one object's journey as a 4-panel story (Origen → Viaje → Museo → Hoy) with the arc, the date, and the provenance line — a story view, not a datasheet.
- **(d) "Voces" (Home, new section):** 3 short quotes from the data itself — the object's own catalogue lines, the museum's licence line, and the transparent-file line — as editorial pull-quotes. Only real text from `data/objects.json` / `data/NOTES.md`, never invented.
Pick the 2 you can do best, say which 2 you picked and why in AUDIT-v6.md, and label any experimental part as "Taller" (v5's convention).

## FIX 11 — GEOGRAPHY CHALLENGE + /MUSEUMS: MORE PRODUCTION, SAME DATA

- **"¿De dónde viene? ¿Dónde está hoy?"** (Games): keep the rules and scoring, but add production — the round's artwork crossfades in with the shutter-wave, a correct answer draws its arc on a mini-map inline, a wrong answer shakes the card once (120 ms, `--ease-osmo`) and shows the grace banner as a visible 2 s countdown bar, and the rating ladder animates (count-up). No new data.
- **/museums:** keep v5's structure (proof-first strip, FAQ accordion, Taller). Add one thing: each recommendation now shows **one proof** — a real number or a real link from the data (e.g. "3 hashes reparados", "681 → 19 objetos verificados", "CC0 en 19/19") — next to its title, not buried below prose. If a recommendation has no proof, say "Sin prueba en esta muestra" honestly.

## FILES

Patch (on top of the v5 ZIP): `src/routes/MapPage.tsx` (Fix 1), `src/lib/view-transition.ts` + `src/components/layout/AppShell.tsx` (Fix 2), `src/routes/TimelinePage.tsx` (Fix 3), `src/routes/DoorPage.tsx` + `src/components/DoorExpeditionThread.tsx` (Fix 4), `src/routes/GamesPage.tsx` + `src/lib/guardian-game.ts` + `src/components/CrowdFigureGlyph.tsx` (Fix 5), `src/routes/ObjectDetailPage.tsx` + `src/components/LookingRoomZoom.tsx` + `lib/focal.ts` (new, Fix 6), `src/routes/CollectionPage.tsx` (Fix 7), `src/components/GuidedExpedition.tsx` (Fix 8), `src/routes/HomePage.tsx` + `src/components/ExpeditionRoutes.tsx` + `src/components/ExpeditionThread.tsx` + `src/components/layout/AppShell.tsx` (Fix 9 footer), new sections (Fix 10, in the routes they belong to), `src/routes/GamesPage.tsx` + `src/routes/MuseumsPage.tsx` (Fix 11), `src/index.css` (ribbon marquee, matte, thread tokens), `data/NOTES.md` (record focal fractions + any new verified fact).
Do NOT touch: `data/objects.json`, `NEXTJS-MAPPING.md`, the palette, the typography, the image buckets. No new library. No login, no price, no cart, no countdown, no invented data.

## VERIFICATION (ADD TO THE V5 CHECKLIST — RE-CHECK V5 TOO)

1. Build + all existing tests + new tests: journey target per region (Fix 1), intent consume resets (Fix 2), timeline jump monotonic (Fix 3), focal box inside displayed rect for a vertical image (Fix 6). `tsc --noEmit` clean.
2. New screenshots, named `r6-*`, in the same `.tempmediaStorage/` folder: `r6-map-mesoamerica-journey.png`, `r6-map-markers.png`, `r6-timeline-era.png`, `r6-door-closed.png`, `r6-door-click.png`, `r6-game-guardian-rules.png`, `r6-game-guardian-playing.png`, `r6-detail-inscripcion.png`, `r6-detail-zoom-vertical.png`, `r6-home-routes.png`, `r6-route-sheet.png`, `r6-footer.png`. Do not reuse r1–r5 screenshots. Do not fake a screenshot for a feature you did not build — omit it and say why.
3. Numbers in the summary (all mandatory): journey target per region (Andes/Mesoamérica/Caribe); `window.scrollY` on fresh Inicio arrival (must be 0) and on back-restore; timeline thumb positions during a jump (must be monotonic); lens default (`false`); Diamante still a diamond after 5 s; footer — no pink wave (state the stroke width shipped); view-switcher header width (must still be 0 px shift, now with 4 buttons); Door JS gzip vs v5 (154.47 KB).
4. Keyboard-only walkthrough (Door click → Home → Map journey per region → Collection Diamante → Detail Inscripción → Games Guardián tutorial) and reduced-motion walkthrough, both stated pass/fail. 0 console errors, 0 broken images, 0 px horizontal overflow at 1440×900 and 390×844.
5. **Regression check (v5 fixes must still pass):** view-switcher header 0 px shift; map wheel zooms map (scrollY = 0) and scrolls page outside; door dwell 1.8 s with click-only entry; `amatohtli:doorOpened` still fired; 520 ms timer still gone; `pointer-events:none` full-screen covers still none.

## OUTPUT

- The patched project as a ZIP, with the new `r6-*` screenshots inside it.
- A short summary in English: (1) AUDIT-v6.md scores vs v5 and your own top 5 (mark which 2 are your own ideas); (2) the decision log — every point where you overruled this prompt, and why; (3) the 12 friction points: what caused each one in code, what changed; (4) the Guardián rebuild: what it is now, what it still lacks; (5) the 2 new sections picked, and why; (6) acceptance checklist with pass/fail per item, with the numbers from § Verification step 3; (7) performance vs v5.
- Do not add a login, a price, a shopping cart, a countdown, or any invented object, museum, date, story, or figure. If a fact is uncertain, simplify — do not invent.
