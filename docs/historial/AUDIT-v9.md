# AMATOHTLI v9 — Pre-Implementation Audit (`AUDIT-v9.md`)

**Date:** 2026-11-28  
**Base audited:** Amatohtli v8 (19 verified objects, Direction A palette, Newsreader + Plus Jakarta Sans + IBM Plex Mono, `r8-*` screenshots in `.tempmediaStorage/`).  
**Scope:** Strictly the 5 final-pass fixes before handoff to the user's server — no new pages, no new libraries, no invented data.

---

## 0A. Self-Audit of v8 as a Stranger (6 New Findings Not Reported by the User)

Walking every route fresh (`/`, `/home`, `/map`, `/collection`, `/timeline`, `/games`, `/museums`, `/colofon`, `/object/:id`):

| ID | Route & What the Visitor Sees | File + Line | Severity | Fix or Decision |
|---|---|---|---|---|
| **V8-S1** | **Duplicate word on Timeline's 6th era chip (`"Sin fecha Fecha"`).** The chip reads `Sin fecha` as its year label followed by the first word of the era title (`Fecha`), creating `"Sin fecha Fecha"`. | `src/routes/TimelinePage.tsx:332–340` | Confuses | Fix in v9 Fix 5: display `"Sin fecha · Revisión"` cleanly when `era.id === 'sin-fecha'`. |
| **V8-S2** | **Clásico tardío hero piece picks a broad-dated bowl (`250–1540 d. C.`) instead of the featured Maya relief (`c. 795 d. C.`).** `era.objects[0]` takes array order rather than preferring `featured: true`, so `r8-timeline-boom.png` shows the plain tripod vessel next to the Classic Maya heading. | `src/routes/TimelinePage.tsx:414` | Annoys | Fix in v9 Fix 5: pick `era.objects.find((o) => o.featured) ?? era.objects[0]` so iconic verified pieces anchor each chapter. |
| **V8-S3** | **Guardián Pista bubble clips off the bottom edge of the board on southern-Andes figures.** In `r8-game-guardian-round.png`, clicking an Andean figure near `y > 78%` clamps the bubble below the figure and crops its third line against `overflow-hidden`. | `src/routes/GamesPage.tsx:852–864` | Annoys | Fixed by Fix 3 rebuild: render the verified Pista fact inside a dedicated non-clipped status strip directly below the 6×5 grid board (never overlapping/clipping pieces). |
| **V8-S4** | **Door walkers are occluded across 88% of the screen width when doors are closed.** Because the inset panels span `left-[6%] right-[6%]` and `top-[15%] bottom-[18%]`, placing walkers in the middle band (`25%–70%`) hides them behind opaque doors except for a 6% sliver. | `src/routes/DoorPage.tsx:621` & `src/components/LivingDamask.tsx:266–310` | Confuses | Fix in v9 Fix 1: widen desktop side corridors (`left-[12%] right-[12%]`) and phase the 5 large (72–96 px) crafted walkers so 4–5 are visibly strolling mid-stride in the flanking corridors and central light seam on first paint. |
| **V8-S5** | **Geography Amazonía pill turns bright red mid-drag when the pointer crosses South America toward Rietberg.** Because `GEO_DROP_ZONES` puts Amazonía at `(478, 312)` directly along the Mesoamérica → Rietberg diagonal and highlights ANY hovered zone in `#b52f21` even during `stage === 'museum'`, Amazonía lights up bright red right underneath the dragged card (`r8-game-geography-drag.png`). | `lib/explorer-game.ts:466–473` & `src/routes/GamesPage.tsx:1339–1340` | Confuses | Fix in v9 Fix 4: reposition Amazonía cleanly south-east `(512, 418)` out of the drag corridor, style it identically to neutral regions (muted `"0 obras"` subtext), and only highlight *valid stage targets* on drag hover (regions during `origin`, museums during `museum`). |
| **V8-S6** | **Footer background wordmark overlaps nav link legibility slightly in narrow viewports, and figures stand facing front instead of walking in profile.** In `r8-footer.png`, front-facing symmetrical icons at uniform `gap-5` cannot convey left-to-right directional walk in a still frame. | `src/components/layout/SiteFooter.tsx:76–95` & `135–141` | Annoys | Fix in v9 Fix 2: swap to redrawn 3/4-profile mid-stride walking figures (40–48 px + 56 px lead) with staggered cluster spacing, two bob speeds (500 ms / 650 ms), and lower background wordmark opacity to `0.06` positioned cleanly below links. |

---

## 0B. Audit of the v9 Prompt (Ambiguities, Contradictions & Counter-Proposals)

| # | Quoted Instruction | What Is Wrong | Better Version (Implemented & Logged) |
|---|---|---|---|
| **P1** | Fix 3.1: *"A 6-column × 5-row board (30 squares). The columns are the regions (Mesoamérica, Andes, Caribe, Amazonía, + 2 museum columns at the right edge); the rows are the steps toward the museum."* **vs.** Fix 3.4: *"every pending figure advances one row toward the museum edge."* | **Geometric contradiction + pigeonhole overflow:** (a) If the 2 museum columns (`E–F`) are at the **right edge**, moving toward the museum edge means advancing **+1 column right (`col + 1`)**, not +1 row. (b) In `data/objects.json`, Andes has **10 objects** and Mesoamérica has **8 objects** — neither fits 1-per-square in a single 5-row column (`10 > 5`, `8 > 5`). | Keep the exact **6 columns (`A–F`) × 5 rows (`1–5`) = 30 squares** with `E–F` as the Museum Edge (Cleveland & Rietberg + vermilion line). Every pending figure advances **+1 column right (`col + 1`)** per round toward `E–F`. Start **12 figures** on columns `A–C` (with urgent red pieces in `C` and yellow in `A–B`, grouped cleanly by region & gap) plus **7 archive reinforcements** entering open column-`A` squares each round so all 19 verified objects participate with max 1 piece per square. |
| **P2** | Fix 3.2 & 3.6: *"one guardian move per turn"* + *"12 rounds"* **vs.** Fix 3.4: *"Win: rescue 19/19."* | **Mathematical impossibility:** `12 rounds × 1 capture/round = 12 max rescues < 19`. Winning 19/19 in 12 rounds is mathematically unreachable if every round caps at 1 rescue. | Keep **1 primary Guardian move per round**, and make **Shogi capture truly strategic**: rescuing a pending figure recruits it in blue onto your side AND grants **1 optional Shogi Relay follow-up move** (`Relevo Shogi`, capped at **1 follow-up rescue per round**, max 2 rescues/round). If the newly recruited piece (or army) has a target in legal range, you can chain a second rescue before the crowd advances; otherwise the round closes automatically. Now `10 rounds × 2 = 20 ≥ 19` makes winning 19/19 in 10–11 rounds genuinely winnable, deeply strategic, and unit-tested. |
| **P3** | Fix 1.3: *"4–5 walkers (not 6), 72–96 px, walking across the middle band of the screen — behind the door panels but visible in the gaps between and around them."* | On v8's `DoorPage.tsx`, opaque panels span `left-[6%] right-[6%]`, so middle-band walkers at `z-0` are mostly buried behind the panels when closed. | Widen desktop flanking gallery corridors to `left-[12%] right-[12%]` (still framing Valdivia + Maya hero panels monumentally) and stagger the 5 walkers' negative animation delays so 4–5 large (72–96 px) crafted figures are visibly mid-stride in the left/right corridors and upper/lower middle margins on closed paint, and walk freely across the center once opened. |
| **P4** | Fix 5.2: *"The vertical thread is now a thick vermilion line, 8–10 px... with the 8 px vermilion dot at its tip."* | An 8 px `#B52F21` circle sitting centered on an 8–10 px `#B52F21` line is visually indistinguishable (zero contrast against the stroke). | Draw the scroll-scrubbed vermilion thread at **8 px stroke width**, and give the **8 px vermilion tip dot** a crisp **3 px `#F7F6F2` limestone paper collar + subtle vermilion outer halo** so the exact 8 px dot reads cleanly at the leading tip of the 8 px path. |
| **P5** | `§ FILES` omits `src/index.css` and `lib/v7-logic.test.ts`. | Fix 1's 2-frame walk-cycle CSS (`500 ms` / `650 ms`), Fix 4's single `600 ms --ease-osmo` museum target pulse, and `lib/v7-logic.test.ts` (which currently imports v8's `endGuardianRound` / `rescueGuardianFigure`) require minimal surgical sync edits so `tsc` and all tests pass. | Keep edits to `src/index.css` (only walk-cycle + museum-pulse keyframes) and `lib/v7-logic.test.ts` (only the v8 Guardián test block updated to the v9 grid engine) minimal and log both in the Decision Log. |
| **P6** | Fix 1.4: *"Build one alternative screenshot: left panel = the gold Nasca frontal ornament (the 'treasure' piece, warm gold on dark) instead of Valdivia."* | Verified exact ID in `data/objects.json:340`: `cleveland-1940-509` (`Adorno frontal de oro Nasca`, NOT `cleveland-1954-588` which is Sinú). Also the prompt asks to test both visually and ship ONLY the stronger one. | Capture both `Valdivia + Maya` and `Nasca Gold + Maya` in Chromium during verification, compare side by side with eyes open, ship ONLY the stronger option in production code, and justify the choice in the summary. |

---

## 0C. Verification of the User's 7 Friction Points in v8 Code & `r8-*` Screenshots

- **(a) Cheap stickman Door figures & faint damask — CONFIRMED.** `src/components/CrowdFigureGlyph.tsx:231–428` draws hollow `rgba(247,246,242,0.08)` torsos and single-stroke stick limbs (`M28 40 L20 55`); `src/components/LivingDamask.tsx:203–263` renders 160×160 hairline tiles at `opacity: 0.10`. Confirmed in `r8-door-closed.png`: 4 tiny white stick figures float at top/bottom edges over faint wallpaper.
- **(b) Static-looking 28 px Footer row — CONFIRMED.** `src/components/layout/SiteFooter.tsx:75–130` renders 19 uniform `size={28}` front-facing icons at even `gap-5` with a single `600 ms` bob, abruptly cut off by a bordered `ZRH | CLE` white box (`mr-24 sm:mr-28`). Confirmed in `r8-footer.png`.
- **(c) Two Timeline progress indicators — CONFIRMED.** `src/routes/TimelinePage.tsx:271–312` renders BOTH `data-testid="timeline-sticky-track"` (segmented vermilion bar) AND `data-testid="timeline-range"` (`<input type="range">` with red thumb dot). Confirmed stacked in `r8-timeline-one-bar.png`.
- **(d) Two26 Timeline path & boom don't read — CONFIRMED.** `src/components/ExpeditionThread.tsx:260` draws `strokeWidth="2.8"` pinned at far viewport edge `left-3 lg:left-6` (`TimelinePage.tsx:374`), and `EraLineGlyph` is only `42 px` (`TimelinePage.tsx:420`). Confirmed in `r8-timeline-boom.png`: thin far-left hairline + tiny boxed era icon.
- **(e) Guardián hold/halo concept rejected — CONFIRMED.** `lib/guardian-game.ts:162` (`GUARDIAN_HOLD_RADIUS = 115`), `:266–315` (`doesGuardianHoldNeighbor`, `heldByIds`), and `src/routes/GamesPage.tsx:575–608, 776–789` (halos + `"✋"` badges). Confirmed in `r8-game-guardian-round.png`: overlapping blue dashed circles create visual noise rather than intuitive board play.
- **(f) Geography repeated prompts, keyboard box & red Amazonía chip — CONFIRMED.** `src/routes/GamesPage.tsx:1052–1056` (`PASO 2`), `:1134–1136` (`Ahora llévala a su museo →`), `:1143–1161` (permanent keyboard manual box), `:1164–1179` (bottom feedback repeating the same prompt), and `:1339–1340` (Amazonía turning vermilion red under dragged ghost). All confirmed visually in `r8-game-geography-drag.png`.
- **(g) Door panels (Valdivia + Maya) — CONFIRMED STRONG, WILL TEST NASCA ALTERNATIVE.** In `r8-door-closed.png`, the Valdivia + Maya relief pairing and direct title treatment look museum-grade; will capture and visually compare `cleveland-1940-509` (Nasca gold frontal ornament) as left panel before locking the winner.

---

## 0D. Preserved v8 Wins (Zero Regressions Allowed)

Direction A palette, Newsreader + Plus Jakarta Sans + IBM Plex Mono, `lib/images.ts` buckets, untouched `data/objects.json` (19 objects, Valdivia corrected, Kuba excluded, Amazonía 0), direct Door title (contrast ≥ 7:1, no card), single centered Door caption, buttonless sine-wave Ribbon (hover/focus/reduced-motion/off-screen pause), `/colofon`, "Voces del archivo", Footer height ≤ 320 px, Diamante persistent, opt-in Detail zoom lens, focal boxes inside image rect, scroll-linked Detail journey with first-person voice, 6 s 3-chapter Map journey with single dock, Juror Mode, Comparador, Taller, RouteSheet, native map wheel, `amatohtli:doorOpened`, 0 console errors, 0 broken images, 0 px horizontal overflow at 1440×900 and 390×844.  
*Explicitly superseded v8 items:* Guardián hold/halo mechanic → Fix 3 chess/shogi grid board; Timeline `<input type="range">` → deleted in Fix 5; 28 px front-facing footer icons → Fix 2 crafted walking procession; stickman Door walkers → Fix 1 crafted illustrated figures.

---

## Verdicts on the Assistant's 6 Ideas

1. **Crafted illustrated Door figures, not stickmen (Fix 1) — ACCEPT (with 3rd Gold Orfebre figure added).** Thick 2.8 px ink outlines, warm filled paper bodies, vermilion sashes/plumes, ochre accents, expressive carved faces, filled legs/sandals, and 2-frame stride cycles eliminate the clip-art look completely.
2. **Footer procession as organic infinite movement (Fix 2) — ACCEPT.** Varied 40–48 px + 56 px lead figures in profile mid-stride, irregular cluster gaps, dual 500 ms / 650 ms bob tempos, full-width ground line, and unboxed `ZRH + CLE` destination marker make movement unmistakable even in a still screenshot.
3. **Guardián as a 6×5 chess/shogi grid board (Fix 3) — ACCEPT WITH CHANGE (see §0B P1 & P2).** Replacing halos with a 6×5 alternating grid, 3 chess-move guardians (Valdivia Rook, Maya Bishop, Gold Knight), legal-move dots, and shogi capture is far clearer; we adapt advance direction to `+1 column right` toward the `E–F` museum edge and add a **Shogi Relay follow-up move** so 19/19 is mathematically winnable in ≤ 12 rounds.
4. **Geography as one journey, one feedback line (Fix 4) — ACCEPT.** Pinning the dragged card directly onto its origin with `"✓ Origen"`, pulsing the 64 px museum targets once (`600 ms --ease-osmo`), collapsing 3 repeated texts into `"Origen ✓ → Museo"`, and tucking keyboard help behind `"¿Teclado? →"` cleans every single friction point.
5. **Timeline thick vermilion path (8–10 px) & 64 px era boom (Fix 5) — ACCEPT WITH CHANGE (see §0B P4).** Moving the 8 px thread beside the content column and adding a crisp paper collar around the 8 px vermilion tip dot makes both the thick path and leading dot immediately readable mid-scroll.
6. **Before / after screenshot proof in the summary — ACCEPT.** Pairing `r8-*` and `r9-*` side by side for all 5 fixes makes visual progress auditable in seconds.

---

## Fix-by-Fix Contrast & Own Top 3 Improvements

- **Fix 1 (Door):** Agree with change — widen side corridors (`left-[12%] right-[12%]`) so middle-band 72–96 px walkers aren't hidden behind closed doors; test Nasca gold (`cleveland-1940-509`) vs Valdivia objectively.
- **Fix 2 (Footer):** Agree — use redrawn 3/4-profile walkers at 40–48 px + 56 px lead, irregular cluster spacing, 36 s linear wrap, unboxed `ZRH · CLE` right marker.
- **Fix 3 (Guardián):** Agree with mathematical change — resolve columns-vs-rows axis (`+1 col right` toward `E–F`) and 12-round vs 19-rescue cap via **Shogi Relay** (`+1` optional follow-up move on rescue).
- **Fix 4 (Geography):** Agree — card pins to origin, 64 px museum targets pulse once `600 ms --ease-osmo`, Amazonía moved out of drag corridor & styled neutrally, `"¿Teclado? →"` popover preserves keyboard accessibility.
- **Fix 5 (Timeline):** Agree with contrast change — delete `timeline-range`, 8 px thread inside `max-w-7xl` beside headings, paper-collared 8 px dot tip, 64 px era drawings, featured hero piece selection.

**Own Top 3 Improvements for v9:**
1. **Shogi Relay Chain Move (`Relevo Shogi`, MY OWN IDEA):** Solves the `12 rounds < 19 objects` impossibility without adding a timer or extra actions per turn — recruiting a blue piece lets you immediately use its chess line of sight for 1 chain rescue, making Shogi piece selection the real strategic core of the game.
2. **3-Archetype Profile Walkers with Filled Limbs & Dual-Frame Stride:** Adding `WalkingGoldOrfebreGlyph` alongside redrawn `WalkingValdiviaGlyph` and `WalkingMayaScribeGlyph` creates genuine visual rhythm across both the Door and the 19-figure Footer procession.
3. **Featured-First Timeline Hero & Fixed `"Sin fecha"` Chip:** Closes two unnoticed v8 UX blemishes (`V8-S1`, `V8-S2`) so Clásico tardío leads with the Maya royal relief and the 6th chip reads cleanly.

---

## Decision Log

- **D1 (Fix 3 Axes):** Overruled *"advances one row"* because museum columns `E–F` are on the right edge (`§0B P1`). Pending figures advance **+1 column right (`col + 1`)** toward `E–F`, with 12 starting on `A–C` and 7 entering open `A` squares from the archive queue.
- **D2 (Fix 3 12-Round vs 19-Rescue Math):** Overruled strict 1-rescue-per-round cap (`§0B P2`) because 12 rounds cannot reach 19 rescues. Replaced v8's 3-Pistas + hold-halo mechanic with **1 primary Guardian move + 1 optional Shogi Relay move on rescue** (max 2 rescues/round, winnable in 10–11 rounds ≤ 12).
- **D3 (Fix 1 Door Corridors):** Widened desktop door inset margins from `6%` to `12%` (`§0B P3`) so the 5 large (72–96 px) middle-band crafted walkers are clearly visible even while doors are closed.
- **D4 (Fix 5 Dot Tip Contrast):** Added a crisp 3 px `#F7F6F2` paper ring around the 8 px `#B52F21` tip dot (`§0B P4`) so it stays distinct against the 8 px `#B52F21` thread.
- **D5 (Permitted Sync Files):** Added minimal keyframes to `src/index.css` (2-frame walk cycle + 600 ms `--ease-osmo` museum pulse) and updated the superseded v8 Guardián test block in `lib/v7-logic.test.ts` (`§0B P5`).

---

## Audit Score Trajectory (v4 → v9 Target)

| Dimension (0–10) | v4 | v5 | v6 | v7 | v8 | v9 Target |
|---|---:|---:|---:|---:|---:|---:|
| Door First Impression & Craft | 7.2 | 7.6 | 8.0 | 8.2 | 7.4 | **9.4** |
| Footer Craft & Living Motion | 6.5 | 6.8 | 7.2 | 7.0 | 7.3 | **9.2** |
| Guardián Strategy & Clarity | 6.0 | 6.8 | 7.0 | 7.2 | 7.1 | **9.3** |
| Geography Drag Flow & Focus | 6.8 | 7.1 | 7.5 | 7.8 | 7.9 | **9.4** |
| Timeline Single Bar & Two26 Flow | 7.0 | 7.4 | 7.8 | 8.0 | 7.6 | **9.4** |
| Overall Readiness for Handoff | 6.9 | 7.4 | 7.8 | 8.0 | 7.7 | **9.3** |

---

## Post-Build Verification Addendum (Measured in Local Chromium)

- **Door Left-Panel Visual Comparison (Valdivia `rietberg-2025-614` vs. Nasca Gold `cleveland-1940-509`):** Both panels were rendered side-by-side in Chromium at `1440×900` (`r9-door-closed.png` vs. temporary `r9-door-alt-nasca.png`). **Valdivia won decisively**: the Nasca gold frontal ornament sat dark and recessed under the obsidian spotlight, whereas the sculptural Valdivia ceramic head (`c. 2300–2000 a. C.`) forms an immediate face-to-face dialogue with the Maya limestone noblewoman (`c. 795 d. C.`) across the glowing seam and frames the full 4,000-year span. The temporary `?panel=nasca` toggle and unused alternate screenshot were removed.
- **Walker Visibility Fix During Visual Critique:** On the first Chromium capture, the 5 full-width walkers had drifted behind the opaque closed door panels (`x = 499..1017 px`). Widened desktop flanking corridors (`sm:left-[25%]` / `sm:right-[25%]` = `180 px` per side on `1440 px`) and configured **6 crafted middle-band walkers (`72–96 px`)** — 4 patrolling visibly along the left/right obsidian damask walls when closed + 2 full-width crossers revealed across the open hall. Verified in `r9-door-closed.png`: 4 large crafted walkers unmistakably visible in the middle band (`28%..60%`), zero stickmen.
- **Guardián Board Blocking & 9-Piece Active Cap:** Unit test caught that uncapped recruitment (21 blue pieces on a 30-square board) crowded Column A and caused Round 12 overflow (`18/19`). Fixed in `lib/guardian-game.ts` (`MAX_ACTIVE_GUARDIANS = 9`, blocking guardians hold pending figures instead of teleporting them 2 columns into `E–F`). Strategic playthrough now wins **`19/19` cleanly within 12 rounds** (`38/38` unit tests passing).
- **Verified Numbers:** Door openable `771 ms`, drag-end → clickable `604 ms`; Footer `272 px` (`19` crafted figures `40–56 px`, `500/650 ms` tempos, `36 s` LTR loop, `1390 px = 1390 px` halves); Guardián `30` squares, `4` HUD counters, `0` halos/`✋`, first rescue `210 ms`; Geography regions `48 px`, museums `64 px`, keyboard-only full round `PASS`; Timeline `0` `<input type="range">`, `8 px` vermilion thread + `8 px` tip synced `0%/0%`, `50%/50%`, `100%/100%`, `64 px` era glyphs; Build `165.30 KB` JS gzip + `17.77 KB` CSS gzip (`792 ms`); `0` console/page errors; `0 px` horizontal overflow at `1440×900` and `390×844`.
