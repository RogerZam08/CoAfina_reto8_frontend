import { healWikimediaUrl } from './images';

export type MuseumId = 'rietberg' | 'cleveland' | 'birmingham' | 'mchap';

export type IngestionChannel = 'catalog_api' | 'commons_only' | 'wikidata_commons';

export type RegionName = 'Mesoamérica' | 'Andes' | 'Caribe' | 'Amazonía';

export type ArtworkRegion = RegionName | 'Región por definir';

export function isMacroRegion(value: unknown): value is RegionName {
  return (
    value === 'Mesoamérica' ||
    value === 'Andes' ||
    value === 'Caribe' ||
    value === 'Amazonía'
  );
}

/**
 * Normalizes Spanish, ASCII, or English region labels returned by `/api/artworks?lang=en`
 * back to the canonical internal `ArtworkRegion` key so faceting, map pins, and filters remain exact.
 */
export function normalizeRegionName(value: unknown): ArtworkRegion {
  if (isMacroRegion(value)) return value;
  if (typeof value !== 'string') return 'Región por definir';
  const normalized = value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
  if (normalized === 'mesoamerica' || normalized.includes('mesoamerica')) return 'Mesoamérica';
  if (normalized === 'andes' || normalized === 'andean') return 'Andes';
  if (normalized === 'caribe' || normalized === 'caribbean') return 'Caribe';
  if (normalized === 'amazonia' || normalized === 'amazon') return 'Amazonía';
  return 'Región por definir';
}

export type EraBucketId =
  | 'formativo-temprano'
  | 'preclasico-tardio'
  | 'intermedio-temprano'
  | 'clasico'
  | 'posclasico-tardio'
  | 'fecha-desconocida';

export type SortOption = 'recent' | 'culture' | 'museum' | 'chronological' | 'completeness';

export type CollectionTab = 'all' | 'saved' | 'featured';

export interface ArtworkCoordinates {
  lat: number;
  lon: number;
}

export interface MuseumInfo {
  id: MuseumId;
  name: string;
  country: string;
  city?: string;
}

export interface ProvenanceEntry {
  period: string;
  event: string;
}

export interface ArtworkObject {
  id: string;
  museum: MuseumInfo;
  title_es: string;
  title?: string;
  title_original: string | null;
  title_original_lang: 'de' | 'en' | 'es';
  culture: string;
  place_of_origin: string;
  region: ArtworkRegion;
  date_start: number | null;
  date_end: number | null;
  date_label: string;
  date_display?: string;
  era: string;
  object_type: string;
  material: string;
  material_technique?: string;
  dimensions: string;
  inventory_number: string;
  source_url: string;
  wikidata_qid: string | null;
  commons_url: string;
  image_thumb_400: string;
  image_full: string;
  image_fallback?: string;
  dominant_tone: string;
  license: string;
  credits: string;
  credit_line?: string;
  description_es: string;
  provenance?: ProvenanceEntry[];
  featured: boolean;
  ingestion_channel?: IngestionChannel;
  theme_slug?: string;
  coordinates?: ArtworkCoordinates | null;
  completeness_score?: number;
  metadata_gaps?: string[];
  is_precolumbian?: boolean;
}

export interface CollectionFilters {
  query: string;
  culture: string | null;
  region: ArtworkRegion | null;
  era: EraBucketId | null;
  material: string | null;
  museum: MuseumId | null;
  channel: IngestionChannel | null;
  onlyWithPhoto: boolean;
  yearMin: number | null;
  yearMax: number | null;
  onlyUndated: boolean;
  tab: CollectionTab;
  sort: SortOption;
  page: number;
}

export const ALL_REGIONS: RegionName[] = [
  'Mesoamérica',
  'Andes',
  'Caribe',
  'Amazonía',
];

export const INGESTION_CHANNEL_LABELS: Record<IngestionChannel, string> = {
  catalog_api: 'Vía 1 · API del museo',
  commons_only: 'Vía 2 · Wikimedia Commons',
  wikidata_commons: 'Vía 3 · Wikidata + Commons',
};

export const MUSEUM_META: Record<
  MuseumId,
  { name: string; shortName: string; city: string; country: string; channel: IngestionChannel }
> = {
  rietberg: {
    name: 'Museum Rietberg, Zürich',
    shortName: 'Museum Rietberg',
    city: 'Zúrich, Suiza',
    country: 'Suiza',
    channel: 'wikidata_commons',
  },
  cleveland: {
    name: 'Cleveland Museum of Art',
    shortName: 'Cleveland Museum of Art',
    city: 'Cleveland, EE. UU.',
    country: 'Estados Unidos',
    channel: 'catalog_api',
  },
  birmingham: {
    name: 'Birmingham Museum of Art',
    shortName: 'Birmingham Museum of Art',
    city: 'Birmingham, EE. UU.',
    country: 'Estados Unidos',
    channel: 'commons_only',
  },
  mchap: {
    name: 'Museo Chileno de Arte Precolombino',
    shortName: 'MCHAP Santiago',
    city: 'Santiago, Chile',
    country: 'Chile',
    channel: 'commons_only',
  },
};

export const DEFAULT_FILTERS: CollectionFilters = {
  query: '',
  culture: null,
  region: null,
  era: null,
  material: null,
  museum: null,
  channel: null,
  onlyWithPhoto: false,
  yearMin: null,
  yearMax: null,
  onlyUndated: false,
  tab: 'all',
  sort: 'recent',
  page: 1,
};

export function inferIngestionChannel(museumId: string): IngestionChannel {
  if (museumId === 'cleveland') return 'catalog_api';
  if (museumId === 'birmingham' || museumId === 'mchap') return 'commons_only';
  return 'wikidata_commons';
}

export function hasRealDimensions(dimensions: string | null | undefined): boolean {
  if (!dimensions) return false;
  const trimmed = dimensions.trim();
  if (!trimmed) return false;
  return !/no publicad|sin dimensiones|desconocid/i.test(trimmed);
}

export function getMuseumCity(museum: MuseumInfo): string {
  if (museum.city) return museum.city;
  return MUSEUM_META[museum.id]?.city ?? museum.country;
}

export function computeCompleteness(item: Partial<ArtworkObject>): {
  score: number;
  gaps: string[];
} {
  const gaps: string[] = [];
  let hits = 0;
  const total = 10;

  if (item.culture && !/sin atribuci|desconocid/i.test(item.culture)) hits += 1;
  else gaps.push('Cultura sin atribución verificada');

  if (item.place_of_origin && !/sin especificar|sin sitio|desconocid/i.test(item.place_of_origin)) {
    hits += 1;
  } else {
    gaps.push('Sin lugar de origen detallado');
  }

  if (item.coordinates && typeof item.coordinates.lat === 'number' && typeof item.coordinates.lon === 'number') {
    hits += 1;
  } else {
    gaps.push('Sin coordenadas de sitio (solo región)');
  }

  if (item.date_start !== null && item.date_start !== undefined) hits += 1;
  else gaps.push('Sin datación numérica verificada');

  if (hasRealDimensions(item.dimensions)) hits += 1;
  else gaps.push('Dimensiones no publicadas');

  if (item.material && !/no especificado|desconocid/i.test(item.material)) hits += 1;
  else gaps.push('Material sin especificar');

  if (item.source_url) hits += 1;
  else gaps.push('Sin enlace permanente de catálogo');

  if (item.wikidata_qid) hits += 1;
  else gaps.push('Sin Wikidata QID vinculado');

  if (item.license && !/desconocid/i.test(item.license)) hits += 1;
  else gaps.push('Licencia sin confirmar');

  if (item.image_full || item.image_thumb_400) hits += 1;
  else gaps.push('Sin fotografía abierta');

  return {
    score: Math.round((hits / total) * 100),
    gaps,
  };
}

function resolveRegionSafe(rawRegion: unknown): ArtworkRegion {
  return normalizeRegionName(rawRegion);
}

function resolveMuseumSafe(rawMuseum: unknown): MuseumInfo {
  const m = (rawMuseum && typeof rawMuseum === 'object' ? rawMuseum : {}) as Record<string, unknown>;
  const rawId = typeof m.id === 'string' ? m.id.toLowerCase() : 'rietberg';
  const id: MuseumId =
    rawId === 'cleveland' || rawId === 'birmingham' || rawId === 'rietberg' || rawId === 'mchap'
      ? rawId
      : 'rietberg';
  const meta = MUSEUM_META[id];
  return {
    id,
    name: typeof m.name === 'string' && m.name.trim() ? m.name.trim() : meta.name,
    country: typeof m.country === 'string' && m.country.trim() ? m.country.trim() : meta.country,
    city: typeof m.city === 'string' && m.city.trim() ? m.city.trim() : meta.city,
  };
}

/**
 * Normalizes records coming from either `data/objects.json` OR the backend `/api/artworks`
 * contract (#11), ensuring backwards compatibility and non-pre-Columbian exclusion.
 */
export function normalizeArtworkObject(raw: unknown): ArtworkObject | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;

  if (r.is_precolumbian === false) return null;
  const invStr = typeof r.inventory_number === 'string' ? r.inventory_number : '';
  const cultureStr = typeof r.culture === 'string' ? r.culture : '';
  const placeStr = typeof r.place_of_origin === 'string' ? r.place_of_origin : '';
  if (
    invStr === '2025.336' ||
    /\bkuba\b/i.test(cultureStr) ||
    /congo/i.test(placeStr)
  ) {
    return null;
  }

  const museum = resolveMuseumSafe(r.museum);
  const titleEs =
    (typeof r.title_es === 'string' && r.title_es.trim()) ||
    (typeof r.title === 'string' && r.title.trim()) ||
    '';
  if (!r.id || typeof r.id !== 'string' || !titleEs) return null;

  const titleOriginal =
    typeof r.title_original === 'string'
      ? r.title_original
      : r.title_original === null
        ? null
        : titleEs;

  const dateStart = typeof r.date_start === 'number' && Number.isFinite(r.date_start) ? r.date_start : null;
  const rawDateEnd = typeof r.date_end === 'number' && Number.isFinite(r.date_end) ? r.date_end : null;
  const dateEnd = dateStart !== null && rawDateEnd === null ? dateStart : rawDateEnd;
  if (dateStart !== null && dateEnd !== null && dateStart > dateEnd) return null;

  const dateLabel =
    (typeof r.date_label === 'string' && r.date_label.trim()) ||
    (typeof r.date_display === 'string' && r.date_display.trim()) ||
    'Fecha desconocida';

  const material =
    (typeof r.material === 'string' && r.material.trim()) ||
    (typeof r.material_technique === 'string' && r.material_technique.trim()) ||
    'Material no especificado';

  const credits =
    (typeof r.credits === 'string' && r.credits.trim()) ||
    (typeof r.credit_line === 'string' && r.credit_line.trim()) ||
    museum.name;

  const rawDimensions = typeof r.dimensions === 'string' ? r.dimensions.trim() : '';
  const dimensions = hasRealDimensions(rawDimensions) ? rawDimensions : '';

  const commonsUrl =
    typeof r.commons_url === 'string' && r.commons_url.trim()
      ? r.commons_url.trim()
      : 'https://commons.wikimedia.org';
  const sourceUrl =
    typeof r.source_url === 'string' && r.source_url.trim()
      ? r.source_url.trim()
      : commonsUrl;

  const rawThumb =
    (typeof r.image_thumb_400 === 'string' && r.image_thumb_400.trim()) ||
    (typeof r.image_full === 'string' && r.image_full.trim()) ||
    (typeof r.image_fallback === 'string' && r.image_fallback.trim()) ||
    '';
  const rawFull =
    (typeof r.image_full === 'string' && r.image_full.trim()) || rawThumb;
  const imageThumb = healWikimediaUrl(rawThumb);
  const imageFull = healWikimediaUrl(rawFull);

  if (!imageThumb) return null;

  const channelRaw = r.ingestion_channel;
  const ingestion_channel: IngestionChannel =
    channelRaw === 'catalog_api' || channelRaw === 'commons_only' || channelRaw === 'wikidata_commons'
      ? channelRaw
      : inferIngestionChannel(museum.id);

  const coordsRaw = r.coordinates as Record<string, unknown> | null | undefined;
  const coordinates: ArtworkCoordinates | null =
    coordsRaw &&
    typeof coordsRaw.lat === 'number' &&
    typeof coordsRaw.lon === 'number' &&
    Number.isFinite(coordsRaw.lat) &&
    Number.isFinite(coordsRaw.lon)
      ? { lat: coordsRaw.lat, lon: coordsRaw.lon }
      : null;

  const normalized: ArtworkObject = {
    id: r.id,
    museum,
    title_es: titleEs,
    title: typeof r.title === 'string' ? r.title : titleEs,
    title_original: titleOriginal,
    title_original_lang:
      r.title_original_lang === 'de' || r.title_original_lang === 'en' || r.title_original_lang === 'es'
        ? r.title_original_lang
        : museum.id === 'rietberg'
          ? 'de'
          : 'en',
    culture: cultureStr || 'Cultura sin atribución',
    place_of_origin: placeStr || 'Origen sin especificar',
    region: resolveRegionSafe(r.region),
    date_start: dateStart,
    date_end: dateEnd,
    date_label: dateLabel,
    date_display: typeof r.date_display === 'string' ? r.date_display : dateLabel,
    era: typeof r.era === 'string' && r.era.trim() ? r.era.trim() : 'Fecha desconocida',
    object_type:
      typeof r.object_type === 'string' && r.object_type.trim()
        ? r.object_type.trim()
        : 'Objeto arqueológico',
    material,
    material_technique: typeof r.material_technique === 'string' ? r.material_technique : material,
    dimensions,
    inventory_number: invStr || r.id,
    source_url: sourceUrl,
    wikidata_qid: typeof r.wikidata_qid === 'string' && r.wikidata_qid.trim() ? r.wikidata_qid.trim() : null,
    commons_url: commonsUrl,
    image_thumb_400: imageThumb,
    image_full: imageFull,
    image_fallback:
      typeof r.image_fallback === 'string' && r.image_fallback.trim()
        ? healWikimediaUrl(r.image_fallback.trim())
        : undefined,
    dominant_tone:
      typeof r.dominant_tone === 'string' && r.dominant_tone.trim()
        ? r.dominant_tone.trim()
        : '#8f7d6a',
    license:
      typeof r.license === 'string' && r.license.trim()
        ? r.license.trim()
        : 'CC0',
    credits,
    credit_line: typeof r.credit_line === 'string' ? r.credit_line : credits,
    description_es:
      typeof r.description_es === 'string' && r.description_es.trim()
        ? r.description_es.trim()
        : `${titleEs} (${cultureStr || 'Tradición precolombina'}). Material: ${material}. Conservada en ${museum.name}.`,
    provenance: Array.isArray(r.provenance) ? (r.provenance as ProvenanceEntry[]) : undefined,
    featured: Boolean(r.featured),
    ingestion_channel,
    theme_slug: typeof r.theme_slug === 'string' && r.theme_slug.trim() ? r.theme_slug : 'arte-precolombino',
    coordinates,
    is_precolumbian: r.is_precolumbian !== false,
  };

  const computed = computeCompleteness(normalized);
  normalized.completeness_score =
    typeof r.completeness_score === 'number' && Number.isFinite(r.completeness_score)
      ? Math.max(0, Math.min(100, Math.round(r.completeness_score)))
      : computed.score;
  normalized.metadata_gaps =
    Array.isArray(r.metadata_gaps) && r.metadata_gaps.every((g) => typeof g === 'string')
      ? r.metadata_gaps
      : computed.gaps;

  return normalized;
}

/** Validates that a curated or live DB object satisfies the Amatohtli harmonised contract. */
export function isValidArtworkObject(item: ArtworkObject): boolean {
  if (!item.id || !(item.title_es || item.title) || !item.museum?.id || !item.museum?.name) {
    return false;
  }
  if (item.is_precolumbian === false) {
    return false;
  }
  if (!(item.source_url || item.commons_url) || !(item.image_thumb_400 || item.image_full || item.image_fallback)) {
    return false;
  }
  if (item.date_start !== null && item.date_end !== null && item.date_start > item.date_end) {
    return false;
  }
  return true;
}
