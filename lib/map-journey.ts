import type { ArtworkObject, RegionName } from './schema';
import { museumProfile } from './museums';

export interface ResolveJourneyTargetInput {
  explicit?: ArtworkObject | null;
  selectedPinId?: string | null;
  selectedRegion?: RegionName | null;
  objects: readonly ArtworkObject[];
}

/**
 * Deterministic journey target resolution for MapPage "Ver el viaje" (v6 Fix 1).
 *
 * Strictly resolves in this exact precedence order — never returning a stale
 * previously played artwork:
 *   1. Explicit artwork argument (when user launches a specific object's journey)
 *   2. Currently selected pin (`selectedPinId`)
 *   3. First verified object inside `selectedRegion`. Si la región elegida no
 *      tiene ninguna obra cargada se devuelve `null` (no hay viaje que contar);
 *      nunca se cae al ancla de otra región (Q01: Amazonía reproducía Andes).
 *   4. Sin región ni pin: ancla destacada (`rietberg-2025-614`, Valdivia) o `objects[0]`
 */
export function resolveActiveJourneyTarget({
  explicit,
  selectedPinId,
  selectedRegion,
  objects,
}: ResolveJourneyTargetInput): ArtworkObject | null {
  if (explicit) return explicit;

  if (selectedPinId) {
    const pinMatch = objects.find((o) => o.id === selectedPinId);
    if (pinMatch) return pinMatch;
  }

  if (selectedRegion) {
    return objects.find((o) => o.region === selectedRegion) ?? null;
  }

  return objects.find((o) => o.id === 'rietberg-2025-614') ?? objects[0] ?? null;
}

// =============================================================================
// v7 Fix 5: 6-Second 3-Chapter Map Journey + First-Person Voice + Single Dock
// =============================================================================

export const MAP_JOURNEY_DURATION_MS = 6000;
export const MAP_JOURNEY_CHAPTER_MS = 2000;
export const MAP_JOURNEY_BOUNDARY_PAUSE_MS = 400;

export type MapJourneyChapterIndex = 0 | 1 | 2;

export const MAP_JOURNEY_CHAPTER_LABELS = [
  'Origen',
  'Viaje',
  'Museo hoy',
] as const;

export interface MapJourneyEvaluation {
  chapterIdx: MapJourneyChapterIndex;
  chapterLabel: (typeof MAP_JOURNEY_CHAPTER_LABELS)[MapJourneyChapterIndex];
  /** 0..1 reading/animation progress inside the current 2s chapter */
  chapterProgress: number;
  /** 0..1 overall progress across the 6s journey */
  totalProgress: number;
  /** 0..100 integer percentage for the Bitácora header */
  headerPct: number;
  /** 0..1 normalized position of the travelling dot along the origin->museum Bezier arc */
  arcT: number;
  /** True during the 400ms resting beat at the end of Chapter 0 and Chapter 1 */
  inBoundaryPause: boolean;
  /** True once elapsedMs >= 6000 */
  completed: boolean;
}

export function evaluateMapJourneyChapter(elapsedMs: number): MapJourneyEvaluation {
  const clampedMs = Math.min(MAP_JOURNEY_DURATION_MS, Math.max(0, Number.isFinite(elapsedMs) ? elapsedMs : 0));
  const completed = clampedMs >= MAP_JOURNEY_DURATION_MS;
  const totalProgress = clampedMs / MAP_JOURNEY_DURATION_MS;
  const headerPct = Math.round(totalProgress * 100);

  const rawChapter = Math.min(2, Math.floor(clampedMs / MAP_JOURNEY_CHAPTER_MS)) as MapJourneyChapterIndex;
  const localMs = completed
    ? MAP_JOURNEY_CHAPTER_MS
    : clampedMs - rawChapter * MAP_JOURNEY_CHAPTER_MS;

  const activeWindowMs = MAP_JOURNEY_CHAPTER_MS - MAP_JOURNEY_BOUNDARY_PAUSE_MS; // 1600ms
  const inBoundaryPause = !completed && rawChapter < 2 && localMs >= activeWindowMs;
  const chapterProgress = Math.min(1, localMs / activeWindowMs);

  let arcT = 0;
  if (rawChapter === 0) {
    // Chapter 0 (0..2s): highlight origin, begin stepping onto arc (0 -> 0.12)
    arcT = chapterProgress * 0.12;
  } else if (rawChapter === 1) {
    // Chapter 1 (2..4s): cross the ocean/continent along the arc (0.12 -> 0.92)
    arcT = 0.12 + chapterProgress * 0.8;
  } else {
    // Chapter 2 (4..6s): arrive and settle at the museum vitrine (0.92 -> 1.0)
    arcT = 0.92 + chapterProgress * 0.08;
  }

  return {
    chapterIdx: rawChapter,
    chapterLabel: MAP_JOURNEY_CHAPTER_LABELS[rawChapter],
    chapterProgress,
    totalProgress,
    headerPct,
    arcT: Math.min(1, Math.max(0, arcT)),
    inBoundaryPause,
    completed,
  };
}

export interface MapJourneyChapterCopy {
  label: (typeof MAP_JOURNEY_CHAPTER_LABELS)[MapJourneyChapterIndex];
  headline: string;
  /** First-person factual caption strictly built from data/objects.json (Idea #2) */
  caption: string;
}

/**
 * Idea #2 (v7): First-person factual 3-chapter captions for MapPage Bitácora.
 * Strictly built from verified JSON fields — zero invented facts.
 */
export function buildFirstPersonMapChapters(
  obj: ArtworkObject
): readonly [MapJourneyChapterCopy, MapJourneyChapterCopy, MapJourneyChapterCopy] {
  const museumCity =
    museumProfile(obj.museum.id)?.placeParen ?? obj.museum.country;

  return [
    {
      label: 'Origen',
      headline: `${obj.culture} · ${obj.date_label}`,
      caption: `Nací en ${obj.place_of_origin} (${obj.culture}), hacia ${obj.date_label}.`,
    },
    {
      label: 'Viaje',
      headline: `${obj.region} → ${museumCity}`,
      caption: `Salí de ${obj.region} rumbo a ${obj.museum.country}; mi cuerpo es ${obj.material.toLowerCase()} (${obj.dimensions}).`,
    },
    {
      label: 'Museo hoy',
      headline: `${obj.museum.name} · inv. ${obj.inventory_number}`,
      caption: `Hoy resido en ${obj.museum.name} (inv. ${obj.inventory_number}) bajo licencia abierta ${obj.license}.`,
    },
  ];
}

export type MapDockSlot = 'journey' | 'crowd' | 'pin' | 'none';

/**
 * Fix 5 (v7): SINGLE BOTTOM-LEFT DOCK RULE.
 * Priority: active journey Bitácora > crowd figure card > pin quick-view popover.
 * Only one dock card may occupy the bottom-left slot at any instant.
 */
export function resolveMapDockSlot(input: {
  journeyOpen: boolean;
  activeCrowdId: string | null;
  selectedPinId: string | null;
}): MapDockSlot {
  if (input.journeyOpen) return 'journey';
  if (input.activeCrowdId) return 'crowd';
  if (input.selectedPinId) return 'pin';
  return 'none';
}

// =============================================================================
// v7 Fix 1: Door Entrance Timing Budget Constants (verified by unit tests)
// =============================================================================

export const DOOR_TIMING_BUDGET = {
  clickReplayMs: 400,
  dwellGateMs: 0,
  coverStaggerMs: 80,
  coverTransitionMs: 280,
  maxDragEndToClickableMs: 1200,
  maxFirstPaintToOpenableMs: 1000,
} as const;
