import {
  getMuseumCity,
  hasRealDimensions,
  isMacroRegion,
  type ArtworkObject,
  type MuseumId,
  type RegionName,
} from './schema';

/**
 * Pure deterministic logic for:
 *  1) Unified Map Figure Marker layer (CrowdFigureGlyph)
 *  2) "Guardián de la colección" v6+ on the Real Americas Map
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
  routeT: number;
  factBubble: string;
  gapNote: string;
}

export function classifyCrowdState(
  obj: ArtworkObject,
  visitedIds: ReadonlySet<string>
): CrowdFigureState {
  if (visitedIds.has(obj.id)) return 'blue';

  const origTitle = obj.title_original ?? '';
  const hasUncertainAttribution =
    origTitle.includes('?') ||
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

function getShortMuseumLabel(obj: ArtworkObject): string {
  if (obj.museum.id === 'rietberg') return 'Zúrich (Rietberg)';
  if (obj.museum.id === 'birmingham') return 'Birmingham (BMA)';
  if (obj.museum.id === 'cleveland') return 'Cleveland (CMA)';
  return getMuseumCity(obj.museum);
}

export function buildVerifiedFactBubble(obj: ArtworkObject): string {
  const prov = obj.provenance ?? [];
  const lastProv = prov[prov.length - 1];
  const yearMatch = lastProv?.period.match(/\d{4}/);
  const museumShort = getShortMuseumLabel(obj);
  const origTitle = obj.title_original ?? '';

  if (obj.culture === 'Valdivia') {
    return `Esta figura ${obj.culture} viajó de ${obj.place_of_origin} a ${museumShort} en 2025 · datación corregida: ${obj.date_label}.`;
  }
  if (origTitle.includes('?')) {
    return `Filiación ${obj.culture} marcada con «(?)» en ${museumShort} · procedencia declarada: ${obj.place_of_origin}.`;
  }
  if (yearMatch) {
    return `${obj.title_es} (${obj.culture}) llegó de ${obj.place_of_origin} a ${museumShort} (${yearMatch[0]}) · licencia ${obj.license}.`;
  }
  return `${obj.title_es} (${obj.culture}, ${obj.date_label}) se conserva hoy en ${museumShort} · inv. ${obj.inventory_number}.`;
}

export function buildVerifiedGapNote(obj: ArtworkObject): string {
  const origTitle = obj.title_original ?? '';
  if (obj.culture === 'Valdivia') {
    return 'Fecha corregida: Wikidata marcaba +2000 d. C.; verificado en c. 2300–2000 a. C.';
  }
  if (origTitle.includes('?')) {
    return 'Atribución incierta «(?)» y sin sitio exacto de excavación.';
  }
  if (!obj.wikidata_qid) {
    return `Sin Wikidata QID vinculado aún; catálogo verificado en ${obj.museum.name}.`;
  }
  if (obj.culture === 'Chimú') {
    return 'Horquilla afinada de 100–1470 d. C. al horizonte Chimú (900–1470 d. C.).';
  }
  if (!hasRealDimensions(obj.dimensions)) {
    return `Sin dimensiones publicadas; región declarada: ${obj.place_of_origin}.`;
  }
  return `Sin coordenadas de hallazgo; región declarada: ${obj.place_of_origin} (${obj.region}).`;
}

export function buildShortGapBadge(obj: ArtworkObject): string {
  const origTitle = obj.title_original ?? '';
  if (obj.culture === 'Valdivia') return 'Fecha corregida (a. C.)';
  if (origTitle.includes('?')) return 'Atribución «(?)»';
  if (!obj.wikidata_qid) return 'Sin Wikidata QID';
  if (obj.culture === 'Chimú') return 'Horquilla Chimú';
  if (!hasRealDimensions(obj.dimensions)) return 'Sin dimensiones';
  return 'Sin sitio de hallazgo';
}

export function buildMapCrowdFigures(
  objects: readonly ArtworkObject[],
  visitedIds: ReadonlySet<string>,
  maxCount = objects.length || 19
): MapCrowdFigure[] {
  const mappable = objects.filter((o) => isMacroRegion(o.region));
  const selected = mappable.slice(0, maxCount);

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
      region: obj.region as RegionName,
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
// "GUARDIÁN DE LA COLECCIÓN" v6+ — Real Americas Map Mini-Game Engine
// =============================================================================

export const GUARDIAN_DURATION_SEC = 90;
export const GUARDIAN_PISTA_COST = 15;
export const GUARDIAN_ATTENTION_MAX = 100;
export const GUARDIAN_ATTENTION_REGEN_PER_SEC = 10;
export const GUARDIAN_TARGET_TOTAL = 19;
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
  state: CrowdFigureState;
  status: GuardianFigureStatus;
  routeProgress: number;
  launchDelaySec: number;
  arcSpeed: number;
  pistaFact: string;
  gapNote: string;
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
  tutorialActive: boolean;
  tutorialTargetId: string | null;
  resolvedCount: number;
  lostCount: number;
  maxLost: number;
  targetCount: number;
  attention: number;
  score: number;
  streak: number;
  combo: number;
  lastFactBanner: string | null;
  lastPop: GuardianPopEvent | null;
  popSeq: number;
  figures: GuardianFigure[];
}

function selectGuardianRoundSample(objects: readonly ArtworkObject[]): ArtworkObject[] {
  const mappable = objects.filter((o) => isMacroRegion(o.region));
  if (mappable.length <= GUARDIAN_TARGET_TOTAL) {
    return [...mappable];
  }
  // Ensure representation from all active museums (including Birmingham if present)
  const birmingham = mappable.filter((o) => o.museum.id === 'birmingham').slice(0, 4);
  const cleveland = mappable.filter((o) => o.museum.id === 'cleveland').slice(0, 6);
  const pickedIds = new Set([...birmingham, ...cleveland].map((o) => o.id));
  const rietberg = mappable.filter((o) => !pickedIds.has(o.id)).slice(0, GUARDIAN_TARGET_TOTAL - pickedIds.size);
  return [...birmingham, ...cleveland, ...rietberg].slice(0, GUARDIAN_TARGET_TOTAL);
}

export function createGuardianInitialState(
  objects: readonly ArtworkObject[],
  phase: GuardianPhase = 'rules',
  options?: { tutorial?: boolean }
): GuardianGameState {
  const list = selectGuardianRoundSample(objects);
  const useTutorial = options?.tutorial ?? true;

  const figures: GuardianFigure[] = list.map((obj, idx) => {
    const origTitle = obj.title_original ?? '';
    const isRed =
      origTitle.includes('?') ||
      (obj.provenance ?? []).some((p) => /galleries|galería|vendido/i.test(p.event));

    const wave = Math.floor(idx / 4);
    const launchDelaySec = idx === 0 ? 0 : wave * 6.5 + (idx % 4) * 1.4;
    const arcSpeed = isRed ? 0.031 : 0.021 + (idx % 3) * 0.003;

    return {
      id: `gfig-${obj.id}`,
      objectId: obj.id,
      title: obj.title_es,
      culture: obj.culture,
      region: obj.region as RegionName,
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

export function tickGuardianState(
  state: GuardianGameState,
  dtSec: number
): GuardianGameState {
  if (state.phase !== 'playing') return state;
  if (state.tutorialActive) return state;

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
