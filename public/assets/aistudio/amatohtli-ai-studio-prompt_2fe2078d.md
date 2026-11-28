# AMATOHTLI — AI Studio Demo Prompt (CoAfina 2026, Reto 08)

Copy everything below the line into Google AI Studio. It is written in English on purpose.
Do not translate it back to Spanish. The app UI itself must be in Spanish.

---

## ROLE

You are a senior front-end + product engineer building a **standalone, self-contained demo prototype** of Amatohtli, a web app for exploring pre-Columbian artworks held in museums around the world.

This is a DEMO, not a production migration. Do not touch, overwrite, or "fix" any existing repository. Build a fresh, runnable demo from scratch in this project, so we can judge the design, flow, and performance before deciding what to port into the real codebase.

## CONTEXT — THE CHALLENGE (READ FIRST)

- Event: CoAfina 2026 hackathon, **Reto 08: Amatohtli — obras precolombinas de muchos museos en una sola exploración**.
- Challenge brief (Google Doc, read it and follow it): https://docs.google.com/document/d/1j3tZ9cQ2uQCjePdvnopcKzJEbNQBt5gBmCgrl-dJ3zU/edit?tab=t.0
- Annex with candidate collections: https://tinyurl.com/AnexoAma26
- Existing prototype to learn from, NOT to copy blindly: https://amatohtli-frontend-opal.vercel.app/
- Existing code (read-only reference, for understanding the data and the flaws): frontend https://github.com/BrandoLightx23/AMATOHTLI_FRONTEND.git — backend https://github.com/BrandoLightx23/AMATOHTLI_BACKEND.git

The challenge's MUST requirements (DEBE):
1. The app MUST integrate objects from **different museums**. Photos must be high quality and metadata sufficiently complete and harmonised for a good user experience.
2. The app MUST be accompanied by recommendations for heritage institutions on how to publish data so it can be used in the app (publication format, photo quality, mandatory metadata, metadata harmonisation, permanent links to individual catalogue entries).
3. It MAY include a proof of concept for combining different thematic areas, and reflections on brand identity and curatorial policy.

Purpose, from the brief: let local populations in Latin America discover pre-Columbian works that are part of their regional cultural heritage; raise awareness in Global North institutions about digital repatriation; raise awareness in Latin American institutions about open data and open knowledge.

## CONTEXT — WHAT IS WRONG WITH THE CURRENT PROTOTYPE (DO NOT REPRODUCE THESE BUGS)

Verified by code audit + live API measurement on 2026-11-27. These are facts, not opinions:

1. **Slow by design.** The app downloads all 681 objects in one request on load: `GET /api/objects` returns 760 KB of JSON, no pagination, no compression, no `Cache-Control`, from a free Render backend that cold-starts in 10–15 s. Thumbnails are 960 px, 260–380 KB each, for cards ~200 px wide.
2. **Images are cropped, not squared.** The card container is square, but the image uses `object-cover` everywhere, including the detail view, so heads and ends are cut off. A vertical belt becomes a thin stripe; a horizontal textile loses its ends.
3. **Titles are in German, untranslated.** `Figur` (177×), `Kopf` (56×), `Gürtel`, `Gefäss`, `Schale`, `Schmuck`, `Stein`. The interface is in Spanish; the objects are not.
4. **Dates are invented by a broken parser.** `CAST_YEAR_NATIVO` turns a range into a single year: `"700 a. C. – 100 d. C."` becomes year `100`; `"2300 a. C. – 2000 d. C."` becomes year `2000`, so two Valdivia figures (c. 3500–1500 BC) appear in "Siglo 21" as contemporary art. BC-only dates return `null`. 165/681 objects have no usable year. The timeline labels are historically wrong: "Posclásico Temprano (1600–1700)", "Posclásico Tardío (1800–2000)".
5. **Data is incomplete and unharmonised.** Culture "Desconocida" in 116/681, author "Desconocido" in 681/681, credits empty in 681/681, no museum field, no Wikidata QID, no source/catalogue link exposed by the API (the Rietberg catalogue URL exists in the DB but is never returned), region strings like `"Perú, México, Peru"`, country-level centroid coordinates, not findspots.
6. **One non-pre-Columbian object slipped in:** a Kuba wooden cup from the Democratic Republic of Congo (inventory 2025.336). Exclude non-American / non-pre-Columbian objects and say so in the data notes.
7. **One museum only.** All 681 objects are the Anne-Marie & Caspar Reinhart Collection, Museum Rietberg, Zürich. There is no `museum_id`, so the app cannot filter by museum or badge an object by museum.
8. **No description is shown.** The detail view shows only a technical sheet. The "description" the API builds is just `Cultura: … Material/Técnica: … Dimensiones: … Inventario: …`.

Your demo must fix all of the above **in the demo data and UI**, and must make the fixes visible.

## TECH STACK — PRIMARY TARGET, WITH FALLBACK

- **Primary: Next.js 16, App Router, React 19.3+, TypeScript, Tailwind CSS v4.**
- Server Components by default; `'use client'` only at interactive leaves. Every route has `loading.tsx`. No `fetch` in `useEffect` for data a Server Component can fetch. Every fetch has an explicit caching decision.
- **If Google AI Studio cannot scaffold Next.js 16 in this environment, do NOT block and do NOT fail.** Build the identical demo in React 19 + Vite + TypeScript + Tailwind v4 with `react-router`, keep the same file structure and the same routes, and add a short `NEXTJS-MAPPING.md` explaining how each route maps to a Next.js App Router route. Say clearly in your final summary which stack you actually used and why.
- No backend, no database, no Render, no Postgres in the demo. All demo data is a local, versioned JSON file (see Data below). This is intentional: the demo must be fast and self-contained.
- Use `next/image` (or an equivalent optimised image component in the Vite fallback) with `width`/`height`, `sizes`, and `loading="lazy"` below the fold.

## SKILLS — ACQUISITION PROTOCOL (IMPORTANT, READ CAREFULLY)

Google AI Studio is not Claude Code. It may have no terminal, no `npx skills` CLI, and no `.claude/skills` directory. Do not pretend you installed a skill you did not install.

Follow this protocol, in this order, for every skill below:

1. **Try the install command if the environment allows it.** If it succeeds, use the skill as documented.
2. **If install is impossible in AI Studio, fetch and read the skill's `SKILL.md` directly from its GitHub repository (raw file) and follow its rules as written instructions.** List, in your final summary, which skills you actually loaded, which you read as text, and which you could not access — do not claim coverage you do not have.
3. **Never invent a skill file, a rule, or an install command.** If a repo or command cannot be verified, say so and continue with the closest verified skill.
4. Apply the skills in the order that matches the work: architecture first, then UI SDK behaviours, then visual polish, then accessibility audit, then writing audit.

### Skills to use

**A. Vercel UI SDK (UI CDK) — the behaviour library. Mandatory.**
- Repo: https://github.com/vercel-labs/ui — "UI SDK: A library of behaviors for agents to build and drive the next generation of user interfaces." Apache-2.0, beta, created 2026-10-26, 7,779 stars.
- What it is: **headless behaviours, NOT styled components.** Keyboard navigation, focus, selection, dismissal, popups, drag-and-drop and the ARIA they need live in `@ui-sdk/core`, with adapters for React, Vue, Svelte, Solid and Web Components. 50+ behaviours: `createPopup`, `createSelection`, `createTypeahead`, `createRovingFocus`, `createListbox`, `createFocusRecovery`, `createVirtualizer`, and 50+ unstyled starter components (Select, Combobox, Tabs, Menu, Date Picker, Command, Tree, Calendar).
- Install (if possible):
  ```
  npm install @ui-sdk/react @ui-sdk/core
  npx skills@latest add vercel-labs/ui --skill ui-sdk
  ```
- Docs: https://ui-sdk.dev
- **How to use it in this demo:** build the search field, the filter listbox/combobox, the tabs in the object detail, the dialog/drawer, and the command palette (`⌘K` / `/`) as UI SDK primitives via `definePrimitive` + `createParts`. Style the parts yourself with Tailwind + the design tokens below. Do NOT use UI SDK as a visual component library — it ships unstyled parts on purpose. Use its focus recovery, roving focus, typeahead, and ARIA. Requires React 19+.
- If the beta API has changed since the repo README, follow the repo README and the installed package docs, not your training data.

**B. Better UI family — Jakub Krehel, `jakubkrehel/skills`. Mandatory for polish.**
- Install (if possible): `npx skills add jakubkrehel/skills`
- Use all of these, each for its own job:
  - `better-interface` — overall review of a screen/flow across accessibility, layout, writing, typography, color, UI polish and motion; returns one ranked report. Run it last, before delivery.
  - `better-ui` — polish surfaces and icons with exact values for border radius, optical alignment, shadows, icon states.
  - `better-layout` — grouping, alignment, reading order, responsive structure, room for translated text.
  - `better-typography` — type scale, spacing, font features, wrapping, truncation, punctuation.
  - `better-colors` — build and check the color system: generate palettes, name semantic tokens, convert formats, measure contrast (OKLCH).
  - `better-accessibility` — keyboard and focus behaviour, ARIA, accessible names, forms, screen-reader announcements, motion and zoom, against WCAG 2.2.
  - `better-writing` — product copy: consistent, short, in Spanish, no invented facts, no generic filler.
  - `better-motion` — decide what animates, with exact duration/easing/scale/distance; recipes for enters, exits, icon swaps, shared-layout animation.
- Apply their exact values. Do not approximate with "nice shadows" or "good spacing" — use the numbers the skills give.

**C. Vercel agent skills — Next.js, React, view transitions. Mandatory where they apply.**
- Source repos (verify before use; try in this order): `vercel-labs/agent-skills`, then `vercel-labs/openreview` (its `.agents/skills/` directory holds the same family).
- Skills:
  - `vercel-react-view-transitions` — React `<ViewTransition>`, `addTransitionType`, native View Transitions API. Install: `npx skills add vercel-labs/agent-skills --skill vercel-react-view-transitions`. Use it for: card thumbnail → detail hero shared-element morph, forward/back directional navigation, Suspense reveal animations. Every `<ViewTransition>` must communicate a spatial relationship or continuity; if you cannot say what it communicates, do not add it. Add the reduced-motion CSS from the skill. In Next.js do NOT install `react@canary` (the App Router already bundles it); outside Next.js use React 19.3+.
  - `vercel-react-best-practices` — React best practices from Vercel.
  - `next-best-practices` — Next.js App Router patterns: Server/Client boundaries, data fetching, caching/revalidation, streaming with Suspense, Server Actions, `loading.tsx`/`error.tsx`, image/font optimisation.
  - `next-cache-components` — Next.js 16 Cache Components adoption: `use cache`, `cacheLife`, `cacheTag`. Install (verified form): `npx skills add https://github.com/vercel-labs/openreview --skill next-cache-components`. Every cache decision must be explicit: static collection pages cached, search/filter results dynamic.
  - `web-design-guidelines` — Vercel web design review guidelines. Run it as a pre-delivery check.
  - `vercel-composition-patterns` — composition patterns (pass server content as `children`, keep `'use client'` at leaves).
- If a skill name does not resolve in the repo you tried, read the repo's skill index first, then fall back to the other repo, then continue without it and say so.

**D. Architecture / spec skills — Matt Pocock + Paul Bakaus. Mandatory for structure.**
- `codebase-design` (Matt Pocock) — shared vocabulary for designing deep modules with small interfaces. Use it to shape the demo's modules: `data/`, `components/`, `lib/`, `app/`.
- `implement-spec` (Matt Pocock) — implement from a spec, one reviewable pass at a time, with a commit checkpoint per slice. Treat this prompt as the spec.
- `improve-codebase-architecture` (Matt Pocock) — scan for deepening/simplification opportunities, present as a visual report. Run it on your own demo code before delivery and fix the top 3 findings.
- `impeccable` (Paul Bakaus) — frontend design/critique/polish skill with sub-commands (audit, polish, typeset). Use it for the final visual pass: hierarchy, cognitive load, anti-patterns, theming, motion, micro-interactions, edge cases, i18n.
- These skills live in the authors' skill collections / skills.sh. If the skills CLI cannot resolve them by name in this environment, fetch their `SKILL.md` from the author's repo via skills.sh and apply it as text. Do not invent an install URL.

**E. shadcn/ui + ChatCN — visual components, secondary.**
- shadcn/ui is the visual component base (copy-paste, Radix primitives, Tailwind tokens). Official skill: `npx skills add shadcn/ui` (or `npx shadcn@latest add button card dialog tabs input select badge`). Use shadcn components for Button, Card, Dialog, Tabs, Input, Select, Badge, Sheet/Drawer.
- **ChatCN** (https://www.producthunt.com/products/chatcn) is a shadcn-based AI-chat UI kit (PromptInput, Thread, CodeBlock, ToolCall). It is relevant ONLY for the optional "Ask the guide" panel (see Flow, step 6). Do not make chat the main UI. Amatohtli is exploration, not a chatbot. If you include the guide panel, use ChatCN patterns; if it does not fit cleanly, omit it and say so.

## DESIGN REFERENCES (WHAT GOOD LOOKS LIKE)

- **Video reference (the flow to imitate, not the theme):** a murder-mystery dinner site ("Clínica Plastik Fantastik"). What to copy: a closed door as the entrance with one clear action ("slide to enter"); one promise per scene; editorial magazine-style character/culture cards; a menu presented as a prescription; crime-scene tape as a section divider; "How the evening works" in 3 steps; a detective kit; a booking card with countdown. What NOT to copy: the murder theme, the pink/green clinic palette, or the price/booking funnel. Translate each mechanic to a museum expedition (see Flow).
- **Mobbin (mobbin.com):** 600,000+ real app/web screenshots and flows. Note: search is Pro ($10/mo), there is no museum/gallery/art category, and the public Explore pages show only samples (24 screens / 12 flows per type). Use the verified patterns, not a search you cannot run:
  - Entry: Krea AI (artwork as full-bleed hero, giant type, one CTA); OpenSea (search + category chips + featured collection with a data strip); Canva (the hero is a question + big search + chips, contextual tips instead of blocking modals); Mindtrip (the map IS the entrance).
  - Explore: Jasper (tabs with counts + search + Filter button + uniform cards with badges); Front (removable filter chips with ×, "More filters" overflow, live update, no reload); Notion (one-click filter removal + sort in the same bar); Databricks (⌘K palette, recents with relative time, "open search in full page").
  - Detail: Mindtrip (photo grid + "Show all photos", tabs Overview/Amenities/Reviews/Location, Save + Share); adidas (quick-view drawer from the grid); Depop (breadcrumbs + badges); OpenSea (carousel + save/pin). Copy the structure, never the price/rating hierarchy — in a cultural object, context comes first, not a score.
  - Timeline: Canva (selectable vertical rail of moments, current moment highlighted); Notion (horizontal timeline + view switcher Timeline/Calendar/List); OpenSea item activity (a per-object "Activity / History" feed = provenance, exhibitions, restorations).
  - Onboarding: Care.com / Substack (2–3 quick tile choices — cultures / periods / materials — with a visible progress indicator, personalises without an account); Canva (short, skippable guided tour on first visit, tooltips in context). NEVER a login wall before seeing anything — that is the anti-pattern to avoid.
- **Dribbble:** museum/gallery concepts — "Art Gallery UI/UX — Museum Mobile App Design" (https://dribbble.com/shots/27079887-Art-Gallery-UI-UX-Museum-Mobile-App-Design), Metropolitan Museum of Art exhibition/ticketing UI, "Timelens — Art Gallery Museum Website". Use for visual direction only.
- **Awwwards — Lumen Artspace:** an award-winning digital museum for Vietnamese lacquer art — visitors are guided through rooms by story, light and space; guided viewing (About → Journey → Artworks) and free exploration coexist. That dual mode is the model for Amatohtli.
- **Refero (refero.design):** real product screens and complete user flows, searchable by page type / pattern. Use it to check a flow end-to-end before building it.

## DESIGN SYSTEM (KEEP THE IDENTITY, FIX THE CRAFT)

Keep the existing Amatohtli identity and refine it with `better-colors`, `better-typography`, `better-ui`, `better-layout`:

- Palette (existing, refine with OKLCH tokens, do not replace with a generic palette): background `#f5f0e8` (warm paper), surface `#ede8dc`, deep green `#2d6a5a` (primary), ochre `#c9830a` (accent), terracotta `#b85c38` (secondary accent), ink `#2c2416`, muted `#7a6e5f`, border `#d9d0bc`. Dark mode is NOT required; a single warm light theme, done well, is better than two mediocre themes. Every text/background pair must pass WCAG 2.2 AA contrast — measure it, do not guess.
- Typography: display serif (Playfair Display) for titles and era names only; Inter for UI and body. One type scale, defined in tokens, applied everywhere. No more than 3 sizes per screen. Spanish text: respect accents, use proper punctuation, never truncate a culture name to fit a card — redesign the card instead.
- Layout: 12-col grid on desktop, 2-col cards on mobile; consistent 8-pt spacing; cards with one radius system (use the exact values from `better-ui`); shadows only to communicate elevation (card rest vs. hover vs. modal), not decoration.
- Images: see Data + Performance. Cards are square (`aspect-square`) with `object-cover` and a centred crop; the detail hero is `object-contain` on a neutral paper background so the whole piece is visible — never `object-cover` in the detail view. No stretched images, no empty beige rectangles: every image slot has a skeleton with the object's dominant tone while loading, and a clear "image not available" state if it fails (do not silently show a placeholder that looks like a photo).
- Motion: only motion that communicates (door opening, card → detail morph via `<ViewTransition>`, filter chips appearing, timeline rail moving). Durations/easing from `better-motion`. Respect `prefers-reduced-motion` fully. No autoplay carousels, no parallax for its own sake, no animation that delays content.
- Copy (Spanish, `better-writing`): short, concrete, no invented facts, no generic filler like "This object represents an expression of pre-Columbian art". If a field is unknown, say "Fecha desconocida" once, in muted text — do not repeat "Desconocida/o" in five fields of the same card. Every object shows its museum, its culture, and its source link.

## FLOW — THE DEMO MUST IMPLEMENT ALL OF THIS (IN ORDER)

This is the core of the demo. Build it as a real flow, not as separate disconnected pages.

**0. The Door (instant, <1 s, no data wait).**
A full-screen entrance: a closed museum door / closed vitrine, the word AMATOHTLI, one line — "681 obras precolombinas. Muchos museos. Una sola exploración." — and one gesture: "Desliza / haz clic para entrar". The door opens with a view transition (not a video, not a loader). The shell, the door, and the first screen are static and render immediately. Data loads after, in the background. There is a visible "Saltar" / skip link. No login, no account wall, ever.

**1. The Question (home).**
After the door: one featured artwork full-bleed (a real object from the demo data, with its museum badge), a giant title, and the question "¿Qué quieres descubrir hoy?" with a large search field (UI SDK search-field primitive, `/` focuses it, `⌘K` opens the command palette) and chips: cultures (maya, chancay, moche, chimú, Chupícuaro, Teotihuacan…), periods, materials, museums. Below: "Top / Destacadas" rail and "Novedades de la colección". A short, skippable first-visit tour (tooltips in context, max 3 steps, dismissible forever).

**2. The Map (expedition entry).**
A stylised map of the Americas (Mesoamérica, Andes, Amazonía, Caribe) as the expedition entry, not a generic world map. Clicking a region filters the collection to objects whose place of origin is there. Show counts per region. Do NOT use country-centroid coordinates as if they were findspots; say "Lugar de origen (región)" explicitly.

**3. The Collection (explore).**
Grid of uniform square cards, 20 per page, paginated (client-side over the local JSON in the demo; the pagination UI must be real). Filters as removable chips with × (culture, period, material, museum, "solo con foto"), "Más filtros" overflow, live update without reload, sort control in the same bar (Más recientes / Por cultura / Por museo), result count, and a helpful empty state that suggests loosening filters (never a dead end). Quick-view drawer from a card (adidas pattern) without leaving the grid. Save to "Mi colección" (localStorage in the demo) from every card and every detail view. Tabs with counts: Todas / Guardadas / Destacadas.

**4. The Object (detail, the "expediente").**
Clicking a card morphs its thumbnail into the detail hero (`<ViewTransition>` shared element, `name` = object id). Detail layout: full image (`object-contain`, zoom on click), title in Spanish + original title, museum badge + permanent catalogue link + Wikidata/Commons links, tabs (Descripción / Contexto / Materiales y técnica / Ubicación), a "Historia de la pieza" feed (provenance, exhibitions, restorations — with real data where available, otherwise omit the section, do not invent entries), dimensions, inventory number, credits, "Obras relacionadas" (same culture / same period / same museum), Save + Share. Breadcrumb "Volver a la colección". Escape closes the drawer/modal; focus returns to the card that opened it (UI SDK focus recovery).

**5. The Timeline (visual, by era, not by fake centuries).**
A vertical rail of eras, selectable, current era highlighted (Canva pattern), with a view switcher (Línea de tiempo / Lista). Eras must be historically honest: use date ranges (e.g. "1200–400 a. C.", "400 a. C.–200 d. C.", "600–900", "900–1500"), never a single invented year, never "Siglo 21" for a Valdivia figure, never "Posclásico 1600–2000". Each era shows its objects in a horizontal scroll of square cards. "Fecha desconocida" is a separate, clearly labelled group at the end, not a century.

**6. Games + Guide (optional, keep small).**
Keep the existing games idea as a "Kit del explorador" teaser (Memorama / matching) — one playable mini-game is enough for the demo, with real demo objects. Optional "Ask the guide" panel using ChatCN patterns (PromptInput + Thread) that answers ONLY from the demo data (museum, culture, date range, material, source link) and says "No lo sé a partir de estos datos" when the data does not contain the answer. If this does not fit cleanly, omit it and say so.

**7. Recommendations for institutions (required by the challenge).**
A dedicated page/section "Para los museos" with the concrete recommendations: permanent link per object, inventory number, title in original language + Spanish/English, date as a range with era, place of origin + controlled culture vocabulary, open licence (CC0 / CC BY), photo minimum 1200 px + 400 px thumbnail, Wikidata QID, API or CSV/JSON dump, and a per-museum data-quality scorecard for the demo museums (Rietberg + Cleveland) showing what each one already publishes and what is missing.

## DATA — DEMO DATASET (CURATED, CORRECTED, REAL)

Do not fetch the live API. Do not use the live Render backend. Build `data/objects.json` by hand from the verified facts below, with **12–20 objects** (not 681 — this is a demo of the flow, not a data migration):

- **10–14 from Museum Rietberg, Zürich** (Reinhart Collection). Real examples to include, with their real inventory numbers and real Wikimedia Commons images (400 px thumbs via `https://upload.wikimedia.org/wikipedia/commons/thumb/…/400px-…`, full image via the original Commons URL):
  - `2025.497` — Figura, Chupícuaro, Michoacán, México, siglo VII a. C.–siglo I d. C., arcilla cocida pintada, 3,9 × 2 × 1,8 cm. Spanish title: "Figura de Chupícuaro". Original title: "Figur".
  - `2025.498` — Figura de Chupícuaro, 650 a. C.–100 d. C.
  - `2025.1169` — "Gürtel" → Spanish "Cinturón / faja textil", Perú, 200 a. C.–600 d. C., fibra natural, tejeduría, 75 × 106 cm.
  - `2025.1172` — "Gewebe mit Tiermuster" → "Tejido con motivos animales", cultura chancay, Perú, 1000–1470 d. C.
  - `2025.936` — "Faja", Inca, Perú, Horizonte Tardío, c. 1438–1533, textil, 10,5 × 79,5 cm.
  - `2025.614` / `2025.616` — Figura, cultura Valdivia, Ecuador, **c. 2300–2000 a. C.** (correct the DB's absurd "2300 a. C. – 2000 d. C."; note the correction in `data/NOTES.md`).
  - Add 4–8 more real Rietberg objects of your choice from the same collection, with the same fields. Every object must have a real Commons image URL that you verify returns HTTP 200; if an image does not load, replace the object, do not ship a broken image.
- **2–6 from a second museum, Cleveland Museum of Art** (from the challenge annex: Commons categories "Mayan art in the Cleveland Museum of Art" and "Pre-Columbian metalwork in the Cleveland Museum of Art"; museum-uploaded images, inventory number + catalogue link). Curate them by hand; if you cannot verify a Cleveland object (inventory + image + catalogue link), include fewer and say so in `data/NOTES.md`. Do NOT invent a Cleveland object.
- **Exclude** the Kuba cup (2025.336, DR Congo) and any object you cannot verify as pre-Columbian American.

### Unified object schema (every object, every museum — this is the harmonisation demo)

```json
{
  "id": "rietberg-2025-497",
  "museum": { "id": "rietberg", "name": "Museum Rietberg, Zürich", "country": "Suiza" },
  "title_es": "Figura de Chupícuaro",
  "title_original": "Figur",
  "title_original_lang": "de",
  "culture": "Chupícuaro",
  "place_of_origin": "Michoacán, México",
  "region": "Mesoamérica",
  "date_start": -700,
  "date_end": 1,
  "date_label": "Siglo VII a. C. – siglo I d. C.",
  "era": "Preclásico tardío",
  "object_type": "Figura",
  "material": "Arcilla, cocida, pintada",
  "dimensions": "3,9 × 2 × 1,8 cm",
  "inventory_number": "2025.497",
  "source_url": "https://rietberg.ch/sammlungen/2025-497",
  "wikidata_qid": null,
  "commons_url": "https://commons.wikimedia.org/wiki/File:…",
  "image_thumb_400": "https://upload.wikimedia.org/wikipedia/commons/thumb/…/400px-…",
  "image_full": "https://upload.wikimedia.org/wikipedia/commons/…",
  "license": "CC BY-SA 4.0",
  "credits": "Donación de Anne-Marie y Caspar Reinhart",
  "featured": true
}
```

Rules:
- `date_start` / `date_end` are integers; BC is negative (e.g. 700 BC = `-700`). A range is always a range; never collapse it to a midpoint or to its last year. If only a century is known, use the century's range. If the date is unknown, `date_start`/`date_end` are `null` and `date_label` is `"Fecha desconocida"`.
- `title_es` is a real Spanish translation (use a small DE→ES dictionary for repeated titles: Figur→Figura, Kopf→Cabeza, Gefäss→Vasija, Schale→Cuenco, Gürtel→Cinturón/faja, Schmuck→Adorno/joya, Stein→Piedra). Keep `title_original` for transparency. Never show a German title as the main title.
- Every object has `museum`, `source_url`, `image_thumb_400`, and `license`. If any is missing, the object does not ship.
- Add `data/NOTES.md` listing: source of each object, every correction you made to the original data (with the original value and the corrected value), and every object you excluded and why.

## BACKEND / PERFORMANCE (DEMO RULES + THE REAL FIX, DOCUMENTED)

Demo rules (must hold in the delivered demo):
- No network call on first paint except the featured image. The door + home shell render from static HTML/CSS.
- Collection data is local JSON, loaded after the door opens, paginated 20/page. Total initial JS + data for the first screen must be far below the current 760 KB single JSON — state the actual measured size in your summary.
- Images: 400 px thumbs in cards/timeline, full image only in the detail view, `loading="lazy"` below the fold, `decoding="async"`, explicit `width`/`height` to avoid layout shift.
- Performance budget (state measured values in your summary): LCP < 2.5 s on a fast connection, no layout shift on image load (CLS ≈ 0), no request larger than 200 KB on first paint except the hero image, keyboard-navigable throughout, works with `prefers-reduced-motion`.
- Also deliver a one-page `PERFORMANCE.md` explaining the real fix for the production app (the demo proves the pattern): paginated API (`/api/objects?museum=&culture=&page=&limit=20`, only the fields the view uses), `Cache-Control` + gzip/Compression, static JSON pre-built at build time as an alternative to the live DB, 400 px thumbs via Wikimedia thumbor / Cloudinary `w_400,q_auto,f_auto`, and moving the API off a free tier that sleeps (Render free) to a server that stays warm — with the frontend staying on Vercel, which was never the slow part (static HTML, 459 bytes, cache HIT).

## ACCESSIBILITY — NON-NEGOTIABLE

- WCAG 2.2 AA. Full keyboard operation: Tab order matches visual order, visible focus, Escape closes every dialog/drawer, focus returns to the opener, arrow keys in grids/lists (UI SDK roving focus), `/` focuses search, `⌘K` opens the palette.
- Every image has a real `alt` (object title + culture + museum); decorative images have `alt=""`. Every icon button has an accessible name. Every modal has `role="dialog"`, `aria-modal`, and a labelled title. Colour is never the only signal (badges have text, not just colour). Reduced motion is fully respected. Test with keyboard only and with a screen reader in mind, and report what you tested.

## ACCEPTANCE CHECKLIST (VERIFY EVERY ITEM BEFORE YOU SAY "DONE")

- [ ] Door opens in <1 s with no data loaded; "Saltar" works; no login wall anywhere.
- [ ] Home: featured artwork + question + search + chips render without waiting for the full collection.
- [ ] Map filters the collection by region; counts are correct.
- [ ] Collection: 20/page, removable filter chips, sort, live update, helpful empty state, quick-view drawer, Save works and persists (localStorage).
- [ ] Detail: thumbnail morphs into hero (`<ViewTransition>`), image is fully visible (`object-contain`), tabs work, source/catalogue/Wikidata links are present and correct, Escape closes and focus returns, related objects are real.
- [ ] Timeline: eras are honest ranges, no "Siglo 21" Valdivia, no "Posclásico 1600–2000", "Fecha desconocida" is a separate group at the end.
- [ ] No German title is shown as the main title; no object shows "Desconocida/o" in five fields; the Kuba cup is absent.
- [ ] Two museums are present, with a museum filter and a museum badge on every object.
- [ ] "Para los museos" page exists with the recommendations + the per-museum scorecard.
- [ ] All images are 400 px thumbs in lists and load lazily; no broken images; no layout shift.
- [ ] Keyboard-only walkthrough passes; `better-accessibility` and `better-interface` audits run and their top findings are fixed.
- [ ] `data/NOTES.md` and `PERFORMANCE.md` exist and are accurate.
- [ ] Final summary lists: stack actually used (Next.js or Vite fallback + why), skills actually loaded / read-as-text / unavailable, measured sizes and timings, and what you deliberately left out.

## OUTPUT

- A runnable demo in this project (build it, run it, and verify it renders — do not deliver untested code).
- File structure: `app/` (or `src/` in the Vite fallback) with `door`, `home`, `map`, `collection`, `object/[id]`, `timeline`, `games`, `museums` routes; `components/` built from UI SDK primitives + shadcn; `data/objects.json` + `data/NOTES.md`; `lib/` for the unified schema, date-range helpers, and the DE→ES title dictionary; `PERFORMANCE.md`; `NEXTJS-MAPPING.md` only if you used the Vite fallback.
- Final summary in English, short, with: what you built, the flow in 6 steps, the skills you actually used, measured performance, and the 3 decisions you would change first when porting this into the real Amatohtli codebase.
- Do not add a login, a payment, a price, a shopping cart, or any invented object, museum, or date. If data is missing, say it is missing.
