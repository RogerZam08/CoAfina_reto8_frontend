import type { ArtworkObject, MuseumId, RegionName } from './schema';

/**
 * Pure deterministic logic for:
 *  1) Unified Map Figure Marker layer (Fix 1 — all 19 verified objects as CrowdFigureGlyph)
 *  2) "Guardián de la colección" v6 Rebuild on the Real Americas Map (Fix 5)
 *     - Figures stand at real origin pins and walk their Bezier arc toward Rietberg/Cleveland.
 *     - Direct click / Tab+Enter drops verified Pista directly (no dotted placement circle).
 *     - 15-second interactive tutorial pauses timer & walking until first highlighted yellow figure is rescued.
 *     - Visible 19-gap checklist ticks off live (pending / rescued / lost).
 *     - Integer "EN EL MUSEO" lost counter (no abstract percentage).
 *
 * Every fact, gap note, and Pista is derived strictly from verified fields in data/objects.json.
 */

export type CrowdFigureState = 'yellow' | 'blue' | 'red';
export type CrowdMotif = 'valdivia' | 'maya' | 'chancay';

export interface MapCrowdFigure {
  id: string;
  objectId: string;
  title: string;
  culture: string;
  region: RegionName;
  museumId: MuseumId;
  museumName: string;
  motif: CrowdMotif;
  state: CrowdFigureState;
  /** Normalized progress along origin->museum Bezier route (0..1) */
  routeT: number;
  /** Verified single-sentence Spanish fact from data/objects.json */
  factBubble: string;
  /** Verified gap or provenance note explaining yellow/red state */
  gapNote: string;
}

/**
 * Classifies an artwork's real metadata/provenance transparency status from verified fields:
 * - blue: Passport-stamped / already visited by the explorer.
 * - red: contested attribution (e.g. "(?)" in title_original) or provenance starting in
 *        a commercial gallery without excavation record.
 * - yellow: verified metadata gap (missing Wikidata QID, corrected date range, or no findspot).
 */
export function classifyCrowdState(
  obj: ArtworkObject,
  visitedIds: ReadonlySet<string>
): CrowdFigureState {
  if (visitedIds.has(obj.id)) return 'blue';

  const hasUncertainAttribution =
    obj.title_original.includes('?') ||
    obj.title_es.toLowerCase().includes('atribución probable');
  const hasGalleryOnlyProvenance = (obj.provenance ?? []).some((p) =>
    /galleries|galería|vendido/i.test(p.event)
  );
  if (hasUncertainAttribution || hasGalleryOnlyProvenance) {
    return 'red';
  }

  return 'yellow';
}

export function pickFigureMotif(obj: ArtworkObject): CrowdMotif {
  if (obj.culture === 'Maya' || obj.region === 'Mesoamérica') return 'maya';
  if (
    /textil|fibra|tejido|faja/i.test(obj.material) ||
    obj.culture === 'Chancay' ||
    obj.culture === 'Inca'
  ) {
    return 'chancay';
  }
  return 'valdivia';
}

export function buildVerifiedFactBubble(obj: ArtworkObject): string {
  const prov = obj.provenance ?? [];
  const lastProv = prov[prov.length - 1];
  const yearMatch = lastProv?.period.match(/\d{4}/);
  const museumShort =
    obj.museum.id === 'rietberg' ? 'Zúrich (Rietberg)' : 'Cleveland (CMA)';

  if (obj.culture === 'Valdivia') {
    return `Esta figura ${obj.culture} viajó de ${obj.place_of_origin} a ${museumShort} en 2025 · datación corregida: ${obj.date_label}.`;
  }
  if (obj.title_original.includes('?')) {
    return `Filiación ${obj.culture} marcada con «(?)» en ${museumShort} · procedencia declarada: ${obj.place_of_origin}.`;
  }
  if (yearMatch) {
    return `${obj.title_es} (${obj.culture}) llegó de ${obj.place_of_origin} a ${museumShort} (${yearMatch[0]}) · licencia ${obj.license}.`;
  }
  return `${obj.title_es} (${obj.culture}, ${obj.date_label}) se conserva hoy en ${museumShort} · inv. ${obj.inventory_number}.`;
}

export function buildVerifiedGapNote(obj: ArtworkObject): string {
  if (obj.culture === 'Valdivia') {
    return 'Fecha corregida: Wikidata marcaba +2000 d. C.; verificado en c. 2300–2000 a. C.';
  }
  if (obj.title_original.includes('?')) {
    return 'Atribución incierta «(?)» y sin sitio exacto de excavación.';
  }
  if (!obj.wikidata_qid) {
    return `Sin Wikidata QID vinculado aún; catálogo verificado en ${obj.museum.name}.`;
  }
  if (obj.culture === 'Chimú') {
    return 'Horquilla afinada de 100–1470 d. C. al horizonte Chimú (900–1470 d. C.).';
  }
  if (!obj.dimensions) {
    return `Sin dimensiones publicadas; región declarada: ${obj.place_of_origin}.`;
  }
  return `Sin coordenadas de hallazgo; región declarada: ${obj.place_of_origin} (${obj.region}).`;
}

export function buildShortGapBadge(obj: ArtworkObject): string {
  if (obj.culture === 'Valdivia') return 'Fecha corregida (a. C.)';
  if (obj.title_original.includes('?')) return 'Atribución «(?)»';
  if (!obj.wikidata_qid) return 'Sin Wikidata QID';
  if (obj.culture === 'Chimú') return 'Horquilla Chimú';
  if (!obj.dimensions) return 'Sin dimensiones';
  return 'Sin sitio de hallazgo';
}

/**
 * Builds the unified Map marker figures for up to `maxCount` objects (default 19 = all verified objects).
 * Guarantees all 3 visual states (yellow / blue / red) remain clear even on a fresh visit
 * by marking `rietberg-2025-1172` (Chancay CC0 baseline) blue when `visitedIds` is empty.
 */
export function buildMapCrowdFigures(
  objects: readonly ArtworkObject[],
  visitedIds: ReadonlySet<string>,
  maxCount = 19
): MapCrowdFigure[] {
  const selected = objects.slice(0, maxCount);

  return selected.map((obj) => {
    let state = classifyCrowdState(obj, visitedIds);
    if (visitedIds.size === 0 && obj.id === 'rietberg-2025-1172') {
      state = 'blue';
    }

    return {
      id: `crowd-${obj.id}`,
      objectId: obj.id,
      title: obj.title_es,
      culture: obj.culture,
      region: obj.region,
      museumId: obj.museum.id,
      museumName: obj.museum.name,
      motif: pickFigureMotif(obj),
      state,
      routeT: 0,
      factBubble: buildVerifiedFactBubble(obj),
      gapNote: buildVerifiedGapNote(obj),
    };
  });
}

// =============================================================================
// "GUARDIÁN DE LA COLECCIÓN" v6 — Real Americas Map Mini-Game Engine
// =============================================================================

export const GUARDIAN_DURATION_SEC = 90;
export const GUARDIAN_PISTA_COST = 15;
export const GUARDIAN_ATTENTION_MAX = 100;
export const GUARDIAN_ATTENTION_REGEN_PER_SEC = 10;
export const GUARDIAN_TARGET_TOTAL = 19;
/** Number of unrescued figures reaching the museum before defeat */
export const GUARDIAN_MAX_LOST = 5;

export type GuardianPhase = 'rules' | 'playing' | 'won' | 'lost';
export type GuardianFigureStatus = 'pending' | 'rescued' | 'lost';

export interface GuardianFigure {
  id: string;
  objectId: string;
  title: string;
  culture: string;
  region: RegionName;
  museumId: MuseumId;
  museumName: string;
  motif: CrowdMotif;
  /** Visual state: yellow = gap, red = urgent contested provenance, blue = rescued */
  state: CrowdFigureState;
  /** Checklist status: pending | rescued (blue tick) | lost (red X at museum) */
  status: GuardianFigureStatus;
  /** Progress along real origin->museum Bezier arc (0 = origin pin, 1 = museum vitrine) */
  routeProgress: number;
  /** Delay in seconds before this wave begins walking (after tutorial finishes) */
  launchDelaySec: number;
  /** Arc travel speed in progress-units per second (~0.022..0.036 => 28-45s crossing) */
  arcSpeed: number;
  /** Verified Pista fact from data/objects.json */
  pistaFact: string;
  /** Verified metadata gap summary */
  gapNote: string;
  /** Short label for the 19-gap checklist */
  gapBadge: string;
}

export interface GuardianPopEvent {
  id: number;
  figureId: string;
  text: string;
  tone: 'score' | 'info' | 'lost';
}

export interface GuardianGameState {
  phase: GuardianPhase;
  timeRemaining: number;
  elapsedSec: number;
  /** Interactive first-drop tutorial: pauses timer & walking until highlighted yellow figure is clicked */
  tutorialActive: boolean;
  tutorialTargetId: string | null;
  resolvedCount: number;
  lostCount: number;
  maxLost: number;
  targetCount: number;
  attention: number; // 0..100 (spent when dropping a verified Pista)
  score: number;
  streak: number;
  combo: number; // 1..5
  lastFactBanner: string | null;
  lastPop: GuardianPopEvent | null;
  popSeq: number;
  figures: GuardianFigure[];
}

export function createGuardianInitialState(
  objects: readonly ArtworkObject[],
  phase: GuardianPhase = 'rules',
  options?: { tutorial?: boolean }
): GuardianGameState {
  const list = objects.slice(0, GUARDIAN_TARGET_TOTAL);
  const useTutorial = options?.tutorial ?? true;

  const figures: GuardianFigure[] = list.map((obj, idx) => {
    const isRed =
      obj.title_original.includes('?') ||
      (obj.provenance ?? []).some((p) => /galleries|galería|vendido/i.test(p.event));

    // Stagger departure waves so the visitor has breathing room across 90s
    const wave = Math.floor(idx / 4);
    const launchDelaySec = idx === 0 ? 0 : wave * 6.5 + (idx % 4) * 1.4;
    const arcSpeed = isRed ? 0.031 : 0.021 + (idx % 3) * 0.003;

    return {
      id: `gfig-${obj.id}`,
      objectId: obj.id,
      title: obj.title_es,
      culture: obj.culture,
      region: obj.region,
      museumId: obj.museum.id,
      museumName: obj.museum.name,
      motif: pickFigureMotif(obj),
      state: isRed ? 'red' : 'yellow',
      status: 'pending',
      routeProgress: 0,
      launchDelaySec,
      arcSpeed,
      pistaFact: buildVerifiedFactBubble(obj),
      gapNote: buildVerifiedGapNote(obj),
      gapBadge: buildShortGapBadge(obj),
    };
  });

  // Pick a clear Valdivia / yellow figure for the 15-second interactive tutorial
  const tutorialCandidate =
    figures.find((f) => f.objectId === 'rietberg-2025-614') ??
    figures.find((f) => f.state === 'yellow') ??
    figures[0] ??
    null;

  return {
    phase,
    timeRemaining: GUARDIAN_DURATION_SEC,
    elapsedSec: 0,
    tutorialActive: useTutorial && Boolean(tutorialCandidate),
    tutorialTargetId: useTutorial && tutorialCandidate ? tutorialCandidate.id : null,
    resolvedCount: 0,
    lostCount: 0,
    maxLost: GUARDIAN_MAX_LOST,
    targetCount: list.length || GUARDIAN_TARGET_TOTAL,
    attention: 90,
    score: 0,
    streak: 0,
    combo: 1,
    lastFactBanner:
      useTutorial && tutorialCandidate
        ? `Haz clic en la figurita amarilla destacada (${tutorialCandidate.title}) para soltar su primera Pista verificada.`
        : 'Haz clic (o Tab + Enter) directamente sobre cada figura amarilla o roja para soltar su Pista verificada.',
    lastPop: null,
    popSeq: 0,
    figures,
  };
}

/**
 * Direct click / Tab+Enter interaction (Fix 5 — no dotted placement circle):
 * - Pending yellow/red figure -> costs 15 attention, turns blue ('rescued'), +100*combo pop,
 *   ticks checklist, and ends tutorial mode on first drop so timer + walking begin.
 * - Already-blue figure -> costs 0 attention, shows "Esa ya está rescatada" (never punishes).
 * - Already-lost figure -> costs 0 attention, informs it already reached the museum.
 */
export function dropGuardianPistaOnFigure(
  state: GuardianGameState,
  figureId: string
): {
  nextState: GuardianGameState;
  outcome: 'rescued' | 'already-rescued' | 'already-lost' | 'no-attention' | 'ignored';
  pointsAwarded: number;
} {
  if (state.phase !== 'playing') {
    return { nextState: state, outcome: 'ignored', pointsAwarded: 0 };
  }

  const target = state.figures.find((f) => f.id === figureId);
  if (!target) {
    return { nextState: state, outcome: 'ignored', pointsAwarded: 0 };
  }

  if (target.status === 'rescued' || target.state === 'blue') {
    const seq = state.popSeq + 1;
    return {
      nextState: {
        ...state,
        popSeq: seq,
        lastPop: { id: seq, figureId, text: 'Esa ya está rescatada', tone: 'info' },
        lastFactBanner: `Esa ya está rescatada (${target.title}) — no cuesta atención.`,
      },
      outcome: 'already-rescued',
      pointsAwarded: 0,
    };
  }

  if (target.status === 'lost') {
    const seq = state.popSeq + 1;
    return {
      nextState: {
        ...state,
        popSeq: seq,
        lastPop: { id: seq, figureId, text: 'Ya llegó al museo', tone: 'lost' },
        lastFactBanner: `${target.title} ya llegó al museo sin su ficha. Rescata las piezas activas en ruta.`,
      },
      outcome: 'already-lost',
      pointsAwarded: 0,
    };
  }

  if (state.attention < GUARDIAN_PISTA_COST) {
    const seq = state.popSeq + 1;
    return {
      nextState: {
        ...state,
        popSeq: seq,
        lastPop: { id: seq, figureId, text: 'Recargando atención…', tone: 'info' },
        lastFactBanner: `Necesitas ${GUARDIAN_PISTA_COST} de atención (se recarga automáticamente).`,
      },
      outcome: 'no-attention',
      pointsAwarded: 0,
    };
  }

  const nextAttention = Math.max(0, state.attention - GUARDIAN_PISTA_COST);
  const nextStreak = state.streak + 1;
  const nextCombo = Math.min(5, 1 + Math.floor(nextStreak / 2));
  const pointsAwarded = 100 * nextCombo;
  const seq = state.popSeq + 1;

  const nextFigures = state.figures.map((fig) =>
    fig.id === figureId
      ? { ...fig, state: 'blue' as const, status: 'rescued' as const }
      : fig
  );

  const nextResolved = nextFigures.filter((f) => f.status === 'rescued').length;
  const allSettled = nextResolved + state.lostCount >= state.targetCount;
  const won = allSettled && state.lostCount < state.maxLost;

  return {
    nextState: {
      ...state,
      phase: won ? 'won' : 'playing',
      tutorialActive: false,
      tutorialTargetId: null,
      resolvedCount: nextResolved,
      attention: Math.min(GUARDIAN_ATTENTION_MAX, nextAttention + 4),
      score: state.score + pointsAwarded,
      streak: nextStreak,
      combo: nextCombo,
      popSeq: seq,
      lastPop: {
        id: seq,
        figureId,
        text: `+${pointsAwarded}`,
        tone: 'score',
      },
      lastFactBanner: `PISTA VERIFICADA: ${target.pistaFact}`,
      figures: nextFigures,
    },
    outcome: 'rescued',
    pointsAwarded,
  };
}

/**
 * Advances the Guardian simulation by `dtSec` seconds.
 * - While `tutorialActive === true`: timer AND figures are paused so the visitor
 *   completes their first guided drop stress-free.
 * - Once active: launched pending figures walk smoothly along their real origin->museum arc.
 * - Reaching `routeProgress >= 1` marks the figure `'lost'` (red X on checklist) and increments
 *   the integer `lostCount` ("EN EL MUSEO").
 */
export function tickGuardianState(
  state: GuardianGameState,
  dtSec: number
): GuardianGameState {
  if (state.phase !== 'playing') return state;

  // Pause clock & walking until the first tutorial drop lands
  if (state.tutorialActive) {
    return state;
  }

  const nextElapsed = Number((state.elapsedSec + dtSec).toFixed(2));
  const nextTime = Math.max(0, Number((state.timeRemaining - dtSec).toFixed(2)));
  let nextLostCount = state.lostCount;
  let lastLostTitle: string | null = null;
  let lastLostId: string | null = null;

  const nextFigures = state.figures.map((fig) => {
    if (fig.status !== 'pending') return fig;
    if (nextElapsed < fig.launchDelaySec) return fig;

    const nextProgress = fig.routeProgress + fig.arcSpeed * dtSec;
    if (nextProgress >= 1) {
      nextLostCount += 1;
      lastLostTitle = fig.title;
      lastLostId = fig.id;
      return {
        ...fig,
        routeProgress: 1,
        status: 'lost' as const,
      };
    }
    return {
      ...fig,
      routeProgress: Number(nextProgress.toFixed(4)),
    };
  });

  const nextAttention = Math.min(
    GUARDIAN_ATTENTION_MAX,
    Math.round((state.attention + GUARDIAN_ATTENTION_REGEN_PER_SEC * dtSec) * 10) / 10
  );

  const allSettled = state.resolvedCount + nextLostCount >= state.targetCount;
  const lost = nextLostCount >= state.maxLost || (nextTime <= 0 && !allSettled);
  const won = !lost && allSettled;

  let seq = state.popSeq;
  let nextPop = state.lastPop;
  let nextBanner = state.lastFactBanner;
  if (lastLostTitle && lastLostId) {
    seq += 1;
    nextPop = { id: seq, figureId: lastLostId, text: '✕ En el museo', tone: 'lost' };
    nextBanner = `${lastLostTitle} llegó al museo sin su Pista (${nextLostCount}/${state.maxLost} en el museo).`;
  }

  return {
    ...state,
    phase: lost ? 'lost' : won ? 'won' : 'playing',
    elapsedSec: nextElapsed,
    timeRemaining: nextTime,
    lostCount: nextLostCount,
    attention: nextAttention,
    popSeq: seq,
    lastPop: nextPop,
    lastFactBanner: nextBanner,
    figures: nextFigures,
  };
}

export function getGuardianRating(
  score: number,
  resolvedCount: number,
  targetCount: number,
  lostCount = 0
): string {
  if (resolvedCount >= targetCount && lostCount === 0) return '¡EXPEDICIÓN COMPLETA!';
  if (resolvedCount >= targetCount - 4 && lostCount < GUARDIAN_MAX_LOST) {
    return '¡EXPEDICIÓN RESCATADA!';
  }
  if (score >= 1600) return 'GRAN RASTRO';
  if (score >= 700) return 'BUEN RASTRO';
  return '¡SE PERDIÓ EL RASTRO!';
}
