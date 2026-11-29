# ADR 0002 — Consolidación de los repositorios de GitHub

- **Estado:** **Reemplazada** (29-nov-2026) por la regla nueva de Kepler (ver «Reemplazo» al final). Los pasos 1–2 quedan como historia de lo hecho. **El paso 4 (repo único) quedó aprobado por Kepler y hecho el 29-nov 05:20** (ver «Repo único: hecho»).
- **Fecha:** 2026-11-28 · revisada 2026-11-29 (T-033)

## Contexto (revisado en los repos, no en la opinión previa)
Ambos repos son forks de BrandoLightx23 y pertenecen a la cuenta **RogerZam08**; Kepler tiene permiso de escritura.

**`CoAfina_reto8_frontend`** (4 commits, 2 ramas):
- `175630e` (Roger Zambrano, 28-nov 14:59 −05) — importa la demo **v6** de AI Studio (trae AUDIT-v4..v6, 127 archivos `.aistudio/`) "conectada a backend PostgreSQL, Birmingham y paginación".
- `371fe51` (Roger, 15:04) — README.
- `f54e985` (Anghelo, 18:03 −06) = **main** — trabajo propio del equipo: bilingüe ES/EN, offline-first contra `/api/artworks`, guía curatorial local, "Voces plurales", cajón de catálogo por museo, trivias, descargas JSON/CSV/GeoJSON; borra `.aistudio/`.
- `7fb505a` (Roger, 22:42 −05) = **feat/roger-geocultura** — juego GeoCultura, portada de Museos, limpieza de Colección (−1.558 líneas en GamesPage).

**`CoAfina_Reto8_backend`** (7 commits): historia original de Brando (jun–nov 2026) + Roger (sync Wikimedia/Birmingham, `/api/artworks`) + Anghelo (API multimuseo offline-first, Express 5, 3 vías de ingesta: Cleveland API, Commons Birmingham, Wikidata Rietberg; snapshot `data/catalog-snapshot.json`; 9 archivos de test). Todo es del proyecto; no hay nada ajeno.

**Comparación con la v9 del workspace:** GitHub está en la v6, no "dos versiones atrás". main y la v9 se separaron desde la v6 y cambian los mismos archivos: GamesPage (2.674 líneas distintas), MapPage (1.118), CrowdFigureGlyph (971), guardian-game (945), MuseumsPage (816), CollectionPage (699), TimelinePage (661). Solo en v9: AUDIT-v7..v9, LivingDamask, JurorModeBar, ColophonPage, detail-journey, SiteFooter vivo. Solo en main: `lib/api.ts`, `lib/i18n.ts`, `lib/quiz-games.ts`, LanguageContext, PluralVoicesPanel, MuseumCatalogDrawer, CuratorialGuide.

## Decisión
1. **No sobrescribir main.** Un push de la v9 sobre main borraría el trabajo de Roger y Anghelo de hoy.
2. **La v9 va a la rama `v9-fronteada-final`**, creada desde `175630e` (la v6, ancestro común) para que el diff muestre v6 → v9 y una fusión futura tenga base de 3 vías. Hecho: commit `cb40e26`.
3. **Regla de Kepler (28-nov-2026, 23:10): main no se fusiona.** Trabajamos en nuestro entorno sobre `v9-fronteada-final` (el workspace es ahora un repo git en esa rama). No se empuja a main (hook `pre-push` local lo bloquea) y no se toma nada de main por fusión. Cada idea que otro haya implementado en main se evalúa como **idea**: si encaja con nuestra versión, se reimplementa sobre la v9; si no encaja, se espera a hablar con su autor para ver si reestructurada cabe en nuestra base (ticket T-013). La intención de Kepler es retirar después lo que se hizo en main, cuando se hable con el equipo.
4. **Repo único** (propuesta, ticket T-014): el frontend será el repo único, con el backend dentro de `backend/` mediante `git subtree add` (conserva la historia de Brando, Roger y Anghelo). Se hace **después** de T-013 y con el acuerdo del equipo, porque Anghelo y Roger empujaron a los dos repos hoy y el backend puede tener despliegues atados a su repo.

## Consecuencias
- Nadie pierde trabajo; la v9 ya está en GitHub.
- main sigue sin las mejoras v7–v9 hasta T-013.
- Hay que hablar con Roger y Anghelo antes de T-013/T-014.
- Hallazgo de build: con npm, `esbuild ^0.25` choca con el peer opcional de vite 8.4 (`^0.27 || ^0.28`); hace falta `--legacy-peer-deps` o usar bun (el repo trae `bun.lock`).

## Reemplazo (29-nov-2026, T-033): regla nueva de Kepler
El paso 3 («main no se fusiona; cada idea se reimplementa») queda **reemplazado**:
1. **Se fusiona todo localmente** en `v9-fronteada-final` lo que los compañeros subieron a `origin/main` (frontend `9188ee0`; backend en su propio ticket), **por funcionalidad**, no con un merge a ciegas: nuestras decisiones de diseño (Puerta, Línea de tiempo zigzag, Expedición, Detalle) mandan.
2. **Cada integración deja constancia** en un commit propio con la autoría del compañero en el mensaje: «Integra trabajo de Anghelo (377ba39): …».
3. Lo que no encaja se anota como **descartado y por qué** en la tabla del ticket (T-033 para el frontend).
4. **`main` sigue sin tocarse ni empujarse** hasta que Kepler lo diga.

## Repo único: hecho (29-nov-2026, 05:20, T-57)
- Kepler aprobó el paso 4 (mensaje vía T-1, 03:05): **un solo repositorio**, el del frontend (`RogerZam08/CoAfina_reto8_frontend`).
- `git subtree add --prefix=backend <backend> amatohtli-v10-fusion` (commit `d96259c`): el backend vive en `backend/` con su historia (Brando, Roger, Anghelo, Jorge, Stalin y las ramas `amatohtli-v9-servidor` → `amatohtli-v10-fusion`, que ya fusionó `origin/main` `2df3222` del repo de backend).
- `tsconfig.json` excluye `backend/` y `video/`; el frontend no cambia.
- La API en vivo (:3101) sigue corriendo desde el worktree `amatohtli-git/backend-t034` en el **mismo commit** (`a84bc1c`) que `backend/`. Los cambios nuevos del backend se hacen en `backend/` de este repo.
- El repo de backend de GitHub queda como histórico; no se borra sin el acuerdo del equipo.

