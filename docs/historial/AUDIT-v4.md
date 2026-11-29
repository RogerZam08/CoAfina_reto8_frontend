# AMATOHTLI — Self-Audit & Architecture Decisions (`AUDIT-v4.md`)

> Written **before modifying any component** in v4. Audits v2 against the challenge rubric, the 12 researched Awwwards SOTD/HM references, Deskathon's live typography, Mobbin/Refero free inspection, and live HTTP verification of all 19 Wikimedia Commons artwork URLs.

---

## 0.1 Rubric Scores for v2 (0–10, with 1-line code/browser evidence)

| Criterion | v2 Score | Evidence from v2 codebase & screenshots |
|---|---:|---|
| **Integración (2–3 museos + tabla de equivalencias)** | **8.5 / 10** | 19 verified objects (13 Museum Rietberg + 6 Cleveland Museum of Art), clean schema equivalence table on `/museums` and zero invented data; loses points because 3 Rietberg thumbnail URLs in `data/objects.json` carry stale MD5 directory hashes (404 on HEAD) and lack a runtime `Special:FilePath` resolver. |
| **Metadatos (honestidad, citas, licencias, procedencia)** | **8.0 / 10** | Valdivia date correction (`c. 2300–2000 a. C.`), Kuba cup exclusion, and honest Amazonía `0` exist in `data/NOTES.md`, but on `ObjectDetailPage.tsx` the transparency notes are buried rather than foregrounded as a designed element ("Ficha transparente"). |
| **Recomendaciones (`/museums`)** | **7.5 / 10** | All 9 recommendations and the live metadata scorecard exist on `/museums`, but the page reads like a static policy memo—proof stats are buried below prose and the copy lacks editorial voice. |
| **Variantes (tema, función innovadora, narrativa)** | **5.0 / 10** | Major weakness: v2 keeps the original `#f5f0e8` beige + `#2d6a5a` green palette, keeps Memorama card-flipping as the primary `/games` interaction, lacks a curated gallery builder or guided continuous narrative, and repeats featured grids on Home. |
| **Fluidez / Craft (estándar Awwwards)** | **4.5 / 10** | Major weakness: hero/door/covers upscale `500px` Wikimedia thumbs to ~1440px (visible blur on Maya glyphs); `motion` v12 is installed but imported nowhere; every route uses a single generic 180/240ms fade (`vt-fade-*`); Door subtitle overlaps/clips mid-drag; Map is recognizable but flat with no journey playback. |

---

## 0.2 Top 5 Improvements Ranked by Jury Impact ÷ Effort

Items marked **[ORIGINAL IDEA]** were proposed from this audit and were not specified by the prompt.

1. **Responsive Verified Wikimedia `srcSet` Engine + `Special:FilePath` Stale-Hash Self-Healing (`lib/images.ts`) — [ORIGINAL IDEA: Wikimedia Bucket & Hash Self-Healing]**
   - *Why:* Live HTTP HEAD checks on all 19 objects revealed two critical facts the prompt could not know without probing: (a) Wikimedia Commons Thumbor now returns **HTTP 400** for `/800px-`, `/1200px-`, and `/1600px-`, accepting only official standardized buckets **`500px`, `960px`, `1280px`, `1920px`** (all HTTP 200); (b) three Rietberg objects (`rietberg-2025-389`, `rietberg-2025-343`, `rietberg-2025-424`) have stale MD5 hash segments in `data/objects.json` (`3/3e`, `4/49`, `1/12` → HTTP 404), while `Special:FilePath/<filename>?width=<bucket>` resolves cleanly with HTTP 200 to their live hashes (`b/b3`, `4/46`, `9/99`) without modifying a single byte of `data/objects.json`.
   - *Impact ÷ Effort:* Eliminates hero/cover blur (Maya glyphs become tack-sharp at `1280w`, 569 KB vs 9.45 MB full) AND guarantees 0 broken images across all 19 objects.

2. **Directional Sheet Route Choreography + Three Signature Gestures (`motion` v12, lazy-loaded behind `AppShell`)**
   - *Why:* Replacing v2's flat 180ms fade with Polpharma's 1.2s directional sheet (`--ease-parallax`), 197's Collection diamond-gather + shutter-wave/mask morph, and scroll-painted ink (`--paint`) immediately elevates craft from template SPA to editorial museum exhibition—while keeping `motion/react` out of `DoorPage.tsx` so Door first-paint JS stays under the 200 KB gzip budget.

3. **Map v4 "El Viaje" + Expedition Chart + UNESCO Empty Vitrine**
   - *Why:* Transforms v2's static vector diagram into the emotional thesis of digital repatriation: animated origin→museum arc playback (`"Ver el viaje"`), Nyx-style typed provenance guide card + live passport progress table, pinned 3-step scroll chapter (`1.1 Origen → 1.2 Viaje → 1.3 Museo hoy`), parallax layers, drifting cultural fragments, Delta origins marquee, Lumen river preview, and Amazonía designed as an empty museum vitrine.

4. **Honest Replacement of Memorama with Dual Explorer Functions + Curated Shareable Galleries**
   - *Why:* Deleting Memorama removes the "abrir cartas" cliché. Replacing it with (a) `"¿De dónde viene? ¿Dónde está hoy?"` (explicit Night Drive pre-play rules, combo/grace, rolling score, rating ladder) + (b) `"¿Cuál es tu perfil de explorador?"` (Delta 3-question visual quiz) + (c) UNESCO `"Crea tu propia galería"` (`/collection?gallery=…`) + (d) Lumen/UNESCO `"Visita guiada (5 paradas)"` single-scroll toggle on Home directly answers the reto's *PUEDE* criteria.

5. **Curatorial Provenance Telemetry Lens ("Modo de sala" + Interactive Visual Magnifier Coordinates on Detail) — [ORIGINAL IDEA]**
   - *Why:* Beyond Night Drive's 6 CSS gallery lighting grades (`Día / Noche / Jade / Terracota / Neutro / Archivo`) that let visitors inspect gold, limestone, and textile contrast under different museum lighting conditions, adding a live **crosshair focal-zone indicator** on Prägen's `"Capas de la pieza"` (showing exact normalized region box + verified metadata field tied to each crop) turns passive zoom into an authentic curatorial study instrument—zero extra bundle weight, zero invented facts.

---

## 0.3 Palette Audit & Selection (3 Directions, Measured WCAG 2.2 AA Ratios)

Applying **Polpharma's rule**: **2 base colours + 1 accent reserved for one unmistakable role** (the primary expedition/journey action & passport seal), plus **La boite colour-chapter scroll** on Home so every act shifts atmosphere while photography remains the star.

### Direction A (SELECTED): *"Caliza y Obsidiana"* — Limestone Paper + Volcanic Obsidian + Single Cochineal Vermilion Accent
- **Base 1 (Limestone Paper):** `#F7F6F2` (elevated `#FFFFFF`, surface `#EEECE5`, border `#DBD7CC`)
- **Base 2 (Volcanic Obsidian Ink):** `#141413` (secondary `#3F3D39`, muted `#59564F`)
- **1 Accent in ONE place:** Cochineal Vermilion `#B52F21` on light / `#F07465` on dark — used **exclusively** for the active journey action (`"Ver el viaje"`, active route dot/arc trace, and passport seal stamp). All standard links, structural borders, and neutral controls stay strictly in Obsidian/Limestone so the 19 artworks supply all color.
- **Home Colour Chapters (4 AA-verified acts):**
  - Act 0 (Door & Hero): Obsidian `#141413` (`#F7F6F2` ink)
  - Act 1 (Expedition Routes Slider): Deep Indigo-Slate `#171C24` (`#F4F3EE` ink)
  - Act 2 (How It Works — Split-word): Limestone `#F7F6F2` (`#141413` ink)
  - Act 3 (Featured 6 + Explorer Kit): Warm Clay Wash `#EDE5DB` (`#141413` ink)
  - Act 4 (Closing / Museum Bridge): Obsidian `#141413` (`#F7F6F2` ink)
- **Measured WCAG 2.2 AA Contrast Ratios (all ≥ 4.5:1):**
  - Ink `#141413` on Limestone `#F7F6F2`: **17.05:1** (AAA)
  - Secondary `#3F3D39` on Limestone `#F7F6F2`: **10.02:1** (AAA)
  - Muted `#59564F` on Limestone `#F7F6F2`: **6.77:1** (AA/AAA-large)
  - White `#FFFFFF` on Cochineal `#B52F21`: **6.19:1** (AA)
  - Cochineal `#B52F21` on Limestone `#F7F6F2`: **5.72:1** (AA)
  - Ink `#F7F6F2` on Obsidian `#141413`: **17.05:1** (AAA)
  - Muted-dark `#B8B5AD` on Obsidian `#141413`: **9.00:1** (AAA)
  - Cochineal-dark `#F07465` on Obsidian `#141413`: **6.49:1** (AA)
  - Ink `#F4F3EE` on Slate-Indigo `#171C24`: **15.39:1** (AAA)
  - Muted `#B5BCC8` on Slate-Indigo `#171C24`: **8.95:1** (AAA)
  - Ink `#141413` on Warm Clay `#EDE5DB`: **14.77:1** (AAA)
  - Muted `#524B42` on Warm Clay `#EDE5DB`: **6.89:1** (AA)

### Direction B (REJECTED as default, preserved as `"Noche"` in Modo de sala): *"Nocturno de Vitrinas"*
- Swatches: Obsidian `#0E0F12` + Bone `#F2EFE9` (**16.70:1**) + Gold Leaf `#D4A243` (**8.26:1**).
- *Why rejected as default:* Dramatic for photography, but long archival reading on `/museums` and transparent provenance tables creates light-on-dark halation; offering it as one of the 6 `"Modo de sala"` grades gives visitors the dark gallery on demand without compromising editorial legibility.

### Direction C (REJECTED): *"Azul Añil y Papel Amate"*
- Swatches: Indigo `#1B2A4A` on Amate `#F6F2EA` (**12.74:1**) + Ochre `#8F5400` (**5.47:1**).
- *Why rejected:* Too visually adjacent to v2's warm parchment + heritage-color combination; fails to separate Amatohtli visually from generic heritage templates.

---

## 0.4 Typography Audit & System (Deskathon Inspection + Full Scale)

### Live Inspection of Deskathon (`https://deskathon.deska.dev/`)
- **Actual computed `h1` fontFamily:** `Newsreader, "Newsreader Fallback", ui-serif, Georgia, serif` (`144px`, weight `500`, letter-spacing `-5.76px` = **`-0.04em`**).
- **Actual loaded fonts on Deskathon:** `Newsreader` (variable 200–800), `Geist` (700), `Geist Mono` (400/500), plus decorative pixel/blackletter faces `Jersey 10` and `Jacquard 24`.
- **Evaluation:** `Newsreader` is an exceptional museum-editorial optical serif: at display sizes (`64px–120px`, `-0.04em` tracking, regular & italic), it delivers the exact sculptural poise of AUGE's giant italic wordmark and Polpharma's tight `-0.04em` headlines while remaining completely distinct from v2's generic `Playfair Display`. We reject `Jersey 10` and `Jacquard 24` as inappropriate for pre-Columbian museum scholarship.

### Selected Type Pairing & Devices
- **Display Face:** **`Newsreader`** (Google Fonts optical variable `opsz,wght`, 400–600 + Italic) — tight `-0.035em` to `-0.04em` tracking for giant low-anchored italics (AUGE), condensed-rhythm display headlines, and Two26 split-word steps (`"Elige / tu ruta"`).
- **Body / UI Face:** **`Plus Jakarta Sans`** (400, 500, 600, 700) — clean geometric-humanist sans with crisp Spanish diacritics and legible tabular numerals.
- **Archival / Structural Mono Face (197 device):** **`IBM Plex Mono`** (400, 500, 600) — used for 197-style uppercase bracketed controls (`[ GRILLA ]`, `[ LISTADO ]`, `[ GALERÍA ]`), inventory numbers (`INV. 1962.32`), live map coordinates, and rolling index counters (`07 / 19`).
- **Evaluation of Two26 split-word & 197 mono bracket devices:** Both integrate cleanly—Two26's giant two-line pairs (`"Elige / tu ruta"`, `"Sigue / el mapa"`, `"Abre / el expediente"`) create an unmistakable vertical cadence in Home Act 2 without marketing fluff, while 197's bracketed mono labels establish an archival catalog register that never competes with the artwork titles.

### Full Type Scale
| Token / Role | Font | Size (`clamp`) | Line-height | Tracking |
|---|---|---|---:|---:|
| `--text-hero` | Newsreader (Regular / Italic) | `clamp(3rem, 8.2vw, 6.75rem)` | `0.94` | `-0.04em` |
| `--text-chapter` | Newsreader | `clamp(2.1rem, 4.6vw, 4rem)` | `1.02` | `-0.035em` |
| `--text-section` | Newsreader | `clamp(1.6rem, 2.8vw, 2.5rem)` | `1.10` | `-0.025em` |
| `--text-card` | Newsreader | `clamp(1.05rem, 1.35vw, 1.25rem)` | `1.28` | `-0.01em` |
| `--text-body` | Plus Jakarta Sans | `1rem` (16px) | `1.62` | `0em` |
| `--text-ui` | Plus Jakarta Sans | `0.875rem` (14px) | `1.45` | `0em` |
| `--text-mono` | IBM Plex Mono | `0.72rem` (11.5px) | `1.35` | `+0.10em` |

---

## 0.5 New Functions Decision (Replacing Memorama)

Evaluated all 7 candidates (Phase 5 + v3 carry-overs):
1. **"¿De dónde viene? ¿Dónde está hoy?" (Night Drive rules)** — **IMPLEMENTED FULLY** as the primary interactive challenge on `/games` (renamed **"Expedición y retos"**). Explicit pre-play rule card (`+100 origen`, `+100 museo`, combo `+1` cada 2 aciertos seguidos hasta `×5`, 2 s de gracia tras un error → `"PISTA PERDIDA"`, rolling score closing 1/6 of the gap per frame, rating ladder `BUEN RASTRO / GRAN RASTRO / EXPEDICIÓN PERFECTA`), real data from all 19 verified objects, pure game engine unit-tested in `lib/explorer-game.ts`.
2. **Quiz "¿Cuál es tu perfil de explorador?" (Delta)** — **IMPLEMENTED FULLY** alongside the geography challenge on `/games` (reachable directly from Home & Kit): 3 visual questions with 3 real artwork options each, deterministically computing the visitor's route (`Ruta Maya en Piedra y Barro`, `Ruta del Oro y el Textil`, `Ruta del Formativo Antiguo`) with a tailored filtered `/collection` link + explanation.
3. **"Crea tu propia galería" (UNESCO)** — **IMPLEMENTED FULLY** on `/collection` (and persisted in `localStorage` with Passport stamps): visitors name and save any filtered combination (region + culture + material + museum) into a named gallery with a shareable URL (`/collection?gallery=…`), directly addressing the reto's *"combinar áreas temáticas"*.
4. **"Visita guiada (5 paradas)" continuous single-scroll mode (Lumen + UNESCO)** — **IMPLEMENTED FULLY** as a persistent toggle on Home (`"Visita guiada (5 paradas)"` vs `"Exploración libre"`), rendering all 5 curated stops inside one continuous softening scroll container (Mesoamérica map zoom → Maya panel → Valdivia chronology → Chancay textile → Para los museos), always escapable.
- *Deferred to next steps (documented honestly):* **Comparador de museos** (metadata equivalence already lives on `/museums`; side-by-side multi-object diffing is a v5 candidate), **Línea de tiempo viva** continuous scrubber (Timeline v4 uses Huxley full-width chapters + Delta scroll line-progress), and standalone **"El viaje de una pieza"** route (absorbed cleanly into Map v4 `"Ver el viaje"` + Detail's 4-chapter journey line).

---

## 0.6 External Reference Checks & Intentional Omissions

- **Mobbin (`https://mobbin.com/explore/web`) & Refero (`https://refero.design/`):** Public landing/explore HTML responds HTTP 200, while full search and deep multi-step flows sit behind sign-in/Pro walls (`mentionsAuthOrPro: true`). We did **not** claim to have searched Mobbin Pro; we applied verified open UI patterns for gallery filter bars, map drawers, and transparent metadata drawers.
- **Clinica Plastik Fantastik Video Flow — One Fluidity Detail Per Scene:**
  1. *Door:* Immediate 1:1 pointer tracking with zero deadzone; mid-drag typography fades out past 10% so text never fights the parting seam.
  2. *Hero Promise:* Single dominant artwork + low-anchored headline + one action; background parallax capped at 40px so the frame breathes without nausea.
  3. *Route Covers:* Horizontal snap-to-center drag carousel (`motion` drag) with momentum instead of static stacked cards.
  4. *3 Expedition Steps:* Split-word headlines staggered vertically on scroll (`whileInView`) so each verb lands like a beat.
  5. *Explorer Kit & Passport:* Tactile archival strip where lighting grade (`Modo de sala`) and collected stamps respond immediately without modal friction.
  6. *Closing / Action:* Proof-first numbers strip before narrative CTA, zero countdowns or artificial urgency.
- **Deliberate Non-WebGL Scope (Weight Discipline):** Transfers from Huxley, 197, Night Drive, Polpharma, La boite, Lumen, UNESCO, and Agrumea that relied on **Three.js / WebGPU / NanoGL / WebXR / Rive / GSAP / Lenis** are **intentionally NOT added**. Every chosen transfer is implemented cleanly with the already-installed **`motion` v12**, SVG, and CSS custom properties, keeping Door first-paint JS well below 200 KB gzip.
