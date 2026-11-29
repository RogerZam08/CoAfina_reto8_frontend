# AMATOHTLI — AI Studio Prompt v7: THE REWORK — DOOR, GUARDIÁN, AND SCROLL-LINKED TIME

You are patching **the attached v6 project**. Do not start from scratch. Do not rebuild the shell, the data, the palette, the typography, or the routes. **Patch only the files listed in § Files.**

Do not translate this prompt to Spanish. The app UI itself stays in Spanish.

**What v7 is:** v6 fixed logic bugs under the hood (the journey target, the scroll intent, the timeline bounce, the footer, Diamante as a view, the lens default, the focal geometry). The user says the visible improvement is small, and he is right: the two things he cares most about — **the Door and the Guardián** — did not land visibly. v6 tuned the Door (wash, scribe size, seam) instead of reworking it, and the Guardián is still a game you have to read the rules to understand. **v7 is a rework, not a tune-up, of exactly 5 things.** Everything else in v6 stays. If a fix below would break something that works, keep the working version, say so in the summary, and propose the fix as a documented next step. Do not ship a regression to fix a complaint.

**How to work with this prompt:** this prompt carries the assistant's ideas, verified against the v6 code. You must **contrast them with your own criteria** before coding: in `AUDIT-v7.md`, for each fix below, write whether you agree, disagree, or agree with a change — and if you disagree, say what you will do instead and why. Keep the decision log from v6 (it worked). Blind obedience is failure; a reasoned counter-proposal that you then implement is success.

---

## ADDENDUM — WHAT THE V6 SUMMARY DID NOT MEASURE (READ BEFORE CODING)

The user pasted AI Studio's v6 summary before sending v7. It was cross-checked against the v6 code. Most of its claims are true, but its self-scores are inflated and it does not measure the two things the user complains about most. Do not repeat that mistake in v7:

1. **Door: the summary never states the total time.** It says "1.2 s RAF drag animation" and "1.8 s dwell" in different lines, but never adds them: 1.2 s animation + 1.8 s dwell + cover stagger ≈ 2.5–3 s to clickable options, ~4 s from drag start — exactly what the user measured. In v7, the summary must state the total drag-end → clickable time as one number (budget ≤ 1.2 s). A component-level time is not the user's time.
2. **Guardián: the summary grades itself 8.8/10 on clarity, but the user still does not know what to do.** Its checklist proves the mechanics exist (tutorial, checklist, direct click, 0 dotted circles) — it does not prove a first-time visitor understands them. That is why v7 requires a first-time-user test with measured times instead of a checklist. Do not grade your own clarity; report the test.
3. **Journey: the summary proves the right object plays per region, but never states the duration.** The code still has `const duration = 2500;` with a 1.15× text factor. "Correct target" is not "good pace". v7 requires the ~6 s chaptered duration and the chapter swap times.
4. **Overlap: the summary says it moved the journey guide card to bottom-left "so Mesoamérica and arcs stay unobstructed", but the crowd speech bubble lives in the same bottom-left corner.** Both are `absolute bottom-3 left-3 z-40`. The summary never tests both cards at once. v7 requires the single-dock rule and a test with a hovered figure during a journey.
5. **Scribe: the summary lists `scribeH: 140 px` as a PASS.** The user hates the scribe. A feature existing is not a feature the user wants. In v7 the scribe is deleted; do not list its size as a success.

## PHASE 0 — AUDIT-V7 FIRST

Write `AUDIT-v7.md` **before coding**. It must contain, in this order:

### 0A. SELF-AUDIT OF V6 — FIND WHAT THE USER DID NOT REPORT (MANDATORY)

Do not stop at the user's friction points. **Audit your own v6 work like a stranger.** Walk through every route as a first-time visitor who has never seen the site and has never read this prompt: `/` (Door), `/home`, `/map`, `/collection` (all 4 views), `/timeline`, `/games` (all games, not just Guardián), `/museums`, and `/object/:id` (at least 3 different objects, including one vertical textile and one Cleveland piece). For each route, list every friction, bug, dead end, confusing label, slow moment, or ugly state you find — **including ones the user never reported**. Minimum **5 new findings** (fewer means you did not look). Each finding needs: what the visitor sees, file + line, severity (blocks / confuses / annoys), and fix or reason to keep. The fixes in this prompt start from the user's list; your self-audit must add to it, not repeat it.

### 0B. AUDIT THIS PROMPT (MANDATORY)

**Audit the prompt you were given.** List every instruction in this prompt that is ambiguous, contradictory, impossible to verify, or against the reto rubric (Integración, Metadatos, Recomendaciones, Variantes). For each: quote the instruction, say what is wrong with it, and propose a better version. Then implement the better version and note it in the decision log. If an instruction cannot be done as written, do not silently do something else — say so here first. A prompt that cannot be questioned produces obedient work, not good work.

### 0C. DATA-HONESTY AUDIT (MANDATORY)

Check every number, date, and label in the UI against `data/objects.json` and `data/NOTES.md`. Any claim that does not match the data — a count, a date label, a culture, a museum, a "verified" badge — must be fixed to match the data or removed. List every mismatch you find, even a one-word label. If a label is a design choice (not a data claim), say so.

### 0D. ACCESSIBILITY AUDIT (MANDATORY)

Keyboard-only walkthrough of every route (Tab, Enter, arrows, Esc): every action must be reachable and visible. Screen-reader labels on every icon-only button, every figure, every game control. Contrast of every text over an image (state the ratio). List what fails and fix it.

### 0E. THE USER'S FRICTION POINTS, VERIFIED IN CODE

1. **The v6 friction points, each verified in code** (verify each one yourself in the attached ZIP, do not copy blindly — the audit below gives you the file + line):
   - (a) **Door dwell is ~4 s, not 1.8 s.** `src/routes/DoorPage.tsx`, `finishOpeningAndDwell`: the dwell timer is 1800 ms, but it starts **after** the 1.2 s open animation (`playOpenAnimation`), and the 3 route covers then rise with stagger + their own transition. From the end of the drag to clickable options is ~1.8 s + stagger + transition ≈ 2.5–3 s; from the start of the drag it feels like ~4 s. The user measured ~4 s. Confirm the chain (animation duration + dwell + stagger) in code and state the total you measure.
   - (b) **The scribe figure is still there and the user hates it.** `src/routes/DoorPage.tsx`, `data-testid="door-push-figure"`: a 140 px line-drawn stick figure with a plumed headdress, shown at bottom centre while dragging. The user says it has nothing to do with the site and does not belong there. Confirm it exists and where it renders.
   - (c) **The closed Door is still pale/beige.** `src/routes/DoorPage.tsx`: panel artworks at `grayscale(45%) brightness(0.72)` under a `rgba(247,246,242,0.55)` gradient. The whole first screen reads as pale beige wallpaper. The user hates this background and asked for a rework, not a tuning. Confirm the wash values in code.
   - (d) **"Ver el viaje" is 2.5 s and the Bitácora hits 100% almost immediately.** `src/routes/MapPage.tsx`, journey `useEffect`: `const duration = 2500;` with an ease-in-out curve, and the typed text is `Math.floor(t * fullMsg.length * 1.15)` — the text finishes before the dot does. The user says it goes too fast and the card says 100% while he is still reading. Confirm the 2500 ms value and the 1.15 text factor.
   - (e) **Two cards stack on the same corner during a journey.** `src/routes/MapPage.tsx`: the Bitácora aside (`absolute bottom-3 left-3 z-40`, ~line 1197) and the crowd speech-bubble aside (`absolute bottom-3 left-3 z-40`, ~line 1273) occupy the **same corner**. A crowd figure activates on hover (`onMouseEnter={() => setActiveCrowdId(fig.id)}`), so hovering a figure while a journey plays stacks the white bubble over the black Bitácora. The user reports three white cards over the black one. Confirm both asides share the same position.
   - (f) **Timeline progress does not follow the scroll.** `src/routes/TimelinePage.tsx`: the scrubber lives in the page header (it scrolls away), and the vertical rail is `hidden … xl:flex` (only on very wide screens). While scrolling down the eras, there is no visible progress indicator on most screens. The bounce is fixed (linear rail, jump lock) — confirm that too — but the scroll-linked visibility is missing. Confirm.
   - (g) **Detail journey line draws all at once.** `src/components/ExpeditionThread.tsx`, `variant === 'journey'`: `useScroll({ target: containerRef, offset: ['start 75%', 'end 70%'] })` — the container is a short (h-12) div, so a tiny scroll (the container passing from 75% to 70% of the viewport) drives `pathLength` from 0.05 to 1. The user says: scroll a little and the whole line is drawn. Confirm the offset values. Also confirm `activeStep={3}` is hardcoded in `src/routes/ObjectDetailPage.tsx` (all 4 chapters lit from the start).
   - (h) **Guardián is still not understandable at first sight.** `src/routes/GamesPage.tsx` + `src/lib/guardian-game.ts`: v6 rebuilt it on the real map with a tutorial and a 19-gap checklist, but the game still starts behind a rules screen, the figures are 34 px (42 px tutorial target), and the visible economy is attention (−15), combo (×N), grace windows, and a 90 s timer — five numbers before the first click. The user still does not know what to do when he arrives. Confirm the rules screen, the figure sizes, and the visible numbers.
   - (i) **Ribbon: wave vs straight.** `src/components/ExpeditionThread.tsx`, `variant === 'ribbon'`: a straight red band at `-rotate-[0.65deg]` with a 34 s marquee. v5's version was a wave shape (the user liked the shape) with no movement; v6's is straight with movement. The user wants the wave **with** movement, or a better shape than either. Confirm the current shape in code.
5. **Your own top 3 improvements, ranked by jury impact ÷ effort. At least 1 must be your own idea, not from this prompt.** For each: what it is, why it matters, what file it touches.
6. **Decision log.** Every point where you disagree with this prompt, what you did instead, and why.
7. **Keep v6's.** Palette Direction A, Newsreader + Plus Jakarta Sans + IBM Plex Mono, `lib/images.ts` buckets 500w/960w/1280w/1920w, `data/objects.json` untouched (19 objects, Valdivia corrected, Kuba excluded, Amazonía 0). The v6 fixes that worked stay and are re-checked in § Verification: journey target per region, one-shot scroll intent, timeline jump lock + linear rail, Diamante as persistent 4th view, lens opt-in (`false`), focal geometry from the displayed image rect, blurred matte, route sheet, footer 2 px dark thread, native map wheel. Do not regress any of them.

---

## THE DESIGN SYSTEM, RESTATED (KEEP V6'S)

- **Curves, defined once in `src/index.css`:** `--ease-magic: cubic-bezier(.33, 0, 0, 1)`, `--ease-osmo: cubic-bezier(0.625, 0.05, 0, 1)`, `--ease-parallax: cubic-bezier(0.7, 0.05, 0.13, 1)`. Zero routes use a plain fade. Every transition in v7 must name its direction, duration and curve in the summary (any plain fade = FAILED).
- **No new library.** Everything with the installed `motion` package + CSS/SVG. No Three.js, no GSAP, no Lenis, no Rive, no Lottie, no WebXR, no sound.
- **Budget for the Door (new, hard):** from the end of the drag (or click) to clickable route options: **≤ 1.2 s total**. From the first paint of `/` to the visitor being able to open the door: **≤ 1 s** (no loader, no cover, no wait). State both measured times in the summary.

---

---

## THE ASSISTANT'S OWN IDEAS (FOR CONTRAST — NOT ORDERS)

The user asked for this explicitly: the assistant brings its own ideas, you bring yours, and the decision uses **both** criteria. The ideas below are the assistant's proposals, verified against the v6 code where noted. For **each** one, write in AUDIT-v7.md whether you **accept, reject, or replace** it — with your reason — and implement what you accept. Rejecting all of them without reasons is failure; accepting all of them without testing is also failure. At least 2 of the 7 must be implemented in some form (or replaced by a better idea of yours, documented the same way).

1. **The map IS the game — delete the separate Guardián board.** Instead of Guardián living on /games as its own board, the crowd lives on the **map itself**: the 19 figures on the map are already yellow/blue/red. Add one button on the map, "▶ Rescatar los 19 datos", which turns the map into game mode in place (timer bar appears, figures start walking, clicking a yellow figure rescues it). The /games page keeps only a short card linking to the map. Rationale: the user never understood that the game was a copy of the map; making it the same map removes the confusion entirely. Risk: the map page gains a mode — if the mode switch makes the map harder to use, keep the separate board and say why.
2. **The object tells its own journey, in first person.** In "Ver el viaje" and in the Detail journey, the guide text is written as the object speaking: "Salí de Mesoamérica hacia 1962. Hoy vivo en Cleveland." (only facts from the data — origin, date, museum, inventory number; nothing invented). Rationale: the current guide card reads like a catalogue line; a first-person voice is the cheapest way to make the 6-second journey feel like a story instead of a progress bar. If the voice feels wrong for a museum context, say so and keep the third person.
3. **The dwell becomes content, not waiting.** While the Door opens, instead of a timer hiding the routes, show the 3 objects with the **biggest metadata gaps** as a teaser under the question: "3 piezas que todavía guardan secretos" (each with its gap label, clickable to Detail). Rationale: the user hates waiting ~4 s; if the wait shows real content, it stops feeling like waiting. This replaces the dwell timer as a gate — the routes and the teaser appear together, as soon as the doors finish.
4. **"Ficha transparente" as a card you flip.** On Detail, the transparent file becomes a physical card: front = the object and what is known; click "Dar la vuelta" → back = what is unknown, with the unknown fields literally blanked/redacted (a black bar with "SIN REGISTRO" instead of an invented value). Rationale: transparency is currently a list; a flip makes "what we do not know" visible and memorable, and it is the reto's honesty requirement made tactile.
5. **Timeline eras as rooms, not rows.** Each era chapter is a full-height "room": one hero object at large size, the era name as a huge ghost numeral behind it, and 3 cards maximum. The visitor walks through 6 rooms. Rationale: the current Timeline is a long list with a scrubber; rooms give the scroll-linked progress (Fix 3) something to travel through, and each room is one screenshot the jury remembers.
6. **"Modo jurado": a 60-second demo script.** A single button, visible in the footer and on /museums, "▶ Recorrido para el jurado (60 s)": it walks through the reto's MUSTs in order — 2 museums (map) → equivalence table (Comparador) → recommendations (/museums) → one object detail — with one line of narration per stop and a visible "1/4 · 2/4 …" counter. Rationale: the jury has minutes, not an afternoon; a guided 60-second path through the grading criteria is worth more than any single feature. It must be skippable at any step and must never auto-play sound.
7. **The ribbon is a thread the visitor can pull.** The wave ribbon (Fix 6) is also a scroll control: dragging it downward scrolls the page down, dragging it up scrolls up — the thread literally pulls the expedition along. Rationale: it turns decoration into function and gives the "one thread" motif a use. Risk: it can fight normal scrolling — if it does, ship the wave as display-only and say why.

---

## FIX 1 — DOOR: A REAL REWORK, NOT A TUNING (HIGHEST PRIORITY)

The user asked for a rework and v6 gave him a tuning. **This time the concept changes.** The proposal below is the assistant's; you must contrast it with your own in AUDIT-v7.md and may replace it with a better concept — but "adjust the wash percentages" is not a rework and will be marked as FAILED.

**The new concept (proposal): "La sala oscura" — a dark museum hall, not two beige panels.**
1. **Background:** deep obsidian `#141413`, full-bleed. The two artworks (Valdivia figure left, Chancay textile right) are shown **in full colour, no grayscale wash** (grayscale 0%, brightness 0.9), large, as if lit by a warm spotlight cone from the top (a radial gradient, warm white, centred above each piece). The title AMATOHTLI is paper `#F7F6F2` over the dark hall, with a thin paper halo behind it for AA contrast (measure and state the ratio). The subtitle "19 piezas verificadas en dos museos del mundo. Una sola exploración." is paper at 85% opacity. The footer chip stays.
2. **The door is the gap between the two vitrines.** Dragging (or clicking) parts the two artworks sideways — left piece slides left, right piece slides right — revealing the dark hall behind them with the question "¿Qué quieres descubrir hoy?" in paper italic, lit as if by the hall's own light. The seam is a **warm light gap** (paper glow, 12 px, widening with progress). No red line anywhere. No beige anywhere.
3. **Delete the scribe figure entirely.** Remove `data-testid="door-push-figure"` and all its code. The user said it does not belong there. Its job (showing drag progress) is done by: the artworks parting 1:1 with the drag, the light gap widening, and a thin progress hairline under the grip (0 → 100%, vermilion, 2 px). Do not replace the scribe with another mascot. No mascot on the Door.
4. **Speed (the 4 s complaint).** The dwell becomes **900 ms** (not 1800 ms). The 3 route covers rise **together** (stagger 80 ms, not 120 ms + long transitions) and are clickable the moment they are visible. Total: drag end → clickable options ≤ 1.2 s. The question itself appears **during** the opening (fading in as the panels part, opacity tied to progress), not after a timer — so the visitor is already reading it when the doors finish. Delete the dwell timer as a gate: the timer may only stagger the covers, never hide the question.
5. **Keep:** drag (Pointer Events, snap 65%/35%, flick 0.5 px/ms) **and** click-to-open (v6's 1.2 s animated replay) **and** keyboard **and** `Saltar` **and** reduced-motion single button **and** `amatohtli:doorOpened`. The hint becomes "Arrastra o haz clic para abrir".
6. **Acceptance:** screenshots `r7-door-closed.png` (dark hall, two artworks in full colour, title in paper, no beige, no scribe, no red line) and `r7-door-question.png` (question + 3 routes visible). State the two measured times (first paint → openable; drag end → clickable options). If either exceeds its budget, say so and say what you will cut next — do not hide it.

## FIX 2 — GUARDIÁN: MAKE IT UNDERSTANDABLE IN 10 SECONDS, WITHOUT READING

**The problem:** v6's Guardián has a rules screen, a tutorial banner, a checklist, attention, combo, grace, and a timer — five numbers before the first click. The user arrives and does not know what to do. **Simplify radically. The test is: a person who has never seen the site must make their first rescue within 10 seconds of arriving, without reading any rules.**

**Rebuild the first minute like this (this replaces the v6 rules + tutorial flow, it does not patch it):**
1. **No rules wall.** Arriving at /games#guardian shows the **board immediately** (the real map, figures at their origins, museum vitrines on the right), with **one** big button overlaid on the board: "▶ Jugar — rescata los 19 datos". One line under it: "Haz clic en una figurita amarilla. Eso es todo." The rules, the checklist, the timer, and the score appear **after** the first click, not before.
2. **Big figures with visible labels.** Figures grow to **56 px** (from 34 px). Every yellow (pending) figure carries a **visible label of its gap** next to it, in plain words, always visible (not on hover): "Sin QID", "Fecha dudosa", "Sin procedencia", "Atribución (?)". The visitor can see what is wrong before clicking anything. Blue (rescued) figures get a ✓ and go quiet; red (lost) figures get an ✕.
3. **One verb, one result.** Clicking (or Tab + Enter on) a yellow figure **immediately** shows its Pista (one real fact, one line) in a bubble attached to that figure, the figure turns blue with a +100 pop, and the checklist ticks. That is the whole interaction. Delete from the **visible UI** (keep the logic if you must, but hide it): attention points, combo multiplier, grace windows. The visible numbers are exactly three: **rescatados X/19, perdidos Y, tiempo restante**. The 90 s timer stays but is a thin bar at the top, not a number shouting.
4. **The goal is a sentence, not a system.** The header of the game reads: "Rescata los 19 datos antes de que las figuras lleguen al museo. Cada clic en una figurita amarilla la rescata." The win screen: "¡EXPEDICIÓN COMPLETA! Rescataste 19/19 datos." + "Ver las 19 fichas →". The lose screen: "¡SE PERDIÓ EL RASTRO! Rescataste X/19." + "Intentar de nuevo". No other text on those screens.
5. **Figures must visibly walk.** While playing, pending figures move along their arcs toward the museum at a visible speed (a figure crosses its arc in ~45 s, so the threat is visible within the first 10 s). A figure that reaches the museum turns red and is counted lost, with a small "✕ llegó al museo" label. If the walking is too subtle to see, it has failed — make it obvious.
6. **Acceptance:** a first-time-user test, written in the summary as a script with measured times: (a) arrive at the game → first rescue, timed (must be ≤ 10 s, state the measured time); (b) what the visitor sees before the first click (list the visible elements — must be: board, figures with labels, one button, one line). Screenshots `r7-game-guardian-first.png` (arrival: board + button + one line, no rules) and `r7-game-guardian-playing.png` (after 3 rescues: 3 blue figures, checklist 3/19, timer bar). State honestly what the rebuild still lacks vs Don't Look Up (contagion, distractions) for the user's later server agent.

## FIX 3 — TIMELINE: THE PROGRESS MUST FOLLOW THE SCROLL

**The problem (verified, § Phase 0 f):** the scrubber scrolls away with the header and the rail only exists on xl screens. The bounce is fixed, but while scrolling there is no progress indicator.

**Build it like this:**
1. **Sticky progress bar.** Directly under the SiteHeader, a **sticky** timeline bar (`position: sticky; top: 64px; z-index: 30`) stays visible for the whole Timeline route: on the left, the current era ("03 / 06 · Formativo" etc.); in the middle, a thin progress track that fills with `scrollYProgress` of the whole Timeline container (linear, no spring); on the right, the year range of the current era. Clicking the track jumps to that era (same `jumpToEra`, same jump lock). The bar is the scrubber's new home — the header scrubber is removed (its range input moves into this bar on desktop; on mobile the bar shows era + track only).
2. **Rail on all sizes.** The vertical rail is no longer `xl`-only: it shows from `md` up, on the left edge (not right), as a thin line with 6 dots (one per era). The active dot is vermilion and larger; visited dots are filled; the line fills with scroll progress. On mobile the rail hides (the sticky bar carries the progress).
3. **Chapters arrive with the scroll (production the user asked for).** Each era chapter, as it enters: title scales 0.96 → 1 + fades (320 ms, `--ease-magic`), hero piece crossfades, cards stagger 60 ms, background tone shifts to that era's chapter colour. Keep the scroll-painted paragraph (197) and the pinned moment. The chapter must feel like it *arrives*, not like it was already there.
4. **Acceptance:** screenshot `r7-timeline-scrolled.png` taken mid-scroll (sticky bar visible, track ~50% filled, current era named, chapter arriving). Scroll from top to bottom and record the track fill at 3 points (must be monotonic increasing).

## FIX 4 — DETAIL JOURNEY: THE LINE MUST BE DRAWN BY THE SCROLL, CHAPTER BY CHAPTER

**The bug (verified, § Phase 0 g):** the journey line's `useScroll` target is the short line container itself with offset `['start 75%', 'end 70%']`, so a tiny scroll draws the whole line; `activeStep={3}` lights all chapters from the start.

**Build it like this:**
1. **Drive the line from the section.** The `useScroll` target becomes the **whole journey section** (the 4 chapter cards + the line), with offset `['start 0.85', 'end 0.5']` — the line draws across the full scroll through the section, not in the first few pixels. `pathLength` is the section's linear scroll progress, strictly monotonic.
2. **Chapters light one by one.** `activeStep` is derived from the same progress: `floor(progress * 4)` clamped to 0–3. Chapter N lights only when the scroll passes its quarter; earlier chapters stay lit, later ones stay dim. The chapter cards stagger in (60 ms each) as they light. On mobile the line is vertical and the same rule applies (top to bottom).
3. **Acceptance:** scroll through the journey section slowly and record `pathLength` + `activeStep` at 4 points (must be 0.25/1, 0.5/2, 0.75/3, 1.0/3 — monotonic, no jumps). Screenshot `r7-detail-journey-mid.png` at ~50% (line half drawn, 2 chapters lit, 2 dim).

## FIX 5 — MAP JOURNEY: SLOWER, CHAPTERED, ONE DOCK

**The bugs (verified, § Phase 0 d + e):** 2.5 s is too fast; the typed text finishes before the dot; two cards share the same bottom-left corner.

**Build it like this:**
1. **Slower, in 3 chapters.** Duration becomes **6 s**, in 3 chapters of 2 s each: (1) Origen — the dot leaves the origin, the card shows origin + culture; (2) Viaje — the dot travels the arc, the card shows the route (what is known / unknown about the journey); (3) Museo hoy — the dot arrives, the card shows museum + date + inventory. The dot **pauses 400 ms at each chapter boundary** (the card swaps text, the progress ticks). Add **pause/play** and **restart** buttons on the Bitácora, and a chapter indicator (●●○). The typed text types at a readable speed (one chapter's text per chapter, never the whole message at 1.15× speed). The % in the Bitácora header is the chapter progress, not a race to 100%.
2. **One dock, one card at a time.** The bottom-left corner becomes a **single dock slot**: only one card may occupy it. Priority: journey Bitácora (while playing) > crowd speech bubble > pin popover. Starting a journey **closes** the speech bubble and any popover (and records that it did so); closing the Bitácora frees the dock. The speech bubble, when it shows, appears **next to its figure** (anchored to the figure's position, offset up-right, clamped inside the viewport) — never in the bottom-left corner. State the rule as a comment in the code.
3. **Acceptance:** play a Mesoamérica journey and record: total duration (must be ~6 s), chapter swaps (must be 3, at ~2 s / ~4 s), and a screenshot mid-journey with **exactly one** card visible (`r7-map-journey-mid.png`). Hover a figure while a journey plays and confirm no second card appears.

## FIX 6 — RIBBON: THE WAVE, WITH MOVEMENT

**The problem (verified, § Phase 0 i):** v5's wave had the shape the user liked but no movement; v6's straight band has movement but the user does not like the shape ("una cinta así, un poquito más arriba").

**Build it like this (fuse both):**
1. **The ribbon is a wave again** — an SVG sine-wave band (the v5 wave shape, amplitude ~14 px over the full width), in vermilion, with the text **on the wave** (`textPath` along the sine path, "AMATOHTLI · RIETBERG · CLEVELAND ·" repeated). The text follows the wave's curve.
2. **And it moves.** The text scrolls along the wave path in an infinite loop (marquee, 18 s, linear), and the wave itself gently undulates (the path's control points oscillate ±4 px, 6 s ease-in-out infinite). Hover/focus pauses **both** (text and undulation); click toggles pause/play with `aria-pressed` and a visible "❚❚ / ▶" state. When paused, the full words are legible, never cut mid-word.
3. **Acceptance:** screenshot `r7-ribbon-wave.png` (wave shape visible, text on the curve). State the two durations (marquee 18 s, undulation 6 s) and the pause behaviour.

## FIX 7 — KEEP THE WINS (REGRESSION CHECKLIST, DO NOT SKIP)

Re-verify every v6 fix and list pass/fail in the summary: journey target per region (Andes/Mesoamérica/Caribe); scroll intent one-shot + fresh Inicio at top 0; timeline jump monotonic, no bounce; Diamante persistent 4th view; lens opt-in (`false`); focal boxes inside the displayed image rect (vertical Faja textil); route sheet before Collection; footer 2 px dark thread, no pink wave; native map wheel (scrollY = 0 inside, scrolls outside); `amatohtli:doorOpened` still fired; 520 ms timer still gone; `pointer-events:none` full-screen covers still none; 0 console errors, 0 broken images, 0 px horizontal overflow at 1440×900 and 390×844.

## FILES

Patch (on top of the v6 ZIP): `src/routes/DoorPage.tsx` + `src/components/DoorExpeditionThread.tsx` (Fix 1 — delete the scribe), `src/routes/GamesPage.tsx` + `src/lib/guardian-game.ts` + `src/components/CrowdFigureGlyph.tsx` (Fix 2), `src/routes/TimelinePage.tsx` (Fix 3), `src/routes/ObjectDetailPage.tsx` + `src/components/ExpeditionThread.tsx` (Fix 4), `src/routes/MapPage.tsx` (Fix 5), `src/components/ExpeditionThread.tsx` + `src/index.css` (Fix 6).
Do NOT touch: `data/objects.json`, `NEXTJS-MAPPING.md`, the palette, the typography, the image buckets, the v6 fixes listed in Fix 7 (unless a fix requires changing one — then say which and why in the decision log). No new library. No login, no price, no cart, no countdown, no invented data.

## VERIFICATION

1. Build + all existing tests + new tests: door timings (Fix 1 budgets), journey chapter timing (Fix 5: 3 chapters, ~2 s each), dock exclusivity (Fix 5: starting a journey closes the bubble), timeline sticky bar fill monotonic (Fix 3), detail journey progress monotonic (Fix 4). `tsc --noEmit` clean.
2. New screenshots, named `r7-*`, in the same `.tempmediaStorage/` folder: `r7-door-closed.png`, `r7-door-question.png`, `r7-game-guardian-first.png`, `r7-game-guardian-playing.png`, `r7-timeline-scrolled.png`, `r7-detail-journey-mid.png`, `r7-map-journey-mid.png`, `r7-ribbon-wave.png`. Do not reuse r1–r6 screenshots. Do not fake a screenshot for a feature you did not build — omit it and say why.
3. Numbers in the summary (all mandatory): door — first paint → openable, drag end → clickable options (≤ 1.2 s); Guardián — arrival → first rescue (≤ 10 s, state the measured time); journey — total duration (~6 s), chapter swap times; timeline — track fill at 3 scroll points (monotonic); detail journey — pathLength + activeStep at 4 points (monotonic); ribbon — marquee 18 s, undulation 6 s. Plus the Fix 7 regression list with pass/fail per item.
4. **First-time-user test (new, mandatory).** Write it in the summary as a script with measured times: (a) a person who never saw the site opens `/` and opens the door (timed); (b) the same person arrives at Guardián and makes their first rescue (timed, ≤ 10 s); (c) the same person plays a Mesoamérica journey and says in one sentence what happened (quote the sentence). If any step fails or needs reading the rules, say so and say what you will change next.

## OUTPUT

- The patched project as a ZIP, with the new `r7-*` screenshots inside it.
- A short summary in English: (1) AUDIT-v7.md scores vs v6 and your own top 3 (mark which 1 is your own idea); (2) the decision log — every point where you overruled this prompt, and why; (3) **your self-audit: the ≥5 new findings from §0A, each with file + line and fix, and the prompt audit from §0B (every instruction you found wrong, quoted, with your better version)**; (4) **your verdict on the assistant's 7 ideas (§ "The assistant's own ideas"): accept / reject / replace for each, with reasons, and which ≥2 you implemented**; (5) the 9 friction points: what caused each one in code, what changed; (6) the Door rework: the new concept in 3 lines, the two measured times; (7) the Guardián rebuild: the first-time-user test with measured times, and what it still lacks; (8) acceptance checklist with pass/fail per item, with the numbers from § Verification step 3; (9) performance vs v6.
- Do not add a login, a price, a shopping cart, a countdown, or any invented object, museum, date, story, or figure. If a fact is uncertain, simplify — do not invent.
