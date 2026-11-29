import { ALL_REGIONS, isValidArtworkObject, type ArtworkObject } from './schema';
import { wikimediaUrlAtWidth } from './images';
import { isMuseumId } from './museums';

const textFields = ['id', 'title_es', 'title_original', 'culture', 'place_of_origin',
  'date_label', 'era', 'object_type', 'material', 'dimensions', 'inventory_number',
  'dominant_tone', 'license', 'credits', 'description_es'] as const;

function coordinates(value: unknown): ArtworkObject['coordinates'] {
  if (!value || typeof value !== 'object') return null;
  const { lat, lon } = value as Record<string, unknown>;
  return typeof lat === 'number' && typeof lon === 'number' && Number.isFinite(lat) && Number.isFinite(lon) &&
    Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null;
}

function httpsUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try { return new URL(value).protocol === 'https:'; } catch { return false; }
}

export function mapApiArtwork(raw: unknown): ArtworkObject | null {
  if (!raw || typeof raw !== 'object') return null;
  const a = raw as Record<string, unknown>;
  const museum = a.museum as Partial<ArtworkObject['museum']> | null;
  if (!museum || !isMuseumId(museum.id) ||
      typeof museum.name !== 'string' || typeof museum.country !== 'string' ||
      !textFields.every(key => typeof a[key] === 'string') ||
      !['de', 'en', 'es'].includes(String(a.title_original_lang)) ||
      ![...ALL_REGIONS, 'Región por definir'].includes(String(a.region)) ||
      ![a.date_start, a.date_end].every(year => year === null || Number.isSafeInteger(year)) ||
      !httpsUrl(a.source_url) || !httpsUrl(a.image_full) || !httpsUrl(a.image_thumb_400) ||
      typeof a.featured !== 'boolean' || a.is_precolumbian === false ||
      a.inventory_number === '2025.336') return null;

  const item = {
    ...Object.fromEntries(textFields.map(key => [key, a[key]])),
    museum: { id: museum.id, name: museum.name, country: museum.country },
    title_original_lang: a.title_original_lang, region: a.region,
    date_start: a.date_start, date_end: a.date_end, featured: a.featured,
    source_url: a.source_url, commons_url: httpsUrl(a.commons_url) ? a.commons_url : '',
    image_full: a.image_full, image_thumb_400: wikimediaUrlAtWidth(a.image_thumb_400, 500),
    image_fallback: httpsUrl(a.image_fallback) ? a.image_fallback : undefined,
    wikidata_qid: typeof a.wikidata_qid === 'string' && /^Q\d+$/.test(a.wikidata_qid) ? a.wikidata_qid : null,
    description_en: typeof a.description_en === 'string' ? a.description_en : undefined,
    coordinates: coordinates(a.coordinates),
  } as ArtworkObject;
  return isValidArtworkObject(item) ? item : null;
}

/** La API recorta `limit` a 200: se pide lo máximo y el tamaño real de página se lee de la respuesta. */
const REQUESTED_PAGE_SIZE = 200;

type CatalogPage = { page: number; total: number; items: unknown[] };

async function fetchCatalogPage(page: number, signal: AbortSignal): Promise<CatalogPage> {
  const res = await fetch(`/api/artworks?page=${page}&limit=${REQUESTED_PAGE_SIZE}`, { signal });
  if (!res.ok) throw new Error('Catálogo no disponible');
  const data = await res.json();
  if (data.page !== page || !Number.isSafeInteger(data.total) || data.total < 1 || !Array.isArray(data.items)) {
    throw new Error('Página incompleta');
  }
  return data;
}

/**
 * T-052: antes eran N peticiones de 100 en serie (cada una esperaba a la anterior).
 * Ahora: página 1 (da `total` y el tamaño real de página) y las demás a la vez.
 * Mismo contrato y mismas validaciones por página; el orden de las piezas no cambia.
 */
export async function syncCatalog(curated: ArtworkObject[], signal: AbortSignal): Promise<ArtworkObject[]> {
  const records = new Map(curated.map(item => [item.id, item]));
  const ids = new Set<string>();
  const first = await fetchCatalogPage(1, signal);
  // El servidor puede aplicar otro tope que el pedido: vale mientras todas las páginas midan lo mismo.
  const pageSize = first.items.length;
  if (pageSize < 1 || pageSize > REQUESTED_PAGE_SIZE) throw new Error('Página incompleta');
  const pageCount = Math.ceil(first.total / pageSize);
  const rest = await Promise.all(
    Array.from({ length: pageCount - 1 }, (_, i) => fetchCatalogPage(i + 2, signal)));
  [first, ...rest].forEach((data, i) => {
    if (data.total !== first.total ||
        data.items.length !== Math.min(pageSize, data.total - pageSize * i)) throw new Error('Página incompleta');
    for (const raw of data.items) {
      const item = mapApiArtwork(raw);
      if (!item || ids.has(item.id)) throw new Error('Registro de catálogo inválido');
      ids.add(item.id);
      const curatedItem = records.get(item.id);
      if (!curatedItem) records.set(item.id, item);
      else if (!curatedItem.coordinates && item.coordinates) records.set(item.id, { ...curatedItem, coordinates: item.coordinates });
    }
  });
  return [...records.values()].filter(item => ids.has(item.id));
}
