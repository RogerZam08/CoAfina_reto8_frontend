import type { ArtworkObject, RegionName } from './schema';

/** Atlas de procedencias (T-046): agrupación por región de origen y sede actual. */

export type AtlasRegionId = 'mesoamerica' | 'caribe' | 'andes' | 'amazonia' | 'sin-registro';
export type AtlasScope = 'all' | AtlasRegionId;

export interface AtlasRegion {
  id: AtlasRegionId;
  /** Valor de `region` en el catálogo; null = origen sin registrar. */
  source: RegionName | null;
  /** Posición del rótulo regional en la carta (unidades del viewBox). */
  anchor: [number, number] | null;
}

export const ATLAS_REGIONS: readonly AtlasRegion[] = [
  { id: 'mesoamerica', source: 'Mesoamérica', anchor: [248, 146] },
  { id: 'caribe', source: 'Caribe', anchor: [374, 142] },
  { id: 'andes', source: 'Andes', anchor: [346, 316] },
  { id: 'amazonia', source: 'Amazonía', anchor: [472, 312] },
  { id: 'sin-registro', source: null, anchor: null },
];

export const DEFAULT_ATLAS_REGION: AtlasScope = 'all';
export const ATLAS_SCOPES: readonly AtlasScope[] = ['all', ...ATLAS_REGIONS.map((r) => r.id)];

export function parseAtlasRegion(raw: string | null): AtlasScope {
  // Acepta también el nombre de región que usan los enlaces de Detalle (?region=Andes).
  if (!raw || raw === 'all') return DEFAULT_ATLAS_REGION;
  if (raw === 'Región por definir') return 'sin-registro';
  return ATLAS_REGIONS.find((r) => r.id === raw || r.source === raw)?.id ?? DEFAULT_ATLAS_REGION;
}

export function atlasRegionOf(o: Pick<ArtworkObject, 'region'>): AtlasRegionId {
  return ATLAS_REGIONS.find((r) => r.source === o.region)?.id ?? 'sin-registro';
}

/** Marco de la carta: Natural Earth 1:110m en equirectangular (ver src/routes/map-data.ts). */
export const ATLAS_VIEWBOX = { x: 60, y: 56, width: 940, height: 660 } as const;
/** Pantallas estrechas: sin columna lateral; las sedes lejanas van en un recuadro sobre el Atlántico. */
export const ATLAS_VIEWBOX_COMPACT = { x: 60, y: 56, width: 700, height: 660 } as const;

export function projectLatLon(lat: number, lon: number): [number, number] {
  const x = 24 + ((lon + 122) * 624) / 92;
  const y = 24 + ((35 - lat) * 682) / 92;
  return [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
}

/** Sedes conocidas. Un museo nuevo es un dato aquí; si falta, sale fuera de escala con su país. */
export const MUSEUM_SEATS: Record<string, { city: string; lat: number; lon: number }> = {
  rietberg: { city: 'Zúrich', lat: 47.3596, lon: 8.5308 },
  cleveland: { city: 'Cleveland', lat: 41.5089, lon: -81.6116 },
  birmingham: { city: 'Birmingham, Alabama', lat: 33.5223, lon: -86.8098 },
  mchap: { city: 'Santiago de Chile', lat: -33.4389, lon: -70.6519 },
};

/** Latitudes y longitudes que caben en la carta de América Latina. */
function insideChart(lat: number, lon: number): boolean {
  return lat <= 28 && lat >= -57 && lon >= -118 && lon <= -32;
}

export interface AtlasMuseum {
  id: string;
  name: string;
  city: string;
  country: string;
  total: number;
  /** Posición del cuadro de la sede; `offScale` = columna «fuera de escala». */
  seat: [number, number];
  offScale: boolean;
}

const OFF_SCALE = {
  wide: { x: 730, y: 150, gap: 132, span: 420 },
  compact: { x: 494, y: 112, gap: 54, span: 162 },
} as const;

/** Museos presentes en el catálogo, de mayor a menor número de piezas. */
export function atlasMuseums(
  objects: readonly Pick<ArtworkObject, 'museum'>[],
  layout: keyof typeof OFF_SCALE = 'wide',
): AtlasMuseum[] {
  const col = OFF_SCALE[layout];
  const byId = new Map<string, { name: string; country: string; total: number }>();
  for (const o of objects) {
    const entry = byId.get(o.museum.id);
    if (entry) entry.total += 1;
    else byId.set(o.museum.id, { name: o.museum.name, country: o.museum.country, total: 1 });
  }
  const list = [...byId.entries()]
    .map(([id, m]) => ({ id, ...m }))
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'es'));
  const offScale = list.filter((m) => {
    const seat = MUSEUM_SEATS[m.id];
    return !seat || !insideChart(seat.lat, seat.lon);
  });
  const step = offScale.length > 1 ? Math.min(col.gap, col.span / (offScale.length - 1)) : 0;
  return list.map((m) => {
    const known = MUSEUM_SEATS[m.id];
    const slot = offScale.indexOf(m);
    const seat: [number, number] =
      slot >= 0 ? [col.x, Math.round(col.y + slot * step)] : projectLatLon(known.lat, known.lon);
    return { ...m, city: known?.city ?? m.country, seat, offScale: slot >= 0 };
  });
}

export type AtlasCounts = Record<AtlasScope, Record<string, number>>;

export function atlasCounts(objects: readonly Pick<ArtworkObject, 'region' | 'museum'>[]): AtlasCounts {
  const counts = Object.fromEntries(ATLAS_SCOPES.map((scope) => [scope, {}])) as AtlasCounts;
  for (const o of objects) {
    const id = o.museum.id;
    const row = counts[atlasRegionOf(o)];
    row[id] = (row[id] ?? 0) + 1;
    counts.all[id] = (counts.all[id] ?? 0) + 1;
  }
  return counts;
}

export function regionTotal(counts: AtlasCounts, region: AtlasScope, museum?: string | null): number {
  const row = counts[region];
  if (museum) return row[museum] ?? 0;
  return Object.values(row).reduce((a, b) => a + b, 0);
}

export interface ReferencePoints {
  points: [number, number][];
  /** Piezas con región que carecen de un punto visible en la carta. */
  withoutCoords: number;
}

/** Puntos de referencia regionales sin repetir (varias piezas comparten punto). */
export function referencePoints(
  objects: readonly Pick<ArtworkObject, 'region' | 'museum' | 'coordinates'>[],
  region: AtlasScope,
  museum?: string | null,
): ReferencePoints {
  const seen = new Map<string, [number, number]>();
  let withoutCoords = 0;
  for (const o of objects) {
    const origin = atlasRegionOf(o);
    if (origin === 'sin-registro' || (region !== 'all' && origin !== region) || (museum && o.museum.id !== museum)) continue;
    const c = o.coordinates;
    if (!c || !insideChart(c.lat, c.lon)) {
      withoutCoords += 1;
      continue;
    }
    const p = projectLatLon(c.lat, c.lon);
    seen.set(p.join(','), p);
  }
  return { points: [...seen.values()], withoutCoords };
}

export function atlasIndex<T extends Pick<ArtworkObject, 'region' | 'museum' | 'title_es'>>(
  objects: readonly T[],
  region: AtlasScope,
  museum?: string | null,
): T[] {
  return objects
    .filter((o) => (region === 'all' || atlasRegionOf(o) === region) && (!museum || o.museum.id === museum))
    .sort((a, b) => a.title_es.localeCompare(b.title_es, 'es'));
}

/**
 * Arco «hoy está en»: curva cuadrática entre el punto de la región y la sede.
 * Hacia el este se arquea hacia arriba; hacia el sur, hacia el Pacífico.
 */
export function atlasArc(from: [number, number], to: [number, number]): string {
  const [x1, y1] = from;
  const [x2, y2] = to;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const eastward = dx >= Math.abs(dy) * 0.3;
  const [nx, ny] = eastward ? [dy / len, -dx / len] : [-dy / len, dx / len];
  const bend = Math.min(140, len * 0.28);
  const cx = (x1 + x2) / 2 + nx * bend;
  const cy = (y1 + y2) / 2 + ny * bend;
  const r = (n: number) => Math.round(n * 10) / 10;
  return `M${r(x1)} ${r(y1)} Q${r(cx)} ${r(cy)} ${r(x2)} ${r(y2)}`;
}
