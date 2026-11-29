// Trivias · Anghelo (f54e985).
import { catalogCulture, normalizeGeoCulture } from './geocultura-game';
import type { ArtworkObject } from './schema';

export type QuizMode = 'guess-culture' | 'where-from';

export const QUIZ_ROUND_TOTAL = 5;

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

  if (/\s(?:o|or)\s|probabl|possibly|posible|perhaps|tal vez/i.test(raw)) return null;
  // Read geographic segments only; later clauses can name styles or sites
  // such as El Perú in Guatemala.
  const countries: readonly [RegExp, string][] = [
    [/\bm[eé]xico\b/i, 'México'], [/\bper[uú](?!\w)/i, 'Perú'],
    [/\becuador\b/i, 'Ecuador'], [/\bguatemala\b/i, 'Guatemala'],
    [/\bcolombia\b/i, 'Colombia'], [/\bcosta rica\b/i, 'Costa Rica'],
    [/\bbolivia\b/i, 'Bolivia'], [/\bpanam[aá](?!\w)/i, 'Panamá'],
    [/\bhonduras\b/i, 'Honduras'], [/\bchile\b/i, 'Chile'],
    [/\bbr[ae][sz]il\b/i, 'Brasil'],
    [/\bel salvador\b/i, 'El Salvador'], [/\bnicaragua\b/i, 'Nicaragua'],
    [/\bargentina\b/i, 'Argentina'],
    [/caribe|caribbean|antillas|antilles/i, 'Caribe / Antillas'],
  ];
  const found = new Set<string>();
  for (const segment of raw.split(',')) {
    const geographic = segment.replace(/\bEl Perú(?!\w)/gi, '');
    for (const [pattern, country] of countries) {
      if (pattern.test(geographic)) found.add(country);
    }
  }
  return found.size === 1 ? [...found][0] : null;
}

/**
 * Deals complete rounds from documented answers without mutating the catalog.
 */
export function buildQuizQuestions(
  objects: readonly ArtworkObject[],
  mode: QuizMode,
  count = QUIZ_ROUND_TOTAL,
  seed = 1
): QuizQuestion[] {
  if (!Number.isInteger(count) || count < 1) return [];

  function getAnswer(art: ArtworkObject): string | null {
    if (mode === 'where-from') return extractOriginCountry(art.place_of_origin);
    if (/^michoac[aá]n$/i.test(art.culture.trim())) return null;
    if (INVALID_VALUE_RE.test(art.culture) || /probabl|posibl|possibly|perhaps|\s(?:o|or)\s/i.test(art.culture)) return null;
    if (/atribuci[oó]n (?:probable|incierta)|attribution (?:uncertain|probable)/i.test(art.title_es)) return null;
    return catalogCulture(art);
  }

  const key = (value: string) => mode === 'guess-culture'
    ? normalizeGeoCulture(value).replace(/^tarasca$/, 'purepecha')
    : value;
  const eligible = new Map<string, { artwork: ArtworkObject; correctAnswer: string }>();
  const pool = new Map<string, string>();
  for (const artwork of objects) {
    if (!artwork.source_url?.trim() || !artwork.inventory_number?.trim()) continue;
    if (eligible.has(artwork.id) || !(artwork.image_thumb_400 || artwork.image_full || artwork.image_fallback)) continue;
    const correctAnswer = getAnswer(artwork);
    if (!correctAnswer) continue;
    eligible.set(artwork.id, { artwork, correctAnswer });
    pool.set(key(correctAnswer), correctAnswer);
  }
  if (pool.size < 4 || eligible.size < count) return [];
  const ranked = [...eligible.values()].sort((a, b) => hashString(a.artwork.id, seed) - hashString(b.artwork.id, seed));
  const picked: typeof ranked = [];
  const usedIds = new Set<string>();
  const usedAnswers = new Set<string>();
  const usedMuseums = new Set<string>();

  // Give each museum a turn, then vary the answers before filling the last slots.
  for (const priority of ['museum', 'answer', 'any'] as const) {
    for (const entry of ranked) {
      if (picked.length === count) break;
      const { artwork, correctAnswer } = entry;
      if (usedIds.has(artwork.id)) continue;
      if (priority === 'museum' && usedMuseums.has(artwork.museum.id)) continue;
      if (priority !== 'any' && usedAnswers.has(key(correctAnswer))) continue;
      picked.push(entry);
      usedIds.add(artwork.id);
      usedAnswers.add(key(correctAnswer));
      usedMuseums.add(artwork.museum.id);
    }
  }

  const allDistractors = [...pool.values()];
  return picked.map(({ artwork, correctAnswer }) => {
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
