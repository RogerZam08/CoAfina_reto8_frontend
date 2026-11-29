import { MUSEUM_IDS, MUSEUMS, type MuseumId } from './museums';
import type { ArtworkObject } from './schema';

/**
 * T-081 · Madurez de publicación por museo, calculada solo con el catálogo cargado
 * (la idea de «Publishing maturity» del equipo, 6190b68, sin cifras fijas).
 * Una brecha es un campo vacío o marcado como no publicado; no se rellena nada.
 */
export type MaturityField = 'catalog' | 'dates' | 'dimensions' | 'wikidata' | 'photo';
export const MATURITY_FIELDS: readonly MaturityField[] = ['catalog', 'dates', 'dimensions', 'wikidata', 'photo'];

export interface MuseumMaturity {
  id: MuseumId;
  name: string;
  country: string;
  total: number;
  /** Obras que sí publican cada campo. */
  have: Record<MaturityField, number>;
  /** Porcentaje entero 0–100 por campo. */
  pct: Record<MaturityField, number>;
  /** Media simple de los cinco porcentajes. */
  average: number;
  /** Campo con menos cobertura; en empate, el primero de MATURITY_FIELDS. */
  weakest: MaturityField;
}

const MISSING = /^(?:no publicad|sin |desconocid)/i;

function present(value: string | null | undefined): boolean {
  const text = value?.trim();
  return Boolean(text) && !MISSING.test(text as string);
}

/** Una ficha de Wikimedia Commons no es la ficha del museo: no cuenta como enlace al catálogo. */
function museumRecord(url: string | null | undefined): boolean {
  return present(url) && !/^https?:\/\/commons\.wikimedia\.org\//i.test(url as string);
}

/** Misma regla para el total de la página y para el detalle por museo (que las cifras sumen igual). */
export function fieldPresent(o: ArtworkObject, field: MaturityField): boolean {
  switch (field) {
    case 'catalog': return museumRecord(o.source_url);
    case 'dates': return o.date_start !== null;
    case 'dimensions': return present(o.dimensions);
    case 'wikidata': return present(o.wikidata_qid);
    case 'photo': return present(o.image_full) || present(o.image_thumb_400);
  }
}

export function museumMaturity(objects: readonly ArtworkObject[]): MuseumMaturity[] {
  return MUSEUM_IDS.flatMap((id) => {
    const own = objects.filter((o) => o.museum.id === id);
    if (own.length === 0) return [];
    const have = Object.fromEntries(
      MATURITY_FIELDS.map((f) => [f, own.filter((o) => fieldPresent(o, f)).length])
    ) as Record<MaturityField, number>;
    const pct = Object.fromEntries(
      MATURITY_FIELDS.map((f) => [f, Math.round((have[f] / own.length) * 100)])
    ) as Record<MaturityField, number>;
    const weakest = MATURITY_FIELDS.reduce((a, b) => (pct[b] < pct[a] ? b : a));
    const average = Math.round(MATURITY_FIELDS.reduce((s, f) => s + pct[f], 0) / MATURITY_FIELDS.length);
    return [{ id, name: MUSEUMS[id].name, country: MUSEUMS[id].country, total: own.length, have, pct, average, weakest }];
  }).sort((a, b) => b.total - a.total);
}
