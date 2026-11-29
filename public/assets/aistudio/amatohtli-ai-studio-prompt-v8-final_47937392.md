# AMATOHTLI — AI Studio Prompt v8: THE LAST PASS — STAR GAME, ONE TIMELINE BAR, LIVING FOOTER

You are patching **the attached v7 project**. Do not start from scratch. Do not rebuild the shell, the data, the palette, the typography, or the routes. **Patch only the files listed in § Files.**

Do not translate this prompt to Spanish. The app UI itself stays in Spanish.

**What v8 is:** this is the **last version built with this team**. After v8 the project moves to the user's own server, where his team will continue it. So v8 must be **finished, honest, and handoff-ready**: every fix below must land visibly, every number in the summary must be measured (not self-graded), and anything you cannot finish must be listed as an open item with the exact file and line where the next team should start — not hidden behind a PASS.

**How to work with this prompt:** this prompt carries the assistant's ideas, verified against the v7 code. You must **contrast them with your own criteria** before coding: in `AUDIT-v8.md`, for each fix below, write whether you agree, disagree, or agree with a change — and if you disagree, say what you will do instead and why. Keep the decision log (it worked in v6 and v7). Blind obedience is failure; a reasoned counter-proposal that you then implement is success.

---

## PHASE 0 — AUDIT-V8 FIRST, BEFORE TOUCHING ANY COMPONENT (MANDATORY)

Write `AUDIT-v8.md` **before coding**. It must contain, in this order:

### 0A. SELF-AUDIT OF V7 — FIND WHAT THE USER DID NOT REPORT (MANDATORY)

v7's self-audit found a real bug the user never reported (chapters truncated, 2 objects hidden). Do it again. **Audit your own v7 work like a stranger.** Walk through every route as a first-time visitor who has never seen the site and has never read this prompt: `/` (Door), `/home`, `/map`, `/collection` (all 4 views), `/timeline`, `/games` (all games), `/museums`, and `/object/:id` (at least 3 different objects, including one vertical textile and one Cleveland piece). For each route, list every friction, bug, dead end, confusing label, slow moment, or ugly state you find — **including ones the user never reported**. Minimum **5 new findings** (fewer means you did not look). Each finding needs: what the visitor sees, file + line, severity (blocks / confuses / annoys), and fix or reason to keep.

### 0B. AUDIT THIS PROMPT (MANDATORY)

**Audit the prompt you were given.** List every instruction in this prompt that is ambiguous, contradictory, impossible to verify, or against the reto rubric (Integración, Metadatos, Recomendaciones, Variantes). For each: quote the instruction, say what is wrong with it, and propose a better version. Then implement the better version and note it in the decision log. If an instruction cannot be done as written, do not silently do something else — say so here first.

### 0C. THE USER'S V7 FRICTION POINTS, VERIFIED IN CODE

Verify each one yourself in the attached ZIP, do not copy blindly — the audit below gives you the file + line:
   - (a) **Ribbon pause button must not exist.** `src/components/ExpeditionThread.tsx`, `data-testid="ribbon-pause-btn"` (~line 190): a visible button reading "Pausar" / "Reanudar" sits at the right end of the ribbon. The user says it should not be there. Confirm it exists.
   - (b) **Timeline has two progress systems.** `src/routes/TimelinePage.tsx`: a sticky bar `data-testid="timeline-sticky-bar"` (`sticky top-16`, ~line 238) **and** a portaled vertical rail `data-testid="timeline-vertical-rail"` (~line 381). Two bars doing the same job. The user says it makes no sense. Confirm both exist.
   - (c) **Guardián is still a timer clicker, not a star game.** `src/routes/GamesPage.tsx` + `lib/guardian-game.ts`: the engine still has `attention` (0..100), `combo` (1..5), `phase: 'rules'`, and a 90 s tick. The visible game is: click yellow figures before a timer runs out. The user wants the star mini-game of the site, inspired by board games (chess / shogi): turns, strategy, pieces that work for you. Confirm the timer + attention + combo economy in code.
   - (d) **Geography game is multiple choice, not interactive.** `src/routes/GamesPage.tsx`, "¿De dónde viene? ¿Dónde está hoy?": the visitor picks a region from buttons (`setGuessRegion`) and a museum from buttons (`setGuessMuseum`), then submits. No map, no drag, no arc. Confirm both button groups.
   - (e) **Footer is empty.** `src/components/layout/SiteFooter.tsx` (47 lines): wordmark + one paragraph + nav links + two small lines. No graphic, no life, no crowd, no credits. The user says the bottom is very empty. Confirm.
   - (f) **Door title sits on a card.** `src/routes/DoorPage.tsx` (~line 627): the AMATOHTLI title is inside a `rounded-[14px] px-7 py-5` obsidian panel ("obsidian halo"). It reads as a floating card over the image, not as type on the image. Confirm.
   - (g) **Door background images are the same two.** `src/routes/DoorPage.tsx`: left panel Valdivia figure, right panel Chancay textile, `grayscale(0) brightness(0.9)`. The user does not like these background images. Confirm which two artworks are used and their treatment.
   - (h) **No new content section yet.** v7 added tools (Juror Mode bar, Ficha flip card, gap teasers) but no new **content section** on Home. Confirm by listing Home's sections.

### 0D. KEEP V7'S

Palette Direction A, Newsreader + Plus Jakarta Sans + IBM Plex Mono, `lib/images.ts` buckets 500w/960w/1280w/1920w, `data/objects.json` untouched (19 objects, Valdivia corrected, Kuba excluded, Amazonía 0). The v7 fixes that worked stay and are re-checked in § Verification: Sala oscura door (no scribe, 0 dwell, 650 ms replay), 56 px Guardián figures with gap labels, sticky timeline bar + linear rail, scroll-linked Detail journey with first-person voice, 6 s 3-chapter map journey with single dock, wave ribbon, Ficha flip card, Juror Mode, Comparador, Taller. Do not regress any of them.

---

## THE DESIGN SYSTEM, RESTATED (KEEP V7'S)

- **Curves, defined once in `src/index.css`:** `--ease-magic: cubic-bezier(.33, 0, 0, 1)`, `--ease-osmo: cubic-bezier(0.625, 0.05, 0, 1)`, `--ease-parallax: cubic-bezier(0.7, 0.05, 0.13, 1)`. Zero routes use a plain fade. Every transition in v8 must name its direction, duration and curve in the summary (any plain fade = FAILED).
- **No new library.** Everything with the installed `motion` package + CSS/SVG. No Three.js, no GSAP, no Lenis, no Rive, no Lottie, no WebXR, no sound.
- **Handoff rule (new):** anything you do not finish goes in the summary under "Open items for the server team", with file + line and one sentence on how to continue it. A missing feature reported as PASS is a failed delivery.

---

## THE ASSISTANT'S OWN IDEAS (FOR CONTRAST — NOT ORDERS)

The user asked for this explicitly in v7 and it worked: the assistant brings its own ideas, you bring yours, and the decision uses **both** criteria. For **each** idea below, write in AUDIT-v8.md whether you **accept, reject, or replace** it — with your reason — and implement what you accept. At least 3 of the 7 must be implemented in some form (or replaced by a better idea of yours, documented the same way).

1. **Guardián as a turn-based board game (chess / shogi logic).** See Fix 3 — this is the core idea of v8. Turns instead of a timer; rescued figures become guardians that slow their neighbours (inverted contagion: in Don't Look Up doubt spreads, here trust spreads).
2. **Geography as drag-and-drop on the real map.** See Fix 4 — drag the object to its origin and to its museum; the arc draws itself.
3. **The footer as a living strip: the crowd walks across it.** See Fix 5 — tiny figures walking toward two museum icons, infinite loop, using the existing `CrowdFigureGlyph`.
4. **"Voces del archivo" as the new Home section.** See Fix 6 — three objects speaking in first person, reusing the v7 first-person voice.
5. **Door: swap the pale textile for the Maya panel.** See Fix 1 — the strongest image in the set becomes the right door panel.
6. **Ribbon pauses itself when off-screen.** See Fix 2 — `IntersectionObserver` pauses the marquee when the ribbon leaves the viewport, so no button is ever needed.
7. **A handoff page for the server team.** Add `/colofon` (linked from the footer): what the data is, where it came from, what is verified and what is not, the audit history (v4–v8 scores), the known open items, and the credits (Wikimedia Commons, Museum Rietberg, Cleveland Museum of Art, CC0). One page, honest, no marketing. Rationale: the project moves to the user's server next; the next team needs the truth in one place, not scattered across 5 audit files.

---

## FIX 1 — DOOR: KEEP THE DARK HALL, FIX THE TWO THINGS THAT STILL BOTHER THE USER, AND MAKE IT ALIVE

The v7 rework worked (dark hall, no scribe, fast). Two things remain, plus the user's new idea below (point 3) — the Door must feel alive, not like two still photographs.

1. **The title must not sit on a card.** Remove the `rounded-[14px] px-7 py-5` obsidian panel behind AMATOHTLI. The title sits **directly on the image**, in paper `#F7F6F2`, with a soft vertical gradient scrim behind the text only (dark at the centre, transparent at the edges — a gradient, not a box). The subtitle keeps the same treatment. Measure and state the contrast ratio of the title over the image (must be ≥ 7:1). If the ratio fails on the lightest part of the image, darken the image locally with a radial vignette — never bring back the card.
2. **Swap the right panel image.** The right panel is the Chancay textile — pale, busy, and the image the user dislikes as a background. Replace it with the **Maya limestone panel (cleveland-1962-32)** — the most dramatic image in the set, dark carved stone, already the hero elsewhere. Left panel stays Valdivia. Both panels keep `grayscale(0) brightness(0.9)` and the warm spotlight cones. The two bottom caption chips become **one** centred line: "Figura Valdivia · c. 2300–2000 a. C. — Panel maya · c. 795 d. C." (update the museum names if the data says otherwise — check `data/objects.json`, do not invent).
3. **THE LIVING DAMASK (the user's new idea — highest priority within this fix).** The background behind and around the door panels is no longer a flat dark field. It is a **living damask pattern built from our own glyphs** — NOT the iStock stock pattern the user showed as a reference (that image is licensed stock, "Bajo licencia", and must not be used or copied). Build the pattern as an SVG `<pattern>` from 4 glyphs drawn in the site's own line style (the same stroke style as `CrowdFigureGlyph`): (a) a Valdivia figurine silhouette, (b) a Maya glyph block, (c) a Chancay textile diamond motif, (d) a gold piece (nose ring / pectoral). Tile it across the full Door screen at **8–12% opacity** in paper/vermilion on obsidian, so it reads as texture, not as clutter. Then make it alive, in three layers:
   - **(a) The pattern drifts:** the whole tiled layer moves diagonally, very slowly (one tile width per ~60 s, linear, infinite), so the background is never frozen.
   - **(b) Figures walk across it:** 5–7 larger figures (56–72 px, the same line style, in paper at 60–80% opacity) stroll across the screen at different depths and speeds (crossing in ~25–45 s each, linear, wrapping around the edges), each with a 2-frame walk bob (translateY ±2 px, 600 ms) and legs/arms that swing with the walk. They walk **behind** the door panels and the title, never over the text. They are the Two26 cats: small, charming, alive, drawn by hand in the same style as the map figures.
   - **(c) They react to the visitor:** the nearest figure's head turns toward the pointer (rotate the head group ±15° toward the cursor), and when the pointer rests, the nearest figure drifts gently toward it (max 40 px, 1.2 s, `--ease-osmo`) and then resumes walking. On touch devices there is no pointer — the figures simply walk. Reduced motion: pattern static, figures standing still (no walk, no drift).
   - **Draw 2 new glyphs for this (mandatory):** a walking Valdivia figure mid-stride (legs apart, one arm forward) and a walking Maya scribe with staff — in the same line style as the existing figures. If a glyph looks wrong, say so and ship the one that works; do not ship a broken drawing.
   - **Budget:** the whole living layer (pattern + walkers + pointer) must add **≤ 15 KB gzip** of JS and zero images (SVG only). No video, no canvas, no new library.
4. **Acceptance:** screenshots `r8-door-closed.png` (title directly on image, no card, Maya panel right, damask visible, walkers visible) and `r8-door-question.png` (damask + walkers still alive behind the question). State the measured title contrast ratio, the two measured times (first paint → openable; drag end → clickable options, still ≤ 1.2 s), the pattern opacity, the walker count and speeds, and the added JS size. A still screenshot that shows no walkers is a failed delivery — the walkers must be visible in the screenshot.

## FIX 2 — RIBBON: DELETE THE BUTTON, KEEP THE PAUSE

**The bug (verified, §0C a):** the visible "Pausar / Reanudar" button at the ribbon's right end. The user says it should not be there.

**Build it like this:**
1. **Delete `ribbon-pause-btn` entirely** — the button, its label, its `aria-pressed` state. No visible control on the ribbon, ever.
2. **Pause survives, invisibly:** (a) hover or focus on the ribbon pauses both the marquee and the undulation; (b) `prefers-reduced-motion` renders the ribbon static; (c) an `IntersectionObserver` pauses the animation whenever the ribbon is off-screen (so it never burns motion the visitor cannot see) and resumes when it re-enters. The ribbon region stays focusable with an `aria-label` explaining "Cinta en movimiento; se pausa al pasar el cursor por encima".
3. **Acceptance:** screenshot `r8-ribbon-wave.png` (wave shape, text on the curve, **no button**). Grep for `ribbon-pause-btn` must return 0 hits. State the three pause conditions in the summary.

## FIX 3 — GUARDIÁN: THE STAR GAME — TURN-BASED, CHESS / SHOGI LOGIC (HIGHEST PRIORITY)

**The problem (verified, §0C c):** Guardián is a 90-second timer clicker with an attention/combo economy. The user wants the star mini-game of the site, and suggests board games (chess, shogi) as the model. This is the biggest fix in v8.

**Rebuild it as a turn-based strategy game on the real map (this replaces the timer engine, it does not patch it):**

1. **Turns, not a timer.** Delete the 90 s countdown, the `attention` economy, and the `combo` multiplier from the visible game (the engine in `lib/guardian-game.ts` is rewritten as a round state machine; keep the old functions only if a test needs them, otherwise delete them and update the tests). The game runs in **rounds**: each round, every pending figure advances **one step** along its arc toward the museum. The crowd reaches the museums in **12 rounds** — that is the deadline, shown as "RONDA 4 / 12", not as a clock. Between rounds the board waits for the visitor. No ticking, no rush.
2. **Three actions per round.** Each round the visitor gets **3 Pistas** (shown as 3 dots that empty as they are used). Clicking a yellow figure spends one Pista and rescues it (figure turns blue, +100, checklist ticks, the Pista bubble shows its real fact). When the 3 Pistas are spent, the visitor presses **"Terminar ronda →"** and the figures advance one step. The round banner reads: "RONDA 3 — Las figuras avanzan un paso. Te quedan 2 Pistas."
3. **Rescued figures work for you (shogi logic — the core idea).** A rescued (blue) figure **slows its neighbours**: any pending figure within one arc-step of a blue figure does **not** advance that round (it is "convinced" and waits). This is the inverted contagion from Don't Look Up: there, doubt spreads and the crowd turns; here, trust spreads and the crowd holds. Show it visibly: a blue figure has a soft blue halo, and the figures it holds show a small "✋" (held) marker that round. The strategy is therefore real: rescue figures in clusters to hold the crowd, not one by one at random.
4. **Win and lose are sentences, not systems.** Win: "¡EXPEDICIÓN COMPLETA! Rescataste 19/19 datos en N rondas." Lose (5 figures reach a museum): "¡SE PERDIÓ EL RASTRO! 5 figuras llegaron al museo sin su dato." Both screens offer "Jugar de nuevo" and "Ver las 19 fichas →". The visible numbers are exactly four: **rescatados X/19, perdidos Y/5, ronda N/12, Pistas ●●●**.
5. **The board must read as a board.** Full-width board (not a narrow card), figures **64 px** with their gap labels always visible, the two museum vitrines on the right, the checklist as a side panel (desktop) / below (mobile), the round banner on top. A figure's next step is shown as a faint dotted step ahead of it, so the visitor can see where the crowd will move before pressing "Terminar ronda".
6. **Acceptance:** a first-time-user test, written in the summary as a script with measured times: (a) arrive at the game → first rescue, timed (must be ≤ 10 s, state the measured time); (b) a visitor who plays 3 rounds can explain the strategy in one sentence (quote the sentence — if they cannot, the game is not understandable yet). Screenshots `r8-game-guardian-first.png` (arrival: board, round banner, 3 Pista dots, no timer) and `r8-game-guardian-round.png` (mid-game: blue figures with halos, held figures marked, checklist ticking). State honestly what the rebuild still lacks vs Don't Look Up and vs chess (no piece types, no opponent AI) for the server team.

## FIX 4 — GEOGRAPHY GAME: DRAG THE OBJECT ONTO THE MAP

**The problem (verified, §0C d):** "¿De dónde viene? ¿Dónde está hoy?" is two groups of multiple-choice buttons. It is the second game and it feels like a quiz, not an expedition.

**Rebuild it like this:**
1. **Drag-and-drop on the real map.** A round shows one object card (image + title, no origin, no museum). The visitor **drags the card onto the map**: first onto its **region of origin** (Mesoamérica / Andes / Caribe / Amazonía), then onto its **museum** (Rietberg Zürich / Cleveland). Dropping on the right place snaps the card there, draws the arc origin → museum, and reveals the first-person sentence ("Salí de Mesoamérica rumbo a Estados Unidos…"). Dropping on the wrong place shakes once (120 ms, `--ease-osmo`) and the card returns to the tray — no penalty beyond the miss, the streak resets.
2. **Keyboard fallback (mandatory, not optional).** Every drag has a keyboard path: Tab to the card, Enter to "pick it up", arrow keys to move between the 6 drop zones (4 regions + 2 museums), Enter to drop. The existing multiple-choice buttons become the fallback only if drag cannot be implemented accessibly — do not ship drag without the keyboard path.
3. **Streaks and progress.** A visible streak ("Racha ×3") and a round counter ("3 / 6"), with the same 6-round structure. Correct drops add +100, a 3-streak adds a "Explorador" badge on the Passport. Keep the shutter-wave round swap.
4. **Acceptance:** screenshot `r8-game-geography-drag.png` (card mid-drag over the map, arc half-drawn). Keyboard-only walkthrough of one full round, stated pass/fail. State the drop-zone hit areas (must be ≥ 44 px).

## FIX 5 — FOOTER: MAKE THE BOTTOM ALIVE (TWO26'S FOOTER, NOT A COPY)

**The problem (verified, §0C e):** the footer is 47 lines: wordmark, one paragraph, links, two small lines. The bottom of the site feels empty.

**Rebuild it like this (inspired by the Two26 footer from the scraping research — huge graphic + one living gesture, not a copy):**
1. **The crowd walks across the footer.** A strip at the top of the footer shows the 19 figures (reusing `CrowdFigureGlyph`, small, ~28 px) walking slowly left-to-right in an infinite loop toward two small museum icons at the right end, on top of a faint thread line. One loop ≈ 40 s, linear, pauses on hover. This is the living element the user asked for — small, well made, and made of the site's own figures, not decoration from elsewhere.
2. **The wordmark becomes the graphic.** Below the walking strip, a huge "AMATOHTLI" wordmark (Newsreader, ~120 px desktop, clipped to the footer, 8% opacity ink) as the background graphic, with the real content on top: the one-line description, the nav links, the **"▶ Recorrido para el jurado (60 s)"** button, and a **"Colofón →"** link (see Idea #7).
3. **Real credits, not placeholder lines.** The bottom line names the sources honestly: "Imágenes: Wikimedia Commons (CC0) · Museum Rietberg Zürich · Cleveland Museum of Art · Datos: Wikidata · CoAfina 2026 · Reto 08". If a credit is uncertain, omit it rather than invent it.
4. **Acceptance:** screenshot `r8-footer.png` (walking figures visible, huge wordmark, credits, Juror button). The footer must not add vertical height beyond ~320 px desktop.

## FIX 6 — NEW SECTION: "VOCES DEL ARCHIVO" (HOME)

**The problem (verified, §0C h):** v7 added tools, not a content section. The user asked for a new section and it still has not happened.

**Build it like this:**
1. **"Voces del archivo"** goes on Home, directly after the three route cards. Three quote cards, each one object speaking in first person (reuse the v7 first-person voice from `lib/detail-journey.ts` — only verified facts: origin, date, material, museum, inventory). Each card: the object's image (500w), its one-line voice ("Salí de Mesoamérica hacia 1962. Hoy vivo en Cleveland."), its name + date + museum, and a link "Abrir su ficha →" to Detail. The three objects: one Maya (Mesoamérica), one Valdivia (Formativo), one textil (Oro y el Textil) — one per route, so the section mirrors the routes.
2. **The section is quiet, not loud:** paper background, no dark room, no animation beyond a 320 ms stagger on entry. It must feel like a reading room, not a game.
3. **Acceptance:** screenshot `r8-home-voces.png`. State the three objects chosen and the source of each sentence (must be `data/objects.json` fields, listed per card).

## FIX 8 — TIMELINE: THE TWO26 SERVICES-PATH FLOW (BOOM ENTRANCES)

**What the user showed (and what was missed before):** on Two26's services page, one orange line draws itself down the page as you scroll (scroll-scrubbed path drawing), and each service **appears with a boom** — its big title, its little drawing (pencil, cube, browser, camera), and its speech-bubble note pop in together as one choreographed moment. The honest record: the Dot audit named this (`initServicesPathAnimation`, scrub 1.2, `top 70%` → `bottom 70%`) and the v4 research described it, but it was never transferred to Amatohtli's Timeline. v8 transfers it now.

**Build it like this:**
1. **The thread draws with the scroll (scrub, not autoplay).** The Timeline's vertical thread is a single SVG path down the whole page. Its `pathLength` is driven **directly by scroll progress** (linear, no spring, no autoplay): at the top of the page the thread is 0% drawn, at the bottom it is 100% drawn. The drawing tip is a **small vermilion dot** (8 px) at the leading edge — not a figure, not a pencil, not a mascot. Scrub 1.2 (`top 70%` → `bottom 70%`, the Two26 calibration). The sticky bar (Fix 2's survivor) shows the same progress as a number ("03 / 06") — the thread and the bar must always agree.
2. **Each era arrives with a boom.** When the scroll reaches an era chapter, its contents pop in **together, in one moment** (not staggered one by one): the era title (scale 0.86 → 1 + rotate −2° → 0, 300 ms, `--ease-osmo`), the hero piece (same pop, 60 ms later), and a small speech-bubble note beside it with the "Por qué importa" line (same pop, 120 ms later, bubble styled like the Two26 bubbles: paper fill, thin ink outline, slight −2° tilt). The whole era appears as one "boom", then stays still. The previous era does not re-animate when scrolling back up (once only, `viewport={{ once: true }}`).
3. **Each era gets its own little drawing.** Like Two26's pencil/cube/browser icons: one small line drawing per era, in the site's line style, sitting next to the era title: Formativo = Valdivia figurine; Preclásico = glyph block; Intermedio = textile diamond; Clásico = Maya glyph; Posclásico = gold piece; Sin fecha = a "?" in a circle. Draw them as inline SVG (≤ 2 KB each, reuse the damask glyphs from Fix 1 where they fit). These drawings are the era's face — the visitor should recognise the era by its drawing before reading the title.
4. **Acceptance:** screenshot `r8-timeline-boom.png` taken mid-scroll (thread half-drawn with the vermilion dot at its tip, one era mid-boom, bubble visible). Scroll from top to bottom and record thread `pathLength` at 3 points (must be monotonic increasing, matching the sticky bar's %). State the boom duration (300 ms) and confirm each era animates once only.

## FIX 7 — KEEP THE WINS (REGRESSION CHECKLIST, DO NOT SKIP)

Re-verify every v7 fix and list pass/fail in the summary: Sala oscura door (no scribe, 0 dwell, 650 ms replay, drag end → clickable ≤ 1.2 s); Guardián 56 px figures with gap labels (now superseded by Fix 3 — note the supersede explicitly); sticky timeline bar (now the ONLY progress system — note the rail deletion); scroll-linked Detail journey with first-person voice; 6 s 3-chapter map journey with single dock; wave ribbon (now without button); Ficha flip card; Juror Mode; Comparador; Taller; Diamante persistent; lens opt-in; focal boxes inside the displayed image rect; route sheet; footer 2 px thread (superseded by Fix 5 — note it); native map wheel; `amatohtli:doorOpened` still fired; 520 ms timer still gone; `pointer-events:none` full-screen covers still none; 0 console errors, 0 broken images, 0 px horizontal overflow at 1440×900 and 390×844.

## FILES

Patch (on top of the v7 ZIP): `src/routes/DoorPage.tsx` + `src/components/CrowdFigureGlyph.tsx` + new `src/components/LivingDamask.tsx` (Fix 1), `src/components/ExpeditionThread.tsx` + `src/index.css` (Fix 2), `src/routes/GamesPage.tsx` + `lib/guardian-game.ts` + `lib/guardian-game.test.ts` + `src/components/CrowdFigureGlyph.tsx` (Fix 3), `src/routes/GamesPage.tsx` + `lib/explorer-game.ts` (Fix 4), `src/components/layout/SiteFooter.tsx` + `src/components/layout/AppShell.tsx` (Fix 5), `src/routes/HomePage.tsx` (Fix 6), `src/routes/TimelinePage.tsx` + `src/components/ExpeditionThread.tsx` (Fix 8), new `src/routes/ColophonPage.tsx` + `src/App.tsx` (Idea #7, if accepted).
Do NOT touch: `data/objects.json`, `NEXTJS-MAPPING.md`, the palette, the typography, the image buckets. No new library. No login, no price, no cart, no countdown, no invented data. **The 90 s timer is deleted in Fix 3 — do not keep a countdown anywhere in the game.**

## VERIFICATION

1. Build + all existing tests (updated for the round state machine) + new tests: round advance (figures move one step per round, held figures do not move), Pista count (3 per round, refill on new round), win at 19/19, lose at 5 lost, geography drop zones (correct/incorrect), ribbon pause conditions (hover, reduced-motion, off-screen), footer crowd loop. `tsc --noEmit` clean.
2. New screenshots, named `r8-*`, in the same `.tempmediaStorage/` folder: `r8-door-closed.png`, `r8-door-question.png`, `r8-ribbon-wave.png`, `r8-game-guardian-first.png`, `r8-game-guardian-round.png`, `r8-game-geography-drag.png`, `r8-footer.png`, `r8-home-voces.png`, `r8-timeline-one-bar.png`, `r8-timeline-boom.png`, `r8-colophon.png` (if Idea #7 accepted). Do not reuse r1–r7 screenshots. Do not fake a screenshot for a feature you did not build — omit it and say why.
3. Numbers in the summary (all mandatory): door — title contrast ratio (≥ 7:1), first paint → openable, drag end → clickable options (≤ 1.2 s), damask pattern opacity (8–12%), walker count (5–7) and crossing times, added JS for the living layer (≤ 15 KB gzip); Guardián — arrival → first rescue (≤ 10 s, measured), rounds to win in a test playthrough, figures held by blue neighbours in that playthrough; geography — drop-zone size (≥ 44 px), keyboard walkthrough pass/fail; timeline — one progress system only (grep for `timeline-vertical-rail` = 0), thread `pathLength` at 3 scroll points (monotonic, matching the sticky bar), boom duration (300 ms), each era animates once only; ribbon — grep for `ribbon-pause-btn` = 0; footer — height in px (≤ 320 desktop); Voces — the 3 objects + the data fields behind each sentence.
4. **First-time-user test (mandatory, as in v7).** Write it in the summary as a script with measured times: (a) a person who never saw the site opens `/` and opens the door (timed); (b) the same person arrives at Guardián and makes their first rescue (timed, ≤ 10 s) and explains the strategy in one sentence after 3 rounds (quote the sentence); (c) the same person plays one geography round by drag and one by keyboard. If any step fails or needs reading the rules, say so and say what you will change next.
5. **Open items for the server team (mandatory).** Everything not finished, with file + line and one sentence on how to continue it. This section must exist even if it says "none".

## OUTPUT

- The patched project as a ZIP, with the new `r8-*` screenshots inside it.
- A short summary in English: (1) AUDIT-v8.md scores vs v7 and your own top 3 (mark which 1 is your own idea); (2) the decision log — every point where you overruled this prompt, and why; (3) your self-audit: the ≥5 new findings from §0A, each with file + line and fix, and the prompt audit from §0B; (4) your verdict on the assistant's 7 ideas: accept / reject / replace for each, with reasons, and which ≥3 you implemented; (5) the 8 friction points: what caused each one in code, what changed; (6) the Guardián rebuild: the turn-based rules in 5 lines, the first-time-user test with measured times and the quoted strategy sentence, and what it still lacks; (7) acceptance checklist with pass/fail per item, with the numbers from § Verification step 3; (8) performance vs v7; (9) **open items for the server team**.
- Do not add a login, a price, a shopping cart, a countdown, or any invented object, museum, date, story, or figure. If a fact is uncertain, simplify — do not invent.
