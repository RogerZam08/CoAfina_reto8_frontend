import type { ArtworkObject, ArtworkRegion } from './schema';

export const GEOCULTURA_ROUNDS_TOTAL = 5;

export interface GeoCulturaRound {
  artwork: ArtworkObject;
  options: string[];
  km: number;
}

export interface GeoCulturaAnswerRecord {
  artwork: ArtworkObject;
  chosen: string;
  correct: boolean;
  km: number;
}

export const MUSEUM_COORDS: Readonly<Record<string, readonly [number, number]>> = {
  rietberg: [47.3589, 8.5299],
  cleveland: [41.5089, -81.6116],
  birmingham: [33.5222, -86.8101],
  mchap: [-33.4389, -70.6524],
  lacma: [34.0639, -118.3592],
  met: [40.7794, -73.9632],
};

export const REGION_COORDS: Readonly<Record<ArtworkRegion, readonly [number, number]>> = {
  Mesoamérica: [17.5, -93.5],
  Andes: [-10.0, -75.5],
  Caribe: [18.5, -70.0],
  Amazonía: [-3.4, -62.2],
  'Región por definir': [-5.0, -75.0],
};

const ORIGIN_RULES: readonly [RegExp, readonly [number, number]][] = [
  [/chile|santiago|araucan|mapuche|diaguita|chinchorro|atacama|llolleo|bato|pitren|chemam[uü]ll/i, [-33.5, -70.7]],
  [/ecuador|valdivia|chorrera|jama|bah[ií]a|mante[ñn]|tolita|carchi|guangala/i, [-1.5, -78.5]],
  [/per[uú]|inca|moche|nazca|nasca|chim[uú]|chav[ií]n|paracas|chancay|huari|wari|sic[aá]n|vic[uú]s/i, [-10.2, -75.8]],
  [/colombia|tairona|quimbaya|muisca|sin[uú]|calima|nari[ñn]o|piartal/i, [4.8, -74.3]],
  [/guatemala|tikal|pet[eé]n|usumacinta/i, [16.2, -90.2]],
  [/costa rica|guanacaste|nicoya/i, [9.9, -84.1]],
  [/bolivia|tiwanaku/i, [-16.5, -68.2]],
  [/brasil|brazil|amazon/i, [-3.4, -62.2]],
  [/caribe|ta[ií]no|antillas|rep[uú]blica dominicana|puerto rico|cuba|hait[ií]|jamaica/i, [18.5, -70.0]],
  [/m[eé]xico|maya|aztec|mexica|olmeca|teotihuac|mixtec|zapotec|michoac|chup[ií]cuaro|mezcala|colima|jalisco|nayarit|veracruz|tlatilco|tarasc|pur[eé]pecha/i, [19.4, -99.1]],
];

export function normalizeGeoCulture(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/^cultura\s+/i, '')
    .toLowerCase()
    .trim();
}

export function getOriginCoords(art: ArtworkObject): readonly [number, number] {
  if (
    art.coordinates &&
    typeof art.coordinates.lat === 'number' &&
    typeof art.coordinates.lon === 'number' &&
    Number.isFinite(art.coordinates.lat) &&
    Number.isFinite(art.coordinates.lon)
  ) {
    return [art.coordinates.lat, art.coordinates.lon];
  }
  const text = `${art.place_of_origin} ${art.culture}`;
  for (const [re, coords] of ORIGIN_RULES) {
    if (re.test(text)) return coords;
  }
  return REGION_COORDS[art.region] ?? REGION_COORDS['Región por definir'];
}

export function computeMuseumDistanceKm(art: ArtworkObject): number {
  const [lat1, lon1] = getOriginCoords(art);
  const [lat2, lon2] = MUSEUM_COORDS[art.museum.id] ?? MUSEUM_COORDS.rietberg;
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
      o.culture &&
      !/sin atribuci[oó]n|desconocid|unattributed|unknown/i.test(o.culture) &&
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
