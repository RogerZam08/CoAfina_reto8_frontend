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

const FALLBACK_CULTURES = [
  'Maya',
  'Valdivia',
  'Chancay',
  'Nasca',
  'Moche',
  'Inca',
  'Mixteca',
  'Chupícuaro',
  'Taíno',
  'Chimú',
] as const;

const FALLBACK_ORIGINS = [
  'México',
  'Perú',
  'Ecuador',
  'Guatemala',
  'Colombia',
  'Costa Rica',
  'República Dominicana',
  'Bolivia',
] as const;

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

  const lower = raw.toLowerCase();
  const knownCountries: readonly [RegExp, string][] = [
    [/m[eé]xico|michoac[aá]n|yucat[aá]n|guerrero|oaxaca|veracruz|campeche|chiapas|jalisco|colima|nayarit/, 'México'],
    [/per[uú]|nasca|chancay|chim[uú]|cusco|cuzco|moche|lambayeque|paracas/, 'Perú'],
    [/ecuador|valdivia|santa elena|carchi|tumaco|tolita|manab[ií]/, 'Ecuador'],
    [/guatemala|pet[eé]n|usumacinta/, 'Guatemala'],
    [/colombia|sin[uú]|tairona|quimbaya|muisca|nari[nñ]o|calima/, 'Colombia'],
    [/costa rica|nicoya|diqu[ií]s/, 'Costa Rica'],
    [/rep[uú]blica dominicana|dominican republic|antillas|ta[ií]no|hait[ií]|puerto rico|caribe|caribbean/, 'Caribe / Antillas'],
    [/bolivia|tiwanaku|tiahuanaco|altiplano/, 'Bolivia'],
    [/panam[aá]|cocl[eé]|veraguas/, 'Panamá'],
    [/honduras|ul[uú]a|cop[aá]n/, 'Honduras'],
    [/el salvador/, 'El Salvador'],
    [/nicaragua/, 'Nicaragua'],
    [/chile|atacama/, 'Chile'],
    [/argentina|noroeste argentino/, 'Argentina'],
  ];

  for (const [pattern, label] of knownCountries) {
    if (pattern.test(lower)) return label;
  }

  const lastSegment = raw.split(',').at(-1)?.trim() ?? '';
  if (lastSegment && !INVALID_VALUE_RE.test(lastSegment) && lastSegment.length <= 36) {
    return lastSegment;
  }
  return null;
}

function getCleanCulture(obj: ArtworkObject): string | null {
  const c = (obj.culture ?? '').trim();
  if (!c || INVALID_VALUE_RE.test(c)) return null;
  return c;
}

/**
 * Generates deterministic, non-duplicate 4-option multiple-choice rounds across all 3 museums
 * strictly using `.toSorted()` without mutating input arrays.
 */
export function buildQuizQuestions(
  objects: readonly ArtworkObject[],
  mode: QuizMode,
  count = QUIZ_ROUND_TOTAL,
  seed = 1
): QuizQuestion[] {
  const getAnswer = (o: ArtworkObject): string | null =>
    mode === 'guess-culture' ? getCleanCulture(o) : extractOriginCountry(o.place_of_origin);

  const candidates = objects.filter((o) => {
    if (!(o.image_thumb_400 || o.image_full || o.image_fallback)) return false;
    return getAnswer(o) !== null;
  });

  if (candidates.length === 0) return [];

  // Balance museum representation first, then diversify by answer & deterministic hash
  const ranked = candidates.toSorted((a, b) => {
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
    if (!ans || usedAnswers.has(ans)) continue;
    picked.push(obj);
    usedIds.add(obj.id);
    usedAnswers.add(ans);
  }

  // Pass 2: top up to `count` if fewer unique answers exist than `count`
  for (const obj of ranked) {
    if (picked.length >= count) break;
    if (usedIds.has(obj.id)) continue;
    picked.push(obj);
    usedIds.add(obj.id);
  }

  const allPoolSet = new Set<string>();
  for (const obj of candidates) {
    const ans = getAnswer(obj);
    if (ans) allPoolSet.add(ans);
  }
  const fallbackPool = mode === 'guess-culture' ? FALLBACK_CULTURES : FALLBACK_ORIGINS;
  for (const fb of fallbackPool) {
    allPoolSet.add(fb);
  }
  const allDistractors = Array.from(allPoolSet);

  return picked.map((artwork) => {
    const correctAnswer = getAnswer(artwork) as string;
    const distractors = allDistractors
      .filter((opt) => opt.toLowerCase() !== correctAnswer.toLowerCase())
      .toSorted((a, b) => hashString(`${artwork.id}:${a}`, seed) - hashString(`${artwork.id}:${b}`, seed))
      .slice(0, 3);

    const options = [correctAnswer, ...distractors].toSorted(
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
