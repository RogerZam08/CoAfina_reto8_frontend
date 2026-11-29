// Trivias · Anghelo (f54e985).
import { catalogCulture, normalizeGeoCulture } from './geocultura-game';
import type { ArtworkObject } from './schema';

export type QuizMode = 'guess-culture' | 'where-from';

export const QUIZ_ROUND_TOTAL = 10;

export interface QuizQuestion {
  artwork: ArtworkObject;
  correctAnswer: string;
  options: string[];
  hint: string;
}

const INVALID_VALUE_RE =
  /desconocid|sin atribuci|sin especificar|sin sitio|por definir|no especificad|not specified|unknown|unattributed|pending attribution|\?/i;

function hashString(str: string, seed = 1): number {
  let h = 2166136261 ^ seed;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Extracts a clean canonical country / origin area from `place_of_origin`,
 * rejecting unknown or uncertain placeholders so quiz choices are always factual.
 */
export function extractOriginCountry(placeOfOrigin: string): string | null {
  const raw = (placeOfOrigin ?? '').trim();
  if (!raw || INVALID_VALUE_RE.test(raw)) return null;

  if (/\s(?:o|or)\s|probabl|possibly|posible/i.test(raw)) return null;
  // Read geographic segments only; later clauses can name styles or sites
  // such as El Perú in Guatemala.
  const countries: readonly [RegExp, string][] = [
    [/\bm[eé]xico\b/i, 'México'], [/\bper[uú](?!\w)/i, 'Perú'],
    [/\becuador\b/i, 'Ecuador'], [/\bguatemala\b/i, 'Guatemala'],
    [/\bcolombia\b/i, 'Colombia'], [/\bcosta rica\b/i, 'Costa Rica'],
    [/\bbolivia\b/i, 'Bolivia'], [/\bpanam[aá](?!\w)/i, 'Panamá'],
    [/\bhonduras\b/i, 'Honduras'], [/\bchile\b/i, 'Chile'],
    [/\bbr[ae][sz]il\b/i, 'Brasil'],
    [/caribe|caribbean|antillas|antilles/i, 'Caribe / Antillas'],
  ];
  for (const segment of raw.split(',')) {
    const matches = countries.filter(([pattern]) => pattern.test(segment));
    if (matches.length > 1) return null;
    if (matches.length) return matches[0][1];
  }
  return null;
}

/**
 * Generates deterministic, non-duplicate 4-option multiple-choice rounds across all 3 museums
 * strictly using `.sort()` without mutating input arrays.
 */
export function buildQuizQuestions(
  objects: readonly ArtworkObject[],
  mode: QuizMode,
  count = QUIZ_ROUND_TOTAL,
  seed = 1
): QuizQuestion[] {
  const getAnswer = (o: ArtworkObject): string | null =>
    mode === 'guess-culture' ? catalogCulture(o) : extractOriginCountry(o.place_of_origin);

  const key = mode === 'guess-culture' ? normalizeGeoCulture : (value: string) => value;
  const candidates = objects.filter((o) => {
    if (!(o.image_thumb_400 || o.image_full || o.image_fallback)) return false;
    return getAnswer(o) !== null;
  });

  if (candidates.length === 0) return [];

  // Balance museum representation first, then diversify by answer & deterministic hash
  const ranked = [...candidates].sort((a, b) => {
    const scoreMuseum = (m: string) => (m === 'birmingham' ? 0 : m === 'cleveland' ? 1 : 2);
    const ma = scoreMuseum(a.museum.id);
    const mb = scoreMuseum(b.museum.id);
    if (ma !== mb && seed === 1) return ma - mb;
    return hashString(a.id, seed) - hashString(b.id, seed);
  });

  const picked: ArtworkObject[] = [];
  const usedIds = new Set<string>();
  const usedAnswers = new Set<string>();

  // Pass 1: maximize unique answers across museums
  for (const obj of ranked) {
    if (picked.length >= count) break;
    const ans = getAnswer(obj);
    if (!ans || usedAnswers.has(key(ans))) continue;
    picked.push(obj);
    usedIds.add(obj.id);
    usedAnswers.add(key(ans));
  }

  // Pass 2: top up to `count` if fewer unique answers exist than `count`
  for (const obj of ranked) {
    if (picked.length >= count) break;
    if (usedIds.has(obj.id)) continue;
    picked.push(obj);
    usedIds.add(obj.id);
  }

  const pool = new Map<string, string>();
  for (const obj of candidates) {
    const answer = getAnswer(obj);
    if (answer) pool.set(key(answer), answer);
  }
  if (pool.size < 4) return [];
  const allDistractors = [...pool.values()];

  return picked.map((artwork) => {
    const correctAnswer = getAnswer(artwork) as string;
    const distractors = allDistractors
      .filter((opt) => key(opt) !== key(correctAnswer))
      .sort((a, b) => hashString(`${artwork.id}:${a}`, seed) - hashString(`${artwork.id}:${b}`, seed))
      .slice(0, 3);

    const options = [correctAnswer, ...distractors].sort(
      (a, b) => hashString(`${artwork.id}:opt:${a}`, seed) - hashString(`${artwork.id}:opt:${b}`, seed)
    );

    const hint =
      mode === 'guess-culture'
        ? `${artwork.material} · ${artwork.era} (${artwork.date_label})`
        : `${artwork.culture} · ${artwork.era} · ${artwork.museum.name}`;

    return {
      artwork,
      correctAnswer,
      options,
      hint,
    };
  });
}

export function evaluateQuizChoice(
  selected: string,
  correct: string,
  currentStreak: number,
  currentScore: number
): {
  isCorrect: boolean;
  pointsAwarded: number;
  nextStreak: number;
  nextScore: number;
} {
  const isCorrect = selected === correct;
  if (!isCorrect) {
    return {
      isCorrect: false,
      pointsAwarded: 0,
      nextStreak: 0,
      nextScore: currentScore,
    };
  }
  const nextStreak = currentStreak + 1;
  const multiplier = Math.min(3, 1 + Math.floor(nextStreak / 3));
  const pointsAwarded = 100 * multiplier;
  return {
    isCorrect: true,
    pointsAwarded,
    nextStreak,
    nextScore: currentScore + pointsAwarded,
  };
}
