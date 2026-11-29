import type { MuseumId } from './museums';
export type { MuseumId };

/** Vía de ingesta (T-033, del trabajo de Anghelo): la usa lib/i18n para rotular canales. */
export type IngestionChannel = 'catalog_api' | 'commons_only' | 'wikidata_commons';

export type RegionName = 'Mesoamérica' | 'Andes' | 'Caribe' | 'Amazonía' | 'Región por definir';

export type EraBucketId =
  | 'formativo-temprano'
  | 'preclasico-tardio'
  | 'intermedio-temprano'
  | 'clasico'
  | 'posclasico-tardio'
  | 'fecha-desconocida';

export type SortOption = 'recent' | 'culture' | 'museum' | 'chronological';

export type CollectionTab = 'all' | 'saved' | 'featured';

export interface MuseumInfo {
  id: MuseumId;
  name: string;
  country: string;
}

export interface ProvenanceEntry {
  period: string;
  event: string;
}

export interface ArtworkObject {
  id: string;
  museum: MuseumInfo;
  title_es: string;
  title_original: string;
  title_original_lang: 'de' | 'en' | 'es';
  culture: string;
  place_of_origin: string;
  region: RegionName;
  date_start: number | null;
  date_end: number | null;
  date_label: string;
  era: string;
  object_type: string;
  material: string;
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
  description_es: string;
  description_en?: string;
  provenance?: ProvenanceEntry[];
  featured: boolean;
  /** Punto de referencia regional que da la API (no es lugar de hallazgo). */
  coordinates?: { lat: number; lon: number } | null;
}

export interface CollectionFilters {
  query: string;
  culture: string | null;
  region: RegionName | null;
  era: EraBucketId | null;
  material: string | null;
  museum: MuseumId | null;
  onlyWithPhoto: boolean;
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

export const DEFAULT_FILTERS: CollectionFilters = {
  query: '',
  culture: null,
  region: null,
  era: null,
  material: null,
  museum: null,
  onlyWithPhoto: false,
  tab: 'all',
  sort: 'recent',
  page: 1,
};

/** Validates that a curated object satisfies the Amatohtli harmonised contract. */
export function isValidArtworkObject(item: ArtworkObject): boolean {
  if (!item.id || !item.title_es || !item.museum?.id || !item.museum?.name) {
    return false;
  }
  if (!item.source_url || !item.image_thumb_400 || !item.license) {
    return false;
  }
  if (item.date_start !== null && item.date_end !== null && item.date_start > item.date_end) {
    return false;
  }
  if ((item.date_start === null) !== (item.date_end === null)) {
    return false;
  }
  return true;
}
