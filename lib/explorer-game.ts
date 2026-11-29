import type { ArtworkObject, MuseumId, RegionName } from './schema';
import { translateRegionLabel, type AppLang } from './i18n';
import { getMaterialCategory } from './collection';
import { classifyEra } from './dates';
import { translatePlace } from './i18n-data';
import { COPY_GAMES } from './copy-games';

/**
 * Pure domain logic for Amatohtli v4's two Memorama replacements and custom galleries:
 * 1. "¿De dónde viene? ¿Dónde está hoy?" (Night Drive explicit rules, combo, grace, rolling score, ratings)
 * 2. "¿Cuál es tu perfil de explorador?" (visual preference quiz -> tailored route)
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

/** Texto visible de una valoración; el id interno (`ExplorerRating`) no cambia. */
export function getChallengeRatingLabel(rating: ExplorerRating, lang: AppLang = 'es'): string {
  return COPY_GAMES[lang].ratings[rating];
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

interface QuizQuestionBase {
  id: string;
  choices: [
    Pick<QuizChoice, 'id' | 'artworkId' | 'pointsTo'>,
    Pick<QuizChoice, 'id' | 'artworkId' | 'pointsTo'>,
    Pick<QuizChoice, 'id' | 'artworkId' | 'pointsTo'>,
  ];
}

/** Estructura fija (ids, obras, perfil al que apunta cada opción): sin texto. */
const QUIZ_BASE: readonly QuizQuestionBase[] = [
  {
    id: 'materia',
    choices: [
      { id: 'piedra', artworkId: 'cleveland-1962-32', pointsTo: 'maya-piedra' },
      { id: 'oro-textil', artworkId: 'rietberg-2025-1172', pointsTo: 'oro-textil' },
      { id: 'arcilla', artworkId: 'rietberg-2025-614', pointsTo: 'formativo-antiguo' },
    ],
  },
  {
    id: 'paisaje',
    choices: [
      { id: 'selva-caliza', artworkId: 'cleveland-1990-181', pointsTo: 'maya-piedra' },
      { id: 'costa-andes', artworkId: 'cleveland-1954-588', pointsTo: 'oro-textil' },
      { id: 'costa-temprana', artworkId: 'rietberg-2025-497', pointsTo: 'formativo-antiguo' },
    ],
  },
  {
    id: 'pregunta',
    choices: [
      { id: 'epigrafia', artworkId: 'cleveland-1990-180', pointsTo: 'maya-piedra' },
      { id: 'tecnica', artworkId: 'cleveland-1940-509', pointsTo: 'oro-textil' },
      { id: 'fecha', artworkId: 'rietberg-2025-616', pointsTo: 'formativo-antiguo' },
    ],
  },
  {
    id: 'detalle',
    choices: [
      { id: 'escena', artworkId: 'cleveland-1990-181', pointsTo: 'maya-piedra' },
      { id: 'fibra', artworkId: 'rietberg-2025-1172', pointsTo: 'oro-textil' },
      { id: 'gesto', artworkId: 'rietberg-2025-614', pointsTo: 'formativo-antiguo' },
    ],
  },
  {
    id: 'comparar',
    choices: [
      { id: 'vasijas', artworkId: 'rietberg-2025-458', pointsTo: 'maya-piedra' },
      { id: 'adornos', artworkId: 'cleveland-1940-509', pointsTo: 'oro-textil' },
      { id: 'figuras', artworkId: 'rietberg-2025-497', pointsTo: 'formativo-antiguo' },
    ],
  },
];

/** Preguntas del cuestionario en el idioma pedido. El resultado se decide por `pointsTo`, no por texto. */
export function getExplorerQuizQuestions(lang: AppLang = 'es'): readonly QuizQuestion[] {
  const texts = COPY_GAMES[lang].quiz.questions;
  return QUIZ_BASE.map((q, qi) => ({
    id: q.id,
    prompt: texts[qi].prompt,
    choices: q.choices.map((c, ci) => ({
      ...c,
      label: texts[qi].choices[ci].label,
      caption: texts[qi].choices[ci].caption,
    })) as QuizQuestion['choices'],
  }));
}

export const EXPLORER_QUIZ_QUESTIONS: readonly QuizQuestion[] = getExplorerQuizQuestions('es');

export function computeExplorerProfile(
  answers: readonly ExplorerProfileId[],
  objects: readonly ArtworkObject[],
  lang: AppLang = 'es'
): ExplorerProfileResult {
  const profiles = COPY_GAMES[lang].quiz.profiles;
  const counts: Record<ExplorerProfileId, number> = {
    'maya-piedra': 0,
    'oro-textil': 0,
    'formativo-antiguo': 0,
  };
  for (const a of answers) counts[a] += 1;

  const winner = (Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ??
    'maya-piedra') as ExplorerProfileId;

  if (winner === 'oro-textil') {
    const matchCount = objects.filter(o => ['Oro y metalurgia', 'Textil'].includes(getMaterialCategory(o.material))).length;
    return {
      id: 'oro-textil',
      routeTitle: profiles['oro-textil'].routeTitle,
      badge: profiles['oro-textil'].badge,
      reason: profiles['oro-textil'].reason,
      collectionUrl: '/collection?material=Oro+y+metalurgia,Textil',
      matchCount,
    };
  }

  if (winner === 'formativo-antiguo') {
    const matchCount = objects.filter((o) => classifyEra(o) === 'formativo-temprano').length;
    return {
      id: 'formativo-antiguo',
      routeTitle: profiles['formativo-antiguo'].routeTitle,
      badge: profiles['formativo-antiguo'].badge,
      reason: profiles['formativo-antiguo'].reason,
      collectionUrl: '/collection?era=formativo-temprano',
      matchCount,
    };
  }

  const matchCount = objects.filter((o) => o.region === 'Mesoamérica').length;
  return {
    id: 'maya-piedra',
    routeTitle: profiles['maya-piedra'].routeTitle,
    badge: profiles['maya-piedra'].badge,
    reason: profiles['maya-piedra'].reason,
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

const MAX_GALLERY_NAME_LENGTH = 48;
const MAX_SHARED_GALLERY_IDS = 25;

export function encodeGalleryShareParam(gallery: Pick<CustomGallery, 'name' | 'objectIds'>): string {
  const safeName = gallery.name.trim().slice(0, MAX_GALLERY_NAME_LENGTH).replace(/[|~]/g, '');
  const safeIds = gallery.objectIds.slice(0, 19).join(',');
  return `${safeName}|${safeIds}`;
}

export function decodeGalleryShareParam(
  raw: string | null
): { name: string; objectIds: string[] } | null {
  if (!raw) return null;
  const sep = raw.indexOf('|');
  if (sep < 0) return null;
  const name = raw.slice(0, sep).trim().slice(0, MAX_GALLERY_NAME_LENGTH);
  const ids = raw
    .slice(sep + 1)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, MAX_SHARED_GALLERY_IDS);
  if (!name || ids.length === 0) return null;
  return { name, objectIds: ids };
}

/* ==========================================================================
   V8 FIX 4: GEOGRAPHY DRAG-AND-DROP ON THE REAL AMERICAS MAP
   ========================================================================== */

export type GeoDropZoneId = `region:${RegionName}` | `museum:${MuseumId}`;

export interface GeoDropZone {
  id: GeoDropZoneId;
  kind: 'region' | 'museum';
  label: string;
  subtitle: string;
  region?: RegionName;
  museumId?: MuseumId;
  /** SVG 820x740 viewBox center coordinate */
  x: number;
  y: number;
}

export const GEO_DROP_ZONES: readonly GeoDropZone[] = [
  {
    id: 'region:Mesoamérica',
    kind: 'region',
    label: 'Mesoamérica',
    subtitle: 'México y Guatemala',
    region: 'Mesoamérica',
    x: 204,
    y: 162,
  },
  {
    id: 'region:Caribe',
    kind: 'region',
    label: 'Caribe',
    subtitle: 'Antillas Mayores',
    region: 'Caribe',
    x: 374,
    y: 138,
  },
  {
    id: 'region:Andes',
    kind: 'region',
    label: 'Andes',
    subtitle: 'Colombia, Ecuador y Perú',
    region: 'Andes',
    x: 332,
    y: 356,
  },
  {
    id: 'region:Amazonía',
    kind: 'region',
    label: 'Amazonía',
    subtitle: '0 obras',
    region: 'Amazonía',
    x: 512,
    y: 432,
  },
  {
    id: 'museum:cleveland',
    kind: 'museum',
    label: 'Cleveland Museum',
    subtitle: 'Cleveland, EE. UU.',
    museumId: 'cleveland',
    x: 688,
    y: 126,
  },
  {
    id: 'museum:rietberg',
    kind: 'museum',
    label: 'Museum Rietberg',
    subtitle: 'Zúrich, Suiza',
    museumId: 'rietberg',
    x: 694,
    y: 282,
  },
] as const;

/** Etiqueta y subtítulo de una zona en el idioma pedido (regiones por vocabulario controlado, museos tal cual). */
export function getGeoDropZoneText(
  zone: GeoDropZone,
  lang: AppLang = 'es'
): { label: string; subtitle: string } {
  return {
    label: zone.kind === 'region' ? translateRegionLabel(zone.label, lang) : zone.label,
    subtitle: (COPY_GAMES[lang].geography.zoneSubtitles as Record<string, string>)[zone.id] ?? zone.subtitle,
  };
}

export type GeoRoundStage = 'origin' | 'museum' | 'revealed';

export interface GeographyDragState {
  roundIdx: number;
  totalRounds: number;
  stage: GeoRoundStage;
  score: number;
  streak: number;
  bestStreak: number;
  perfectRounds: number;
  exploradorBadgeUnlocked: boolean;
  placedOrigin: RegionName | null;
  placedMuseum: MuseumId | null;
  /** Increments once when card pins to its origin so the two 64px museum targets pulse once (600ms --ease-osmo) */
  museumPulseSeq: number;
  /** Only populated for wrong-drop notes (e.g. Amazonía 0 obras) or the final first-person sentence */
  lastFeedback: string | null;
  lastError: boolean;
  shakeSeq: number;
  completed: boolean;
}

const EXPLORADOR_BADGE_KEY = 'amatohtli_explorer_badge_v8';
const EXPLORADOR_BADGE_EVENT = 'amatohtli:explorer-badge-change';

export function readExplorerBadge(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(EXPLORADOR_BADGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveExplorerBadge(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(EXPLORADOR_BADGE_KEY, 'true');
    window.dispatchEvent(new CustomEvent(EXPLORADOR_BADGE_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

export function createGeographyDragState(
  totalRounds: number = CHALLENGE_RULES.totalRounds,
  initialBadge = false
): GeographyDragState {
  return {
    roundIdx: 0,
    totalRounds,
    stage: 'origin',
    score: 0,
    streak: 0,
    bestStreak: 0,
    perfectRounds: 0,
    exploradorBadgeUnlocked: initialBadge,
    placedOrigin: null,
    placedMuseum: null,
    museumPulseSeq: 0,
    lastFeedback: null,
    lastError: false,
    shakeSeq: 0,
    completed: false,
  };
}

/**
 * Verified first-person reveal sentence built strictly from data/objects.json fields.
 */
export function buildGeographyRevealSentence(obj: ArtworkObject, lang: AppLang = 'es'): string {
  return COPY_GAMES[lang].geography.reveal(
    translatePlace(obj.place_of_origin, lang),
    obj.museum.name,
    obj.inventory_number
  );
}

export interface GeographyDropResult {
  correct: boolean;
  nextState: GeographyDragState;
  pointsAwarded: number;
}

/**
 * Fix 4 (v9): One-journey Geography drag evaluation:
 *  - Stage `'origin'`: card starts in tray -> drag to origin region -> +100, card PINS to origin
 *    on the map ("✓ Origen"), museum targets pulse once (600ms --ease-osmo), NO duplicate text box.
 *  - Stage `'museum'`: drag the SAME pinned card FROM the origin -> to its museum -> +100,
 *    arc completes, first-person sentence appears, streak increments (3-streak unlocks Explorador).
 */
export function evaluateGeographyDrop(
  state: GeographyDragState,
  target: ArtworkObject,
  zoneId: GeoDropZoneId,
  lang: AppLang = 'es'
): GeographyDropResult {
  const geo = COPY_GAMES[lang].geography;
  const zone = GEO_DROP_ZONES.find((z) => z.id === zoneId);
  if (!zone || state.stage === 'revealed' || state.completed) {
    return { correct: false, nextState: state, pointsAwarded: 0 };
  }

  if (state.stage === 'origin') {
    if (zone.kind === 'region' && zone.region === target.region) {
      return {
        correct: true,
        pointsAwarded: 100,
        nextState: {
          ...state,
          stage: 'museum',
          score: state.score + 100,
          placedOrigin: target.region,
          museumPulseSeq: state.museumPulseSeq + 1,
          lastFeedback: null,
          lastError: false,
        },
      };
    }

    const reason =
      zone.region === 'Amazonía'
        ? geo.noAmazonia
        : zone.kind === 'museum'
          ? geo.originFirst
          : geo.wrongRegion(getGeoDropZoneText(zone, lang).label);

    return {
      correct: false,
      pointsAwarded: 0,
      nextState: {
        ...state,
        streak: 0,
        lastFeedback: reason,
        lastError: true,
        shakeSeq: state.shakeSeq + 1,
      },
    };
  }

  // Stage === 'museum' (dragging the pinned card FROM its origin to its museum)
  if (zone.kind === 'museum' && zone.museumId === target.museum.id) {
    const nextStreak = state.streak + 1;
    const nextBest = Math.max(state.bestStreak, nextStreak);
    const unlocked = state.exploradorBadgeUnlocked || nextStreak >= 3;
    return {
      correct: true,
      pointsAwarded: 100,
      nextState: {
        ...state,
        stage: 'revealed',
        score: state.score + 100,
        streak: nextStreak,
        bestStreak: nextBest,
        perfectRounds: state.perfectRounds + 1,
        exploradorBadgeUnlocked: unlocked,
        placedMuseum: target.museum.id,
        lastFeedback: buildGeographyRevealSentence(target, lang),
        lastError: false,
      },
    };
  }

  const museumReason =
    zone.kind === 'region' ? geo.originPinned : geo.wrongMuseum(zone.label);

  return {
    correct: false,
    pointsAwarded: 0,
    nextState: {
      ...state,
      streak: 0,
      lastFeedback: museumReason,
      lastError: true,
      shakeSeq: state.shakeSeq + 1,
    },
  };
}

export function advanceGeographyRound(state: GeographyDragState): GeographyDragState {
  if (state.roundIdx + 1 >= state.totalRounds) {
    return {
      ...state,
      completed: true,
    };
  }
  return {
    ...state,
    roundIdx: state.roundIdx + 1,
    stage: 'origin',
    placedOrigin: null,
    placedMuseum: null,
    lastFeedback: null,
    lastError: false,
  };
}


