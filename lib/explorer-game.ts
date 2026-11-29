import type { ArtworkObject, MuseumId, RegionName } from './schema';

/**
 * Pure domain logic for Amatohtli v4's two Memorama replacements and custom galleries:
 * 1. "¿De dónde viene? ¿Dónde está hoy?" (Night Drive explicit rules, combo, grace, rolling score, ratings)
 * 2. "¿Cuál es tu perfil de explorador?" (Delta 3-question visual quiz -> tailored route)
 * 3. UNESCO "Crea tu propia galería" (named filter-based gallery persisted + URL-encoded)
 */

export type ExplorerRating = 'EN CAMINO' | 'BUEN RASTRO' | 'GRAN RASTRO' | 'EXPEDICIÓN PERFECTA';

export interface JourneyChallengeState {
  score: number;
  streak: number;
  combo: number; // 1..5, increments +1 every 2 consecutive full/partial hits, max x5
  roundsCompleted: number;
  perfectRounds: number;
  graceActive: boolean;
  lastOutcome: 'idle' | 'hit' | 'partial' | 'grace' | 'lost';
}

export const CHALLENGE_RULES = {
  originPoints: 100,
  museumPoints: 100,
  streakPerComboStep: 2,
  maxCombo: 5,
  graceDurationMs: 2000,
  totalRounds: 6,
} as const;

export function createInitialChallengeState(): JourneyChallengeState {
  return {
    score: 0,
    streak: 0,
    combo: 1,
    roundsCompleted: 0,
    perfectRounds: 0,
    graceActive: false,
    lastOutcome: 'idle',
  };
}

export interface RoundEvaluation {
  originCorrect: boolean;
  museumCorrect: boolean;
  basePoints: number;
  multiplierUsed: number;
  awardedPoints: number;
  nextState: JourneyChallengeState;
}

/**
 * Evaluates a round of "¿De dónde viene? ¿Dónde está hoy?" using explicit Night Drive rules:
 * - Origin correct: +100
 * - Museum correct: +100
 * - Combo increases +1 every 2 correct answers in a row (max x5)
 * - Wrong answer triggers 2 s grace window; if grace expires or another miss occurs -> "PISTA PERDIDA" (combo resets to x1)
 */
export function evaluateChallengeRound(
  state: JourneyChallengeState,
  target: Pick<ArtworkObject, 'region' | 'museum'>,
  guessRegion: RegionName,
  guessMuseum: MuseumId
): RoundEvaluation {
  const originCorrect = guessRegion === target.region;
  const museumCorrect = guessMuseum === target.museum.id;
  const basePoints =
    (originCorrect ? CHALLENGE_RULES.originPoints : 0) +
    (museumCorrect ? CHALLENGE_RULES.museumPoints : 0);

  if (originCorrect && museumCorrect) {
    const nextStreak = state.streak + 1;
    const nextCombo = Math.min(
      CHALLENGE_RULES.maxCombo,
      1 + Math.floor(nextStreak / CHALLENGE_RULES.streakPerComboStep)
    );
    const awardedPoints = basePoints * nextCombo;
    return {
      originCorrect,
      museumCorrect,
      basePoints,
      multiplierUsed: nextCombo,
      awardedPoints,
      nextState: {
        score: state.score + awardedPoints,
        streak: nextStreak,
        combo: nextCombo,
        roundsCompleted: state.roundsCompleted + 1,
        perfectRounds: state.perfectRounds + 1,
        graceActive: false,
        lastOutcome: 'hit',
      },
    };
  }

  if (originCorrect || museumCorrect) {
    // Partial hit banks base points with current combo and activates grace warning
    const awardedPoints = basePoints * state.combo;
    return {
      originCorrect,
      museumCorrect,
      basePoints,
      multiplierUsed: state.combo,
      awardedPoints,
      nextState: {
        score: state.score + awardedPoints,
        streak: state.streak,
        combo: state.combo,
        roundsCompleted: state.roundsCompleted + 1,
        perfectRounds: state.perfectRounds,
        graceActive: state.combo > 1,
        lastOutcome: 'partial',
      },
    };
  }

  // Both wrong: if already in grace or combo === 1, track lost; otherwise enter 2 s grace window
  if (state.combo > 1 && !state.graceActive) {
    return {
      originCorrect,
      museumCorrect,
      basePoints: 0,
      multiplierUsed: state.combo,
      awardedPoints: 0,
      nextState: {
        ...state,
        roundsCompleted: state.roundsCompleted + 1,
        graceActive: true,
        lastOutcome: 'grace',
      },
    };
  }

  return {
    originCorrect,
    museumCorrect,
    basePoints: 0,
    multiplierUsed: 1,
    awardedPoints: 0,
    nextState: {
      ...state,
      streak: 0,
      combo: 1,
      roundsCompleted: state.roundsCompleted + 1,
      graceActive: false,
      lastOutcome: 'lost',
    },
  };
}

/**
 * Called when the 2-second grace window expires without recovery -> "PISTA PERDIDA".
 */
export function expireGraceWindow(state: JourneyChallengeState): JourneyChallengeState {
  if (!state.graceActive) return state;
  return {
    ...state,
    streak: 0,
    combo: 1,
    graceActive: false,
    lastOutcome: 'lost',
  };
}

/**
 * Night Drive rolling score step: closes ~1/6 of the gap per animation frame.
 */
export function stepRollingScore(displayed: number, target: number): number {
  const gap = target - displayed;
  if (Math.abs(gap) <= 2) return target;
  return displayed + Math.ceil(gap / 6);
}

export function getChallengeRating(score: number): ExplorerRating {
  if (score >= 1600) return 'EXPEDICIÓN PERFECTA';
  if (score >= 1000) return 'GRAN RASTRO';
  if (score >= 500) return 'BUEN RASTRO';
  return 'EN CAMINO';
}

/* ==========================================================================
   DELTA QUIZ: "¿Cuál es tu perfil de explorador?"
   ========================================================================== */

export type ExplorerProfileId = 'maya-piedra' | 'oro-textil' | 'formativo-antiguo';

export interface ExplorerProfileResult {
  id: ExplorerProfileId;
  routeTitle: string;
  badge: string;
  reason: string;
  collectionUrl: string;
  matchCount: number;
}

export interface QuizChoice {
  id: string;
  label: string;
  caption: string;
  artworkId: string;
  pointsTo: ExplorerProfileId;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  choices: [QuizChoice, QuizChoice, QuizChoice];
}

export const EXPLORER_QUIZ_QUESTIONS: readonly QuizQuestion[] = [
  {
    id: 'materia',
    prompt: '1. Si entras primero a una vitrina sin cartela, ¿qué materia te detiene?',
    choices: [
      {
        id: 'piedra',
        label: 'Piedra tallada y relieve',
        caption: 'Inscripciones mayas y lítica ceremonial',
        artworkId: 'cleveland-1962-32',
        pointsTo: 'maya-piedra',
      },
      {
        id: 'oro-textil',
        label: 'Oro martillado y tejido',
        caption: 'Hilos Chancay y metalurgia andina',
        artworkId: 'rietberg-2025-1172',
        pointsTo: 'oro-textil',
      },
      {
        id: 'arcilla',
        label: 'Barro antiguo modelado a mano',
        caption: 'Figurillas Valdivia y Chupícuaro',
        artworkId: 'rietberg-2025-614',
        pointsTo: 'formativo-antiguo',
      },
    ],
  },
  {
    id: 'paisaje',
    prompt: '2. ¿Qué paisaje te gustaría recorrer siguiendo las huellas de una obra?',
    choices: [
      {
        id: 'selva-caliza',
        label: 'Cuenca del Usumacinta y Yucatán',
        caption: 'Ciudades clásicas de Mesoamérica',
        artworkId: 'cleveland-1990-181',
        pointsTo: 'maya-piedra',
      },
      {
        id: 'costa-andes',
        label: 'Costa desértica y valles andinos',
        caption: 'De Colombia hasta el sur del Perú',
        artworkId: 'cleveland-1954-588',
        pointsTo: 'oro-textil',
      },
      {
        id: 'costa-temprana',
        label: 'Aldeas costeras de hace 4 000 años',
        caption: 'Los orígenes cerámicos de América',
        artworkId: 'rietberg-2025-497',
        pointsTo: 'formativo-antiguo',
      },
    ],
  },
  {
    id: 'pregunta',
    prompt: '3. Al abrir el expediente de un museo, ¿qué dato miras primero?',
    choices: [
      {
        id: 'epigrafia',
        label: 'Qué dice la escena o el glifo',
        caption: 'Escritura, linajes y corte ceremonial',
        artworkId: 'cleveland-1990-180',
        pointsTo: 'maya-piedra',
      },
      {
        id: 'tecnica',
        label: 'Cómo fue tejida o fundida la pieza',
        caption: 'Técnicas que sobrevivieron siglos',
        artworkId: 'cleveland-1940-509',
        pointsTo: 'oro-textil',
      },
      {
        id: 'fecha',
        label: 'Qué tan antigua es y qué fechas corrigió el archivo',
        caption: 'Cronología verificada del Formativo',
        artworkId: 'rietberg-2025-616',
        pointsTo: 'formativo-antiguo',
      },
    ],
  },
];

export function computeExplorerProfile(
  answers: readonly ExplorerProfileId[],
  objects: readonly ArtworkObject[]
): ExplorerProfileResult {
  const counts: Record<ExplorerProfileId, number> = {
    'maya-piedra': 0,
    'oro-textil': 0,
    'formativo-antiguo': 0,
  };
  for (const a of answers) counts[a] += 1;

  const winner = (Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ??
    'maya-piedra') as ExplorerProfileId;

  if (winner === 'oro-textil') {
    const matchCount = objects.filter((o) => {
      const m = o.material.toLowerCase();
      return m.includes('oro') || m.includes('fibra') || m.includes('textil');
    }).length;
    return {
      id: 'oro-textil',
      routeTitle: 'Ruta del Oro y el Textil',
      badge: 'Perfil: Mirada material',
      reason:
        'Te detienes en el oficio exacto: metalurgia Sinú y Nasca junto a los tejidos de Chancay e Inca que sobreviven en Zúrich y Cleveland.',
      collectionUrl: '/collection?material=Oro+y+metalurgia,Textil',
      matchCount,
    };
  }

  if (winner === 'formativo-antiguo') {
    const matchCount = objects.filter((o) => o.date_start !== null && o.date_start < 0).length;
    return {
      id: 'formativo-antiguo',
      routeTitle: 'Ruta del Formativo Antiguo',
      badge: 'Perfil: Cronista del origen',
      reason:
        'Buscas las piezas más antiguas del archivo: figurillas Valdivia (c. 2300–2000 a. C.) y cerámica Chupícuaro anteriores a nuestra era.',
      collectionUrl: '/collection?era=formativo-temprano',
      matchCount,
    };
  }

  const matchCount = objects.filter((o) => o.region === 'Mesoamérica').length;
  return {
    id: 'maya-piedra',
    routeTitle: 'Ruta Maya y Mesoamérica',
    badge: 'Perfil: Lector de relieves',
    reason:
      'Te atraen las narrativas talladas y pintadas: el panel calizo del Usumacinta, vasos Chocholá y cerámica polícroma de cortes mayas.',
    collectionUrl: '/collection?region=Mesoam%C3%A9rica',
    matchCount,
  };
}

/* ==========================================================================
   UNESCO CUSTOM GALLERIES: /collection?gallery=...
   ========================================================================== */

export interface CustomGallery {
  id: string;
  name: string;
  createdAt: string;
  filters: {
    region?: string;
    culture?: string;
    material?: string;
    museum?: string;
    era?: string;
  };
  objectIds: string[];
}

const CUSTOM_GALLERIES_KEY = 'amatohtli_custom_galleries_v4';

export function loadCustomGalleries(): CustomGallery[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_GALLERIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomGallery(gallery: CustomGallery): CustomGallery[] {
  const existing = loadCustomGalleries().filter((g) => g.id !== gallery.id);
  const next = [gallery, ...existing].slice(0, 12);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CUSTOM_GALLERIES_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

export function encodeGalleryShareParam(gallery: Pick<CustomGallery, 'name' | 'objectIds'>): string {
  const safeName = gallery.name.trim().slice(0, 48).replace(/[|~]/g, '');
  const safeIds = gallery.objectIds.slice(0, 30).join(',');
  return `${safeName}|${safeIds}`;
}

export function decodeGalleryShareParam(
  raw: string | null
): { name: string; objectIds: string[] } | null {
  if (!raw || !raw.includes('|')) return null;
  const [namePart, idsPart] = raw.split('|');
  const ids = (idsPart ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (!namePart?.trim() || ids.length === 0) return null;
  return { name: namePart.trim(), objectIds: ids };
}
