// GeoCultura · Roger Zambrano y Anghelo (7fb505a, 377ba39).
import type { ArtworkObject, RegionName } from './schema';

export const GEOCULTURA_ROUNDS_TOTAL = 5;

export interface GeoCulturaRound {
  artwork: ArtworkObject;
  options: string[];
  km: number | null;
}

export interface GeoCulturaAnswerRecord {
  artwork: ArtworkObject;
  chosen: string;
  correct: boolean;
  km: number | null;
}

export const MUSEUM_COORDS: Readonly<Record<string, readonly [number, number]>> = {
  rietberg: [47.3589, 8.5299],
  cleveland: [41.5089, -81.6116],
  birmingham: [33.5222, -86.8101],
  mchap: [-33.4389, -70.6524],
  lacma: [34.0639, -118.3592],
  met: [40.7794, -73.9632],
};

export const REGION_COORDS: Readonly<Partial<Record<RegionName, readonly [number, number]>>> = {
  Mesoamérica: [17.5, -93.5],
  Andes: [-10.0, -75.5],
  Caribe: [18.5, -70.0],
  Amazonía: [-3.4, -62.2],

};

export function normalizeGeoCulture(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/^cultura\s+/i, '')
    .toLowerCase()
    .replace(/nazca/g, 'nasca')
    .replace(/^azteca \(mexica\)$/, 'azteca')
    .replace(/^sican \(lambayeque\)$/, 'sican')
    .trim();
}

// Some catalog culture fields contain a period or geographic area alone.
export function catalogCulture(artwork: ArtworkObject): string | null {
  const value = artwork.culture.trim();
  return !value || /sin atribuci|desconocid|unattributed|unknown|region|periodo|vertiente|^costa rica$|^panam[aá]( precolombino)?$/i.test(value) ? null : value;
}

export function getOriginCoords(art: ArtworkObject): readonly [number, number] | null {
  if (
    art.coordinates &&
    typeof art.coordinates.lat === 'number' &&
    typeof art.coordinates.lon === 'number' &&
    Number.isFinite(art.coordinates.lat) &&
    Number.isFinite(art.coordinates.lon)
  ) {
    return [art.coordinates.lat, art.coordinates.lon];
  }
  return REGION_COORDS[art.region] ?? null;
}

export function computeMuseumDistanceKm(art: ArtworkObject): number | null {
  const origin = getOriginCoords(art);
  const museum = MUSEUM_COORDS[art.museum.id];
  if (!origin || !museum) return null;
  const [lat1, lon1] = origin;
  const [lat2, lon2] = museum;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function shuffleWithRng<T>(arr: readonly T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function createMulberry32(seed: number): () => number {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Builds 5 rounds prioritizing museum diversity (including MCHAP, Birmingham, Cleveland,
 * and Rietberg) with 4 distinct cultural choices and real Haversine displacement distance.
 */
export function buildGeoCulturaRounds(
  objects: readonly ArtworkObject[],
  totalRounds = GEOCULTURA_ROUNDS_TOTAL,
  seed = Date.now()
): GeoCulturaRound[] {
  const rng = createMulberry32(seed);
  const eligible = objects.filter(
    (o) =>
      catalogCulture(o) !== null && o.region !== "Región por definir" &&
      Boolean(o.image_thumb_400 || o.image_full)
  );

  const uniqueCultures = new Map<string, string>();
  for (const o of eligible) {
    const key = normalizeGeoCulture(o.culture);
    if (key && !uniqueCultures.has(key)) uniqueCultures.set(key, o.culture);
  }
  const allCultures = [...uniqueCultures.entries()];
  if (eligible.length === 0 || allCultures.length < 4) return [];

  const byMuseum = new Map<string, ArtworkObject[]>();
  for (const item of shuffleWithRng(eligible, rng)) {
    const list = byMuseum.get(item.museum.id) ?? [];
    list.push(item);
    byMuseum.set(item.museum.id, list);
  }

  const picked: ArtworkObject[] = [];
  const usedCultures = new Set<string>();
  const museumKeys = shuffleWithRng([...byMuseum.keys()], rng);

  for (const mId of museumKeys) {
    if (picked.length >= totalRounds) break;
    const candidate = (byMuseum.get(mId) ?? []).find(
      (o) => !usedCultures.has(normalizeGeoCulture(o.culture))
    );
    if (candidate) {
      picked.push(candidate);
      usedCultures.add(normalizeGeoCulture(candidate.culture));
    }
  }

  for (const o of shuffleWithRng(eligible, rng)) {
    if (picked.length >= totalRounds) break;
    const key = normalizeGeoCulture(o.culture);
    if (!usedCultures.has(key)) {
      picked.push(o);
      usedCultures.add(key);
    }
  }

  return shuffleWithRng(picked, rng).map((artwork) => {
    const correctKey = normalizeGeoCulture(artwork.culture);
    const distractors = shuffleWithRng(
      allCultures
        .filter(([k]) => k !== correctKey && !k.includes(correctKey) && !correctKey.includes(k))
        .map(([, label]) => label),
      rng
    ).slice(0, 3);

    return {
      artwork,
      options: shuffleWithRng([artwork.culture, ...distractors], rng),
      km: computeMuseumDistanceKm(artwork),
    };
  });
}
