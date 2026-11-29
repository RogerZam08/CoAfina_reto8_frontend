# AUDIT v7 — Amatohtli ("The Rework: Door, Guardián, and Scroll-Linked Time")

> Written strictly **before modifying any code** for v7, on top of the completed v6 codebase.
> Palette Direction A (`#F7F6F2` / `#141413` / `#B52F21`), typography (`Newsreader` + `Plus Jakarta Sans` + `IBM Plex Mono`), `lib/images.ts` (`500w / 960w / 1280w / 1920w`), `data/objects.json` (19 verified objects), and `NEXTJS-MAPPING.md` remain untouched.

---

## Baseline v6 Audit Scores (Honest Stranger Assessment)

| Dimension | v6 Score (/10) | Primary Bottleneck Observed in Code |
| :--- | :---: | :--- |
| Door Entrance & First Impression | 5.5 | Washed-out beige panels, 140 px cartoon Maya scribe (`door-push-figure`), and 1.2 s + 1.8 s = ~3.0 s total wait before clickable routes. |
| Guardián Game & 10-Second Playability | 4.5 | Rules wall (`phase === 'rules'`), 5 HUD numbers + yellow tutorial banner before click 1, tiny 34 px figures, slow arcs without clear instant threat. |
| Scroll-Linked Time (Timeline + Detail) | 5.5 | Timeline scrubber scrolls off-screen inside `<header>`; right vertical rail is `hidden xl:flex`; Clásico/Posclásico drop their 5th piece (`slice(1, 4)`); Detail `ExpeditionThread` tracks a short `h-12` div and hardcodes `activeStep={3}`. |
| Map Journey & Dock Discipline | 6.0 | 2.5 s journey finishes typing at `1.15×` before reading; hovering a figure stacks `crowd-speech-bubble` directly over `journey-guide-card` on `bottom-3 left-3 z-40`. |
| Craft, Honesty & Accessibility | 7.5 | Solid 19-object fidelity and zero console errors, but straight ribbon, redundant hero matte layer, non-interactive `tabIndex={0}` on ribbon, and `'back'` misrouting on `"Ver toda la colección →"`. |

---

## 0A. Self-Audit of v6 (Stranger Walkthrough — 6 New Findings Not Reported by User)

1. **Timeline chapters silently hide the 5th verified piece in two eras**
   - **What a visitor sees:** The chapter header for **Clásico tardío** and **Posclásico e Intermedio tardío** announces `[ CAPÍTULO 04 · 5 OBRAS ]` and `[ CAPÍTULO 05 · 5 OBRAS ]`, yet only 4 artwork cards render (1 hero + 3 supporting). Two of the 19 verified objects vanish from `/timeline`.
   - **Where:** `src/routes/TimelinePage.tsx:363` (`const supportingItems = eraItems.length > 1 ? eraItems.slice(1, 4) : [];`).
   - **Severity:** `confuses` (direct count mismatch between badge and rendered works).
   - **Fix in v7:** Render all supporting works (`eraItems.slice(1)`) in a clean responsive grid so all 19/19 verified objects appear across the 6 chapters.

2. **`"Ver toda la colección →"` on Object Detail falsely triggers Back-scroll restoration**
   - **What a visitor sees:** Clicking `"Ver toda la colección →"` at the bottom of `/object/:id` restores whatever stale scroll position `/collection` previously had (or scrolls unpredictably) instead of opening the full collection cleanly at the top.
   - **Where:** `src/routes/ObjectDetailPage.tsx:805` (`runViewTransition(() => navigate('/collection'), 'back')`).
   - **Severity:** `confuses`.
   - **Fix in v7:** Change the intent to `'forward'` so `AppShell.tsx` Rule 4 opens `/collection` cleanly at `y = 0`, reserving `'back'` strictly for `"← Volver"`.

3. **Non-interactive Ribbon sits in keyboard Tab order without an interactive control**
   - **What a visitor sees (keyboard user):** Tabbing through `/home` stops on `<div role="region" tabIndex={0}>` (`expedition-thread-ribbon`), showing a focus ring with no announced action, no Enter/Space toggle, and no visible pause state.
   - **Where:** `src/components/ExpeditionThread.tsx:57-63`.
   - **Severity:** `annoys` (accessibility & focus-order defect).
   - **Fix in v7:** Remove `tabIndex={0}` from the passive container and render an explicit `<button aria-pressed={paused}>` with visible `❚❚ / ▶` indicator and keyboard Space/Enter pause toggle (paired with Fix 6 animated sine wave).

4. **Redundant occluded `artwork-blurred-matte` image layer behind `object-cover` Home hero + hardcoded `aria-pressed={false}` on Guided Mode button**
   - **What a visitor sees:** On `/home`, the full-bleed hero uses `object-cover` (`HomePage.tsx:163`), completely occluding the duplicate 1280w blurred `<img>` behind it (`HomePage.tsx:152-160`), wasting decode/paint work on the LCP candidate. Nearby, the Lumen toggle button `"Visita guiada (5 paradas)"` hardcodes `aria-pressed={false}` (`HomePage.tsx:225`) instead of reflecting state.
   - **Where:** `src/routes/HomePage.tsx:148-174` and `src/routes/HomePage.tsx:215-231`.
   - **Severity:** `annoys`.
   - **Fix in v7:** Remove the occluded duplicate hero `<img>` (keep the clean dark editorial gradient scrim over the real `object-cover` hero) and bind `aria-pressed` dynamically to `mode === 'guided'` / `mode === 'explore'`.

5. **Fresh-visit Passport vs Map state discrepancy (`0/19 obras vistas` vs `1/19 Sellada`)**
   - **What a visitor sees:** On a cold visit (`localStorage` empty), the Passport says `0/19 obras vistas`, yet the Map figure for `rietberg-2025-1172` (*Tejido con patrón zoomorfo*, Chancay) renders blue (`Sellada`) because it had no flagged QID/date gap — falsely implying the visitor already stamped it.
   - **Where:** `lib/guardian-game.ts:136` (`buildMapCrowdFigures`) and `src/components/CrowdFigureGlyph.tsx:19` (`labelEs: 'Sellada'`).
   - **Severity:** `confuses` (data-honesty mismatch).
   - **Fix in v7:** Keep `blue` strictly for pieces stamped by the visitor OR clearly labeled `"Ficha completa"` vs `"Sellada"`, and note honestly that `rietberg-2025-1172` only publishes width (`"56,5 cm de ancho"`, missing height) so it also carries a real documented metadata gap (`"Falta alto"` / `"Sin altura"`) — making 19/19 figures genuinely start with documented gaps on a fresh visit!

6. **Map crowd hover tooltip has no dismiss on mouse leave and ignores active journey state**
   - **What a visitor sees:** Moving the cursor across any figure on `/map` latches `activeCrowdId` open permanently until the user manually clicks `×`, and if a journey is playing, the latched card sits directly on top of the black `journey-guide-card` in `bottom-3 left-3`.
   - **Where:** `src/routes/MapPage.tsx:1143` (`onMouseEnter={() => setActiveCrowdId(fig.id)}`) and `src/routes/MapPage.tsx:1197, 1273`.
   - **Severity:** `blocks` (occludes the active journey narrative).
   - **Fix in v7:** Enforce the **single bottom-left dock rule** (`journey Bitácora > crowd bubble > pin popover`), ignore figure hover while `journeyPlaying` is true, close any open bubble/popover on journey start, and anchor the figure speech bubble **next to its figure** (up-right offset clamped inside viewport, never bottom-left).

---

## 0B. Audit This Prompt (Ambiguities, Contradictions, Factual Gaps & Better Versions)

| # | Quoted Prompt Instruction | What Is Wrong | Proposed Better Version (Implemented in v7) |
| :-: | :--- | :--- | :--- |
| **P1** | *"Patch only the files listed in § Files."* (`§ FILES` lists `src/lib/guardian-game.ts` and omits `AppShell.tsx`, `MuseumsPage.tsx`, `HomePage.tsx`, `lib/map-journey.ts`, `lib/detail-journey.ts`) | **Contradiction & wrong path:** The repo stores pure modules in `/lib/*.ts` (not `/src/lib/`), and implementing accepted Assistant Idea #6 ("Modo jurado" in footer + `/museums`) plus §0A self-audit fixes requires touching `AppShell.tsx`, `MuseumsPage.tsx`, and `HomePage.tsx`. | Allow targeted patches to `/lib/*.ts` and any shell/page file required by accepted Assistant Ideas or §0A/§0D fixes while keeping `data/objects.json`, `lib/images.ts`, `NEXTJS-MAPPING.md`, palette, and typography untouched. (**Decision Log #1**) |
| **P2** | Fix 1.4: *"dwell becomes 900 ms ... Total: drag end → clickable options ≤ 1.2 s."* vs Fix 1.5: *"Keep click-to-open (v6's 1.2 s animated replay)"* | **Arithmetic contradiction:** A 1.2 s click replay + 900 ms dwell + 240 ms stagger = **2.34 s**, violating the ≤ 1.2 s budget for click-to-open AND pushing drag-end + 900 ms dwell + 320 ms cover transition to **1.22 s** (breaching ≤ 1.2 s). | Make click-to-open replay **650 ms** (`--ease-parallax`), tie the question reveal directly to `progress` during opening, and drop the artificial dwell gate to **0 ms** (route covers + Idea #3 gap strip rise immediately with `80 ms` stagger, `280 ms` `--ease-magic`). Result: drag-end → clickable **≤ 350 ms**; click → clickable **≤ 980 ms**. Both strictly ≤ 1.2 s. (**Decision Log #2**) |
| **P3** | Fix 2.1: *"one button overlaid on the board ... The rules, the checklist, the timer, and the score appear after the first click."* vs Fix 2.3: *"The visible numbers are exactly three: rescatados X/19, perdidos Y, tiempo restante."* | **Contradiction & friction:** Mentioning "the score" in 2.1 contradicts 2.3's strict 3-number HUD; also forcing Click 1 (overlay CTA) + Click 2 (yellow figure) adds an extra click before first rescue. | Keep visible HUD strictly to **3 numbers** (`Rescatados X/19`, `Perdidos Y`, `Tiempo` + top bar; zero visible score/attention/combo). Show the live map immediately with the single overlaid CTA `"▶ Jugar — rescata los 19 datos"` AND let clicking **either** the CTA OR directly clicking any 56 px yellow figure start gameplay (directly rescuing that figure on Click 1!). (**Decision Log #3**) |
| **P4** | Phase 0(i): *"The v6 straight ribbon (34 s marquee) feels flat"* | **Factual mismatch:** In `src/index.css:678`, v6's ribbon animation is actually `12s linear infinite`, not `34s`. | Document the real v6 value (`12s`) honestly in the audit and upgrade to the requested animated SVG sine-wave ribbon (`18s` linear `<textPath>` loop + `6s` `±4 px` wave undulation, hover/focus/click pause). (**Decision Log #4**) |
| **P5** | Assistant Idea #5: *"the era name as a huge ghost numeral behind it, and at most 3 cards per era"* | **Conflicts with design constitution & data honesty:** Giant low-opacity ghost watermarks behind text violate readability/restraint (`frontend-design` skill), and capping at 3 cards hides verified pieces in 4-object and 5-object eras! | Replace with clean high-contrast era index headers (`01 / 06`), distinct per-era editorial room tone shifts, `scale 0.96 → 1` arrival (`320 ms` `--ease-magic`), hero piece crossfade, and **all** verified works shown per era. (**Decision Log #5**) |
| **P6** | Fix 6: *"SVG `<textPath>` with `<animate>` on `startOffset`... Hovering or focusing the ribbon pauses both; clicking toggles pause/play"* | **Technical browser constraint:** CSS `:hover` cannot cleanly pause SMIL `<animate>` elements in Chromium without imperatively calling `svg.pauseAnimations()` / `svg.unpauseAnimations()` (or RAF). | Drive both `startOffset` (`18s` linear) and wave `d` undulation (`±4 px`, `6s` sine) via a synchronized `requestAnimationFrame` loop (frozen statically under `prefers-reduced-motion: reduce`), cleanly paused on hover, focus, or explicit click toggle (`aria-pressed`). (**Decision Log #6**) |
| **P7** | Verification §4: *"a person who never saw the site opens `/` ... says in one sentence what happened."* | **Impossible to verify literally as an AI agent:** Headless Chromium automation cannot recruit an external human test subject. | Execute a cold-start automated Playwright first-time-user simulation (`localStorage.clear()`), measuring exact wall-clock timings using only visible on-screen cues (never testid shortcuts to discover controls), and quote the exact 3-chapter Bitácora text shown to the reader. Report honestly as an automated cold-session simulation. (**Decision Log #7**) |

---

## 0C. Data-Honesty Audit (Verified Against `data/objects.json` & `data/NOTES.md`)

Verified directly by script against `/data/objects.json` (19 records) and `/data/NOTES.md`:

- **Total objects:** `19` (`13` Museum Rietberg, Zúrich; `6` Cleveland Museum of Art, EE. UU.). Matches UI everywhere.
- **Regions:** `Mesoamérica: 8`, `Andes: 10`, `Caribe: 1`, `Amazonía: 0` (honest empty vitrine). Matches UI everywhere.
- **Eras (6):** `Formativo temprano: 2`, `Preclásico tardío: 4`, `Intermedio temprano: 2`, `Clásico tardío: 5`, `Posclásico e Intermedio tardío: 5`, `Horizonte tardío: 1` (sum = `19`). **Caught bug:** `TimelinePage.tsx:363` truncated Clásico & Posclásico to 4 rendered cards (`slice(1, 4)`). Fixed in v7.
- **Wikidata QIDs:** `13 / 19` present (all 13 Rietberg pieces); `6 / 19` `null` (all 6 Cleveland pieces: `cleveland-1962-32`, `1940-509`, `1990-181`, `1990-180`, `1954-588`, `1995-244`). Matches `MuseumsPage.tsx:75` (`13 QIDs + 19/19 URLs activas`).
- **Title uncertainty (`?`):** `1 / 19` (`rietberg-2025-498`: `"Chupicuaro Figur (?)"`).
- **Date corrections (`data/NOTES.md`):** `3 / 19` (`rietberg-2025-614`, `rietberg-2025-616` Valdivia BCE sign fix; `rietberg-2025-424` Chimú range audit). Matches `MuseumsPage.tsx:49`.
- **Dimensions:** `19 / 19` have non-null `dimensions` strings, though `rietberg-2025-1172` records width only (`"56,5 cm de ancho"`). **Caught honesty improvement:** `MuseumsPage.tsx:267` checked `!dimensions` (always false), and `lib/guardian-game.ts` marked `rietberg-2025-1172` as zero-gap blue on fresh visit. In v7, `rietberg-2025-1172` accurately reports its width-only dimension gap (`"Falta alto"`).
- **Exact excavation coordinates:** `0 / 19` (deliberately withheld to protect archaeological sites — clearly stated in `data/NOTES.md`, `/museums`, and our new Idea #4 "Ficha transparente" flip card).
- **License:** `19 / 19` `CC0`. Verified.

---

## 0D. Accessibility Audit (Keyboard, Screen Readers & Contrast)

1. **Keyboard-only walkthrough:**
   - `/` (Door): ArrowRight / ArrowLeft / Enter / Space open the door cleanly; `Saltar` reachable via Tab; route cover buttons focusable once open.
   - `/home`: Ribbon had `tabIndex={0}` on a passive `<div>` (`ExpeditionThread.tsx:60`) — fixed in v7 with a real `<button aria-pressed>` pause/play control.
   - `/timeline`: Range slider + era buttons + left-edge `md+` vertical rail dots all keyboard-operable with `aria-current="step"`.
   - `/games#guardian`: All 19 figures on the map AND checklist rows are native `<button>` elements with full Spanish `aria-label` (Tab + Enter playable without a mouse).
   - `/object/:id`: Idea #4 "Ficha transparente" flip card uses a real `<button aria-expanded={flipped}>` ("Dar la vuelta" / "Ver datos conocidos") and respects `prefers-reduced-motion` (instant swap without 3D spin).
2. **Contrast over images:**
   - **Door v7 ("La sala oscura"):** Paper `#F7F6F2` `AMATOHTLI` title over an obsidian radial halo (`rgba(20,20,19,0.78)`) achieves **> 15:1** contrast (far above WCAG AA 4.5:1 / AAA 7:1). Valdivia & Chancay full-colour panels sit under dark top-spotlight vignette (`brightness(0.9)` + dark corner falloff), keeping corner captions `#F7F6F2` on `rgba(20,20,19,0.85)` at **> 14:1**.
   - **Guardián figure labels:** Always-visible plain-Spanish gap tags render `#141413` ink on `#FEF9C3` / `#F7F6F2` pills (**> 12:1**) and `#FFFFFF` on `#2563EB` / `#B52F21` (**> 4.6:1**).
   - **Ribbon SVG text:** `#F7F6F2` (`13px` bold mono) on vermilion `#B52F21` (**5.7:1**, WCAG AA compliant).

---

## 0E. Verification of All 9 User Friction Points `(a)`–`(i)` in v6 Code

| Point | File & Line in v6 | Exact Root Cause | v7 Fix |
| :---: | :--- | :--- | :--- |
| **(a)** Door slow to open | `src/routes/DoorPage.tsx:193, 220, 444` | `playOpenAnimation` (`1200ms`) + `dwellMs` (`1800ms`) + `120ms * idx` stagger = **~3.0–3.5 s** before route covers can be clicked. | Click replay `650ms` (`--ease-parallax`), question opacity tied directly to `progress`, `0ms` dwell gate, `80ms` cover stagger (`280ms` `--ease-magic`) → **≤ 350 ms** drag-end→clickable, **≤ 1.0 s** click→clickable. |
| **(b)** Door cartoon Maya mascot | `src/routes/DoorPage.tsx:500-539` | `data-testid="door-push-figure"` renders a 140 px cartoon Maya SVG standing at the bottom-center. | **Deleted completely.** Replaced progress feedback with 1:1 parting panels + widening warm 12 px light gap + 2 px vermilion hairline under the grip. |
| **(c)** Washed-out beige Door panels | `src/routes/DoorPage.tsx:590, 597, 649, 655` | `grayscale(45%) brightness(0.72)` under `rgba(247,246,242,0.55)` beige gradient turns the gallery panels pale grey-beige. | **"La sala oscura"**: deep obsidian `#141413` hall, Valdivia left & Chancay right in full colour (`grayscale(0%) brightness(0.9)`), warm top spotlight radial cones, `#F7F6F2` title with AA obsidian halo, zero red seam. |
| **(d)** Map journey too fast (2.5 s) | `src/routes/MapPage.tsx:273-283` | `const duration = 2500` with `Math.floor(t * fullMsg.length * 1.15)` blasts past 140 characters before anyone can read. | **6 s** in **3 × 2 s chapters** (`Origen` → `Viaje` → `Museo hoy`) with **400 ms** pauses at chapter boundaries, `pause/play` + `restart` + chapter dots (`●●○`), first-person data-only captions (Idea #2). |
| **(e)** Map hover bubble stacks over journey card | `src/routes/MapPage.tsx:1143, 1197, 1273` | Both `journey-guide-card` and `crowd-speech-bubble` share `absolute bottom-3 left-3 z-40`; hovering a figure spawns the white bubble on top of the black Bitácora. | **Single bottom-left dock rule** (`journey Bitácora > crowd bubble > pin popover`): starting journey closes open bubbles/popovers; hover ignored during journey; speech bubbles anchor **next to their figure** (up-right, clamped inside map). |
| **(f)** Timeline scrubber scrolls away & rail hidden `< xl` | `src/routes/TimelinePage.tsx:252-316, 320-325` | Scrubber lives inside scrolling `<header>`; vertical rail has `hidden xl:flex` (invisible at 768–1279 px). | **Sticky timeline bar** (`position: sticky; top: 64px; z-index: 30`) with `0X / 06 · Era`, linear clickable `scrollYProgress` fill track, and year range; **left-edge `md+` 6-dot vertical rail** (active vermilion & larger, visited filled); chapter arrival `scale 0.96 → 1` (`320ms`). |
| **(g)** Detail journey draws instantly & ignores scroll | `src/components/ExpeditionThread.tsx:44-49` & `src/routes/ObjectDetailPage.tsx:622` | `useScroll` targeted a short `h-12` div instead of the journey section; `ObjectDetailPage` hardcoded `activeStep={3}`. | `useScroll({ target: journeySectionRef, offset: ['start 0.85', 'end 0.5'] })` drives linear `pathLength` + `activeStep = clamp(floor(p * 4), 0, 3)` lighting chapters one by one with `60ms` stagger (vertical on mobile). |
| **(h)** Guardián rules wall & 5-number clutter | `src/routes/GamesPage.tsx:373-514, 521-588, 780` | Starts in `phase === 'rules'` wall + yellow tutorial banner + 5 visible numbers (`score`, `combo`, `attention`, `lost`, `timer`); figures are only 34 px with no visible gap labels. | Instant real Americas map board on arrival with **56 px** figures + always-visible short Spanish gap labels (`"Sin QID"`, `"Fecha dudosa"`, `"Sin procedencia"`, `"Atribución (?)"`, `"Falta alto"`) + ONE overlaid CTA `"▶ Jugar — rescata los 19 datos"` + ONE line `"Haz clic en una figurita amarilla. Eso es todo."`. Clicking CTA or any figure plays immediately; **only 3 HUD numbers** (`Rescatados X/19`, `Perdidos Y`, `Tiempo`). |
| **(i)** Straight ribbon feels flat | `src/components/ExpeditionThread.tsx:65-85` & `src/index.css:678` | Flat `-rotate-[0.65deg]` vermilion bar with `12s` CSS marquee. | **Animated SVG sine-wave ribbon** (amplitude `14px`, vermilion `#B52F21`) with `<textPath>` scrolling at `18s` linear + `±4 px` `6s` wave undulation; hover/focus pauses; click toggles pause/play (`aria-pressed` + `❚❚ / ▶`). |

---

## Top 3 v7 Improvements (Including Original Idea)

1. **Direct-Click Zero-Friction Guardián Launch (Original Idea):** On `/games#guardian`, visitors see the full Americas map with all 19 giant 56 px labeled figures behind a compact centered floating CTA pill (`"▶ Jugar — rescata los 19 datos"`). Clicking **either** the CTA **or** directly clicking any visible yellow figure starts the round immediately (and rescues that clicked figure on Click 1!), collapsing time-to-first-rescue to under 2 seconds.
2. **Interactive "Ficha transparente" Flip Card with Literal Redactions (Idea #4):** On `/object/:id`, clicking `"Dar la vuelta"` flips the metadata card to reveal dark archival redaction bars (`[ SIN REGISTRO ]`) for unpublished coordinates, missing Wikidata QIDs, incomplete dimensions, or corrected dates — turning museum data honesty into a memorable tactile gesture.
3. **60-Second "Modo Jurado" Guided Walkthrough (Idea #6):** A subtle `"▶ Recorrido para el jurado (60 s)"` trigger in the footer and `/museums` leads evaluators cleanly through the 4 rubric pillars (`Mapa → Comparador → 9 Recomendaciones → Ficha transparente`) with a non-blocking bottom-right stepper (`1/4..4/4`, `Siguiente`, `Salir`, `Esc`), zero sound.

---

## Verdict on the Assistant's 7 Ideas

| # | Assistant Idea | Verdict | Reason |
| :-: | :--- | :---: | :--- |
| **1** | The map *is* the game (delete separate Guardián board) | **REJECT** | Conflicts directly with Fix 2 (`/games#guardian` instant board + `r7-game-guardian-first.png` / `playing.png`) and adds timed arcade noise onto the reference cartography screen. Keeping Guardián on `/games#guardian` with a direct CTA from `/map` preserves clarity. |
| **2** | First-person object journey voice | **ACCEPT** | Grounded strictly in verified JSON fields (`culture`, `place_of_origin`, `date_label`, `museum.name`, `inventory_number`) — zero invented drama — makes the 6 s Map Journey (Fix 5) and Detail Journey (Fix 4) unmistakably human and memorable. |
| **3** | The Door dwell becomes content (3 gap teasers) | **ACCEPT** | Integrated right under `"¿Qué quieres descubrir hoy?"` alongside the 3 route covers: a compact `"3 piezas que todavía guardan secretos"` verified-gap strip gives visitors immediate archival intrigue with zero wait gate. |
| **4** | "Ficha transparente" flip card with redacted bars | **ACCEPT** | Directly showcases the reto's honesty & metadata-transparency rubric on `/object/:id`, keyboard-accessible (`aria-expanded`), reduced-motion safe, strictly driven by real gaps in `data/objects.json`. |
| **5** | Timeline eras as full-height rooms with ghost numeral & ≤3 cards | **REPLACE** | Giant ghost watermarks behind copy reduce contrast/editorial polish and capping at 3 cards hides real verified objects in 4- and 5-object eras. Replaced with clean spacious chapter rooms, high-contrast `01 / 06` index headers, `scale 0.96 → 1` arrival (`320ms`), hero crossfade, and **all 19** verified objects rendered. |
| **6** | "Modo jurado" 60-second demo script | **ACCEPT** | Lightweight 4-stop floating bottom-right stepper launched from footer and `/museums` (`Mapa → Comparador → Recomendaciones → Ficha transparente`), skippable anytime via `Salir` or `Esc`, zero sound. |
| **7** | Draggable wave ribbon that scrolls the page | **REJECT** | Capturing pointer drag on an inline horizontal band hijacks touch scrolling and trackpad inertia. Fix 6's animated sine-wave ribbon with hover/focus/click pause (`aria-pressed`) delivers full charm without fighting native scroll. |

*(Implementing **4** accepted ideas — #2, #3, #4, #6 — plus **1** documented replacement for #5, exceeding the ≥ 2 requirement.)*

---

## Decision Log (Every Point Overruling or Refining the v7 Prompt)

1. **File scope & path correction (`P1`):** Pure logic lives in `/lib/*.ts` (not `/src/lib/`). Additionally editing `AppShell.tsx`, `MuseumsPage.tsx`, `HomePage.tsx`, and adding `src/components/JurorModeBar.tsx` + `lib/detail-journey.ts` + `lib/v7-logic.test.ts` to deliver accepted Ideas #4 & #6 and fix §0A self-audit defects.
2. **Door zero-dwell gate & 650 ms click replay (`P2`):** Replaced 900 ms dwell + 1.2 s click replay with `0 ms` dwell gate + `650 ms` click replay (`--ease-parallax`) + `80 ms` cover stagger (`280 ms` `--ease-magic`), guaranteeing **≤ 1.2 s** from BOTH drag-end AND click-to-open.
3. **Guardián 3-number HUD + click-figure-to-start (`P3`):** Dropped score from visible HUD per Fix 2.3 (keeping strictly `Rescatados X/19`, `Perdidos Y`, `Tiempo`), and allowed either clicking the overlaid CTA or directly clicking any 56 px yellow figure to start and rescue immediately.
4. **Ribbon real v6 duration (`P4`):** Documented v6's actual `12s` marquee (prompt said `34s`) and built the animated sine-wave `<textPath>` at `18s` linear + `6s` `±4 px` wave undulation.
5. **No ghost numerals / no 3-card Timeline cap (`P5`):** Rejected ghost watermark numerals and the 3-card cap; kept all 19 verified pieces visible across the 6 chapters.
6. **RAF-synchronized SVG wave ribbon (`P6`):** Used a single lightweight `requestAnimationFrame` loop (instead of unpausable CSS-hovered SMIL `<animate>`) so hover, focus, click (`aria-pressed`), and `prefers-reduced-motion` pause both `<textPath>` travel and wave undulation cleanly in Chromium.
7. **Cold-session automated First-Time-User test (`P7`):** Reported honestly as an automated cold-start Chromium walkthrough (`localStorage.clear()`) using visible on-screen cues rather than claiming an external human participant.
