import type { ArtworkObject, EraBucketId } from './schema';

export interface EraDefinition {
  id: EraBucketId;
  label: string;
  rangeLabel: string;
  summary: string;
  startYear: number | null;
  endYear: number | null;
}

/**
 * Historically honest pre-Columbian chronological bands.
 * Never collapses ranges into single invented years, never assigns Valdivia to
 * "Siglo 21", and keeps undated objects in an explicit final group.
 */
export const ERAS: readonly EraDefinition[] = [
  {
    id: 'formativo-temprano',
    label: 'Formativo temprano',
    rangeLabel: '2500 – 1200 a. C.',
    summary: 'Primeras tradiciones cerámicas y figurillas de la costa ecuatoriana y los Andes tempranos.',
    startYear: -2500,
    endYear: -1200,
  },
  {
    id: 'preclasico-tardio',
    label: 'Preclásico y Formativo tardío',
    rangeLabel: '1200 a. C. – 200 d. C.',
    summary: 'Consolidación de estilos regionales en el occidente mesoamericano y la costa pacífica andina.',
    startYear: -1200,
    endYear: 200,
  },
  {
    id: 'intermedio-temprano',
    label: 'Intermedio temprano',
    rangeLabel: '200 a. C. – 600 d. C.',
    summary: 'Auge de la orfebrería Nasca y de las tradiciones textiles de los Andes centrales.',
    startYear: -200,
    endYear: 600,
  },
  {
    id: 'clasico',
    label: 'Clásico y desarrollos regionales',
    rangeLabel: '250 – 900 d. C.',
    summary: 'Esplendor cortesano maya en piedra y cerámica polícroma, junto a la orfebrería Sinú.',
    startYear: 250,
    endYear: 900,
  },
  {
    id: 'posclasico-tardio',
    label: 'Posclásico, Intermedio y Horizonte tardío',
    rangeLabel: '900 – 1533 d. C.',
    summary: 'Tradiciones Chancay, Chimú, Purépecha, Nariño, Taíno e Inca antes del contacto europeo.',
    startYear: 900,
    endYear: 1533,
  },
  {
    id: 'fecha-desconocida',
    label: 'Fecha desconocida',
    rangeLabel: 'Sin datación verificada',
    summary: 'Obras cuyo registro museístico no aporta un rango cronológico fiable. Nunca se asignan a un siglo artificial.',
    startYear: null,
    endYear: null,
  },
];

export function formatYear(year: number): string {
  if (year < 0) {
    return `${Math.abs(year)} a. C.`;
  }
  return `${year} d. C.`;
}

/**
 * Formats an integer year range honestly without collapsing BC/AD ranges to a single endpoint.
 */
export function formatDateRange(start: number | null, end: number | null): string {
  if (start === null || end === null) {
    return 'Fecha desconocida';
  }
  if (start === end) {
    return formatYear(start);
  }
  if (start < 0 && end < 0) {
    return `${Math.abs(start)} – ${Math.abs(end)} a. C.`;
  }
  if (start > 0 && end > 0) {
    return `${start} – ${end} d. C.`;
  }
  return `${formatYear(start)} – ${formatYear(end)}`;
}

/**
 * Maps an object's honest date range into one of the curated historical eras.
 */
export function classifyEra(obj: Pick<ArtworkObject, 'date_start' | 'date_end' | 'era'>): EraBucketId {
  if (obj.date_start === null || obj.date_end === null) {
    return 'fecha-desconocida';
  }

  // Respect explicit early formative / Valdivia ranges (< -1200)
  if (obj.date_end <= -1200 || obj.date_start <= -1500) {
    return 'formativo-temprano';
  }

  const eraLower = obj.era.toLowerCase();
  if (eraLower.includes('intermedio temprano')) {
    return 'intermedio-temprano';
  }
  if (eraLower.includes('preclásico')) {
    return 'preclasico-tardio';
  }
  if (eraLower.includes('clásico') && !eraLower.includes('posclásico')) {
    return 'clasico';
  }
  if (eraLower.includes('posclásico') || eraLower.includes('horizonte tardío')) {
    return 'posclasico-tardio';
  }

  // Fallback based on range start/end without collapsing into a fake century
  if (obj.date_start < -200) {
    return 'preclasico-tardio';
  }
  if (obj.date_start < 250) {
    return 'intermedio-temprano';
  }
  if (obj.date_start < 800) {
    return 'clasico';
  }
  return 'posclasico-tardio';
}

export interface TimelineEraGroup {
  era: EraDefinition;
  objects: ArtworkObject[];
}

export function groupObjectsByEra(objects: readonly ArtworkObject[]): TimelineEraGroup[] {
  const map = new Map<EraBucketId, ArtworkObject[]>();
  for (const era of ERAS) {
    map.set(era.id, []);
  }
  for (const obj of objects) {
    const bucket = classifyEra(obj);
    map.get(bucket)?.push(obj);
  }
  return ERAS.map((era) => ({
    era,
    objects: (map.get(era.id) ?? []).sort((a, b) => {
      if (a.date_start === null && b.date_start === null) return a.title_es.localeCompare(b.title_es, 'es');
      if (a.date_start === null) return 1;
      if (b.date_start === null) return -1;
      return a.date_start - b.date_start;
    }),
  }));
}
