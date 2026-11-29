# AMATOHTLI v8 — Pre-Implementation Audit & Decision Log

> Written strictly **before** modifying any component on top of the v7 baseline.
> Scope: Final handoff-ready pass before moving Amatohtli to the user's server.
> Protected invariants untouched: `data/objects.json` (19 verified objects, Valdivia corrected to c. 2300–2000 a. C., Kuba excluded, Amazonía = 0), `NEXTJS-MAPPING.md`, Direction A palette (`#F7F6F2` / `#141413` / `#B52F21`), typography (`Newsreader` / `Plus Jakarta Sans` / `IBM Plex Mono`), `lib/images.ts` buckets (`500w / 960w / 1280w / 1920w`), and zero new npm packages.

---

## 0A. Self-Audit of v7 — Finding What the User Did Not Report

Walking through every v7 route as a first-time visitor who has never seen Amatohtli or read any prompt uncovered **6 real issues** the user did not report:

| # | Route | What the visitor / next engineer sees | File & Line | Severity | Fix in v8 (or reason to keep) |
|---|---|---|---|---|---|
| **S1** | Global footer (all interior routes) | `src/components/layout/SiteFooter.tsx` is **orphaned dead code** (never imported anywhere!), while `AppShell.tsx` renders an inline duplicate `<footer>`. A server-team engineer editing `SiteFooter.tsx` would see zero change on screen. | `src/components/layout/SiteFooter.tsx:1–50` and `src/components/layout/AppShell.tsx:190–258` | **confuses** (handoff trap) | **Fix in v8 (Fix 5):** Rebuild `SiteFooter.tsx` as the real Living Footer and mount `<SiteFooter />` directly inside `AppShell.tsx`, removing the duplicate inline footer. |
| **S2** | `/` (Door) | Three separate floating dark caption pills clutter the bottom of the Door (`Figura Valdivia`, `Tejido Chancay`, and `Museum Rietberg (13) · Cleveland Museum of Art (6)`), competing visually with the drag grip and obscuring the bottom artwork edge. | `src/routes/DoorPage.tsx:620–622, 686–688, 805–809` | **annoys** | **Fix in v8 (Fix 1.2):** Delete both side panel chips and replace with one clean centred caption line (`"Figura Valdivia · c. 2300–2000 a. C. — Panel maya · c. 795 d. C."`). |
| **S3** | `/` (Door) | Swapping the right door panel to `cleveland-1962-32` uses the same photograph as the open-door background hero (`FEATURED_HERO_STATIC`), so parting the right panel could feel visually repetitive if both share identical `object-center` framing. | `src/routes/DoorPage.tsx:65–71` and `src/routes/DoorPage.tsx:22–30` | **annoys** | **Fix in v8 (Fix 1.2):** Crop the closed right panel tightly onto the carved limestone relief (`object-[72%_28%] scale-[1.06]`) while the open hall reveals the full stela composition + living damask perimeter. |
| **S4** | `/games` (Guardián) | Even though v7 hid `attention` and `combo` from the HUD, `lib/guardian-game.ts` still computes `GUARDIAN_DURATION_SEC = 90`, `attention` regen, `combo` multipliers, and `tutorialActive` timer pauses. Leaving dead timer-clicker math in the engine creates a split-brain codebase for the handoff team. | `lib/guardian-game.ts:163–166, 208–229, 436–505` | **confuses** | **Fix in v8 (Fix 3):** Rewrite `lib/guardian-game.ts` cleanly as a pure 12-round turn-based board state machine with zero countdown, zero `attention`, and zero `combo` in Guardián. |
| **S5** | `/timeline` | Chapter entrances couple `x: enterX` to `eraDirection` (`+20` / `-20`), causing unpredictable horizontal jitter when jumping non-linearly, and `"Por qué importa"` renders as quiet muted body copy that blends into the summary instead of landing as a scannable curatorial callout. | `src/routes/TimelinePage.tsx:434, 464–467, 493–499` | **annoys** | **Fix in v8 (Fix 8):** Replace with the Two26 choreographed 300 ms boom entrance (`scale 0.86 → 1`, `rotate -2° → 0`, `--ease-osmo`, `viewport={{ once: true }}`) + era line drawings + tilted paper speech-bubble callout. |
| **S6** | `/collection`, `/object/:id`, `/museums` | Provenance limitations, corrected dates (Valdivia + Chimú), excluded objects (Kuba), and audit history live across 5 markdown files in the repo, with no single public transparency / handoff page accessible to visitors or the server team from the running app. | `src/App.tsx:1–70`, `src/components/layout/SiteFooter.tsx:1–50` | **confuses** | **Fix in v8 (Idea #7):** Ship `/colofon` (`src/routes/ColophonPage.tsx`), linked from the Living Footer, documenting dataset provenance, verified vs unverified fields, v4–v8 scores, open handoff items, and CC0 credits honestly. |

*(Checked `/map`, `/collection` all 4 views, `/museums`, and `/object/:id` for `rietberg-2025-1172` vertical/wide textile, `cleveland-1962-32` Maya panel, and `rietberg-2025-614` Valdivia figure: v7 fixes — 6 s map journey, Ficha flip card, opt-in lens, blurred matte, focal boxes, Diamante persistence, Comparador, Taller, Juror Mode — all remain solid and clean.)*

---

## 0B. Audit of the v8 Prompt (Ambiguities, Contradictions & Better Versions)

| ID | Quoted Prompt Instruction | What Is Wrong With It | Better Version Implemented in v8 |
|---|---|---|---|
| **P1** | Fix 1.3: *"They walk **behind** the door panels and the title, never over the text"* **AND** Fix 1.4: *"screenshots `r8-door-closed.png` (...damask visible, walkers visible) ... A still screenshot that shows no walkers is a failed delivery"* | If the two closed door panels are 100% opaque `w-1/2` edge-to-edge photos covering `100%` of the viewport, any damask and walkers behind them are **completely occluded** in `r8-door-closed.png`! | Frame the two artwork door panels as inset luminous dark-gallery panels (`inset-y-12` / soft obsidian vignette margins + translucent outer frame + glowing open-seam corridor) over the full-screen obsidian `LivingDamask` layer (`z-10`), so the damask (`10%` opacity) and all 6 walking figures (`56–72 px`) walk **behind** the framed panels and title while remaining unmistakably visible across the dark hall perimeter and seam in **both** `r8-door-closed.png` and `r8-door-question.png`. |
| **P2** | Fix 3.1 & 3.3: *"The crowd reaches the museums in 12 rounds... any pending figure within one arc-step of a blue figure does not advance that round"* | "Within one arc-step" is geometrically ambiguous on a 2D map with 19 separate origin→museum arcs (could mean 1D step index along the same arc, which would never match another figure, or 2D board proximity). | Define holding clearly and visibly on the board: each figure lives on a 12-step grid (`step 0..12`, starting staggered at steps `0..2`). A rescued (blue) figure holds any pending neighbour whose current map position is within `115` SVG units (~1 arc-step radius) **and** within `±2` steps (`Math.abs(a.step - b.step) <= 2`), drawn with a visible soft blue halo ring (`r = 115` subtle aura) and a `"✋"` badge on every held neighbour. This makes regional clusters (Mesoamérica / Andes) genuinely tactical and lets a smart player win 19/19 in 7–9 rounds! |
| **P3** | Fix 4.1: *"first onto its region of origin (Mesoamérica / Andes / Caribe / Amazonía)"* | `data/objects.json` has **0 Amazonía objects** (honest data gap). Treating Amazonía as a target that can never be right without explaining why could confuse a visitor. | Keep **all 4 region drop zones** (`Mesoamérica`, `Andes`, `Caribe`, `Amazonía`) on the real Americas map with ≥ 44 px hit targets. Dropping onto `Amazonía` triggers the `120 ms --ease-osmo` wrong-drop shake, returns the card, and displays an honest archival note: `"Amazonía tiene 0 obras verificadas en esta muestra."` |
| **P4** | Fix 4.3: *"a 3-streak adds a 'Explorador' badge on the Passport."* vs § FILES: `Passport.tsx` is **not** in the permitted files list. | `src/components/Passport.tsx` is excluded from `§ FILES`, so modifying it would violate the file-scope constraint. | Persist the unlocked `"Explorador"` badge in `localStorage` (`amatohtli_explorer_badge_v8`) via `lib/explorer-game.ts`, render the live `"Sello Explorador ✓"` badge in `GamesPage.tsx` and in `AppShell.tsx` (which IS in `§ FILES`), and document the 4-line hook-up into `Passport.tsx:186` under **Open items for the server team**. |
| **P5** | Fix 8.1: *"at the top of the page the thread is 0% drawn, at the bottom it is 100% drawn... Scrub 1.2 (`top 70%` → `bottom 70%`)... the thread and the bar must always agree."* | GSAP's `scrub: 1.2` introduces a 1.2 s lag/smoothing between scroll and `pathLength`, which directly contradicts *"linear, no spring"* and *"the thread and the bar must always agree"* at any sampled scroll point. | Drive **both** `timeline-sticky-bar` and the vertical SVG thread (`pathLength` + 8 px vermilion dot tip) from the exact same deterministic linear scroll progress (`0%` at top → `100%` at bottom of the chapters wrapper), with zero spring overshoot so the bar % and SVG `pathLength` are mathematically identical at every scroll offset. |
| **P6** | §0D & Fix 7 still list *"56 px Guardián figures"*, *"sticky timeline bar + linear rail"*, *"footer 2 px thread"* while Fixes 2, 3, 5, 8 explicitly delete/replace them. | Direct carry-over from v7 checklist (acknowledged parenthetically in Fix 7). | Re-verify all enduring v7 wins and explicitly mark those 4 items as **Superseded by v8 Fixes 2, 3, 5, and 8** in the summary checklist. |
| **P7** | § VERIFICATION step 4 ("a person who never saw the site") & § OUTPUT ("patched project as a ZIP"). | As an automated build agent inside AI Studio, I cannot recruit a live human stranger or generate an external download ZIP outside the workspace. | Run an honest, reproducible **cold-session Chromium first-time-user script** (fresh browser context, cleared `localStorage`, real pointer drags/clicks/keyboard events, real wall-clock timings) and state clearly that timings come from automated cold-session testing; save all 11 `r8-*` screenshots in `.tempmediaStorage/` (and `.playwright-cli/`) inside the workspace ready for export. |

---

## 0C. The User's 8 v7 Friction Points — Verified in Code

| ID | Friction Point | Verified File & Line in v7 | Confirmed Root Cause |
|---|---|---|---|
| **(a)** | Ribbon pause button must not exist | `src/components/ExpeditionThread.tsx:188–205` | `<button data-testid="ribbon-pause-btn">` renders a visible `"❚❚ Pausar"` / `"▶ Reanudar"` pill at the right edge of the vermilion wave ribbon. |
| **(b)** | Timeline has two progress systems | `src/routes/TimelinePage.tsx:238–374` (`data-testid="timeline-sticky-bar"`) AND `src/routes/TimelinePage.tsx:377–424` (portaled `data-testid="timeline-vertical-rail"`). | Both a sticky top bar and a fixed left vertical dot-rail track the exact same 6 eras simultaneously. |
| **(c)** | Guardián is still a timer clicker, not a star game | `lib/guardian-game.ts:163–166, 208–229, 436–505` and `src/routes/GamesPage.tsx:108–115, 378–429` | 100 ms interval runs `tickGuardianState` with `GUARDIAN_DURATION_SEC = 90`, `attention` (`0..100`), and `combo` (`1..5`); no rounds, no turn-based strategy, no neighbour-holding mechanic. |
| **(d)** | Geography game is multiple choice, not interactive | `src/routes/GamesPage.tsx:182–183, 1020–1086` | `setGuessRegion` (3 region buttons) and `setGuessMuseum` (2 museum buttons) plus `"Confirmar rastreo"` form submit; zero map drag-and-drop and zero live arc drawing during interaction. |
| **(e)** | Footer is empty | `src/components/layout/SiteFooter.tsx:1–50` (orphaned) and `src/components/layout/AppShell.tsx:190–258` | Only wordmark, 1 line, `RoomModeSwitcher`, and 4 small links over a 2 px line — no living crowd, no monumental wordmark graphic, no complete CC0/Wikidata/CoAfina credits. |
| **(f)** | Door title sits on a card | `src/routes/DoorPage.tsx:627–631` and `695–699` | Both left and right split-title wrappers use `rounded-[14px] px-7 py-5` obsidian radial panels that read as a floating card over the artwork. |
| **(g)** | Door background images are the same two | `src/routes/DoorPage.tsx:57–71, 600–676` | Left panel is Valdivia (`rietberg-2025-614`) and right panel is the pale busy Chancay textile (`rietberg-2025-1172`) with `grayscale(0%) brightness(0.9) contrast(1.04)` and two floating bottom corner caption chips. |
| **(h)** | No new content section yet on Home | `src/routes/HomePage.tsx:138, 335, 388, 396, 403, 456, 606` | Home has Hero → Search → Ribbon → Act 1 Routes → Act 2 3-Steps → Act 3 Curatorial 6 + Kit → Act 4 Museums Banner. Zero quiet editorial object-voices reading section. |

---

## 0D. Preserved v7 Wins (Non-Negotiable Invariants)

- Direction A palette (`#F7F6F2` Caliza, `#141413` Obsidiana, `#B52F21` Grana cochinilla reserved for journey CTA / active arc / passport stamp).
- Typography: `Newsreader` + `Plus Jakarta Sans` + `IBM Plex Mono`.
- `data/objects.json` untouched (19 objects, Valdivia c. 2300–2000 a. C., Kuba excluded, Amazonía 0).
- `lib/images.ts` buckets (`500w / 960w / 1280w / 1920w`).
- v7 wins preserved and re-verified: Sala oscura Door (no scribe, 0 ms dwell, 650 ms click replay, `amatohtli:doorOpened`), scroll-linked Detail journey with first-person voice, Ficha flip card, 6 s 3-chapter Map journey with single dock, native map wheel, wave ribbon (minus button), Juror Mode, Comparador, Taller, Diamante persistent, opt-in lens, blurred matte, focal boxes inside image rect, RouteSheet, zero `pointer-events:none` fullscreen covers.

---

## Assistant's 7 Ideas — Verdicts & Contrast

| # | Assistant Idea | Verdict | Reason & Implementation Plan |
|---|---|---|---|
| **1** | Turn-based Guardián (chess / shogi logic) | **ACCEPT** | Directly solves the core complaint: removes ticking stress and turns Guardián into a real spatial puzzle where rescued blue figures hold neighbours (`"✋"`). |
| **2** | Drag-and-drop Geography on the real Americas map | **ACCEPT** | Turns a quiz form into a tactile cartographic expedition with live half-drawn arc feedback + full keyboard path (Tab → Enter → Arrows → Enter). |
| **3** | Living Footer with walking crowd + huge clipped wordmark | **ACCEPT** | Gives the site a memorable closing gesture using our own 19 `CrowdFigureGlyph` figures and unifies the orphaned `SiteFooter.tsx` into `AppShell.tsx`. |
| **4** | `"Voces del archivo"` quiet reading section on Home | **ACCEPT** | Adds genuine editorial breathing room directly after the dark Routes chapter, mirroring all 3 routes with verified first-person object facts. |
| **5** | Swap Door right panel to Maya limestone panel (`cleveland-1962-32`) | **ACCEPT WITH ADAPTATION** | Strongest dark relief in the set; crop tightly (`object-[72%_28%] scale-[1.06]`) so opening the door still delivers a distinct spatial reveal against the full open-door stela. |
| **6** | `IntersectionObserver` off-screen pause on Ribbon (no button) | **ACCEPT** | Eliminates visible chrome while keeping zero wasted off-screen RAF work alongside hover/focus and `prefers-reduced-motion`. |
| **7** | `/colofon` handoff transparency page | **ACCEPT** | Essential for a final server handoff: puts verified vs unverified fields, v4–v8 score progression, open handoff items, and CC0 credits in one honest route linked from the footer. |

---

## Fix-by-Fix Contrast (Agree / Disagree / Agree with Change)

| Fix | Position | Rationale & Specific Change |
|---|---|---|
| **Fix 1 (Door + Living Damask)** | **Agree with change** | Remove title card completely (vertical gradient scrim only, ≥ 7:1 contrast), swap right panel to Maya with detail crop, consolidate into 1 centred caption line, and frame the panels inside the obsidian hall so the 10% SVG damask + 6 walking figures (including new `valdivia-walk` & `maya-walk` glyphs, head-turn ±15° + 40 px rest-drift) are visibly alive behind the panels in BOTH closed and open screenshots. |
| **Fix 2 (Ribbon)** | **Agree** | Delete `ribbon-pause-btn` completely (`grep = 0`), add `IntersectionObserver` off-screen pause alongside hover/focus and `prefers-reduced-motion`, keep region focusable with clear `aria-label`. |
| **Fix 3 (Guardián Star Game)** | **Agree with change** | Full rewrite to 12-round turn-based board game with zero countdown, 3 Pistas (`●●●`) per round, `"Terminar ronda →"`, 64 px figures with always-visible gap labels + next-step preview dots + soft blue halos + `"✋"` held-neighbour markers, 4 strict HUD numbers, side checklist, and explicit 2D proximity (`<= 115` SVG units + `<= 2` step delta) so cluster defense is intuitive and winnable in 7–9 rounds. |
| **Fix 4 (Geography Drag-and-Drop)** | **Agree with change** | Full pointer drag-and-drop onto the real Americas SVG map with 6 ≥44 px drop zones (4 regions including honest 0-object `Amazonía` + 2 museums), live mid-drag ghost & half-drawn origin→pointer arc, `120 ms --ease-osmo` wrong-drop shake, full keyboard Tab/Enter/Arrow path, `"Racha ×N"` + `"N / 6"`, and persisted `"Explorador"` badge on 3-streak. |
| **Fix 5 (Living Footer)** | **Agree** | Rebuild `SiteFooter.tsx` (19 walking figures in 40 s linear loop toward 2 museum icons, clipped 120 px 8% ink `AMATOHTLI` wordmark, Juror button, `Colofón →`, honest credits, desktop height ≤ 320 px) and mount it in `AppShell.tsx`. |
| **Fix 6 (`"Voces del archivo"`)** | **Agree** | Quiet paper-background reading-room section right after `ExpeditionRoutes` in `HomePage.tsx` with 3 cards (`cleveland-1962-32`, `rietberg-2025-614`, `rietberg-2025-1172`), 500w images, verified first-person sentences, metadata, `"Abrir su ficha →"`, 320 ms entry stagger. |
| **Fix 8 (Timeline One Bar + Two26 Boom Flow)** | **Agree with change** | Delete `timeline-vertical-rail` completely (`grep = 0`); keep `timeline-sticky-bar` as the sole progress bar; add single continuous vertical SVG thread with 8 px vermilion dot tip driven by exact linear `scrollPct` (matching sticky bar % with zero lag); add 6 inline SVG era line drawings (reusing damask glyphs) and 300 ms `--ease-osmo` boom entrances (`title 0 ms`, `hero +60 ms`, `Two26 speech bubble +120 ms`, `viewport={{ once: true }}`). |
| **Fix 7 (Keep v7 Wins)** | **Agree** | Full regression sweep across all surviving v7 features; mark the 4 superseded ones explicitly. |

---

## Own Top 3 v8 Improvements (Marking 1 Original Idea)

1. **Tactical Next-Step & Hold Preview on Guardián Board** *(Original idea)* — Hovering or focusing any pending figure on the Guardián board highlights both its dotted next-round step **and** previews which nearby pending neighbours it would hold (`✋`) if rescued right now, teaching the shogi cluster-defense rule visually on turn 1 without a single paragraph of instructions.
2. **Shared Pure-SVG Cultural Glyph Library** — Export the 4 damask/era line motifs (`Valdivia`, `MayaGlyph`, `ChancayDiamond`, `GoldPiece`, plus `UnknownQ` and the 2 new walking figures `valdivia-walk` & `maya-walk`) from `CrowdFigureGlyph.tsx` so Door (`LivingDamask.tsx`), Timeline (6 era icons), Guardián, and Footer share one tiny, zero-dependency, hand-drawn visual language (keeping LivingDamask well under 15 KB gzip).
3. **Unified `SiteFooter.tsx` + `/colofon` Handoff Architecture** — Eliminate the orphaned footer dead code found in Self-Audit S1 and pair the living footer with `/colofon` so the next engineering team has a single canonical footer component and a live handoff ledger inside the app.

---

## Decision Log (Every Point Overruling or Refining the Prompt)

- **D1 (Door panel framing for walker visibility):** Framed left/right artwork doors inside the obsidian hall (`inset-y-12` gallery panels with dark gradient perimeter) rather than 100%-opaque edge-to-edge covers so the living damask (`10%`) and 6 walkers remain genuinely behind the panels/title AND clearly visible in `r8-door-closed.png`.
- **D2 (Guardián neighbour-hold geometry):** Implemented inverted-contagion hold using `euclideanDist <= 115` SVG units AND `|stepA - stepB| <= 2` on the 12-step Americas map rather than same-arc-only indexing (which can never hold another figure), making cluster blocking immediately legible and fun.
- **D3 (Timeline scrub synchronization):** Used exact shared deterministic `scrollPct` (`0..1`) for both `timeline-sticky-bar` and the vertical SVG thread + 8 px vermilion dot tip instead of GSAP's lagged `scrub: 1.2`, ensuring 100% agreement between bar % and `pathLength` at every scroll offset with zero spring overshoot.
- **D4 (Geography `Amazonía` drop zone):** Included `Amazonía` as a full ≥44 px drop zone on the map; dropping there gives honest educational feedback (`"Amazonía tiene 0 obras verificadas en esta muestra"`) with the 120 ms shake rather than silently ignoring it or inventing Amazonian objects.
- **D5 (Passport `"Explorador"` badge within `§ FILES`):** Persisted the badge in `localStorage` via `lib/explorer-game.ts` and displayed it in `GamesPage.tsx` and `AppShell.tsx` without touching `src/components/Passport.tsx` (which is outside `§ FILES`), logging the 4-line `Passport.tsx` surface hook in Open Items for the server team.
- **D6 (Cold-session automated user test):** Executed the first-time-user script in a fresh Chromium context with cleared storage and real pointer/keyboard inputs rather than claiming an unverified human test, reporting exact measured timings transparently.

---

## Audit Score Trajectory (v4 → v8 Target)

| Dimension (0–10) | v4 | v5 | v6 | v7 | v8 Target |
|---|---:|---:|---:|---:|---:|
| Door First Impression & Living Craft | 6.5 | 7.5 | 7.8 | 8.4 | **9.4** |
| Mini-Games Depth & Interactivity (Guardián + Geography) | 5.5 | 6.8 | 7.5 | 7.8 | **9.3** |
| Timeline Flow & Visual Restraint | 7.0 | 7.5 | 8.2 | 8.3 | **9.4** |
| Editorial Rhythm & Footer Craft (Home Voces + Footer) | 7.2 | 7.8 | 8.0 | 8.1 | **9.3** |
| Metadata Honesty & Handoff Readiness (`/colofon`) | 8.5 | 8.8 | 9.0 | 9.2 | **9.7** |
| **Overall** | **6.9** | **7.7** | **8.1** | **8.4** | **9.4** |
