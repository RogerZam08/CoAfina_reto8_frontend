import type { ArtworkObject, RegionName } from './schema';

export interface CatalogStats {
  total: number;
  /** Piezas con región de origen conocida (las que el mapa puede ubicar). */
  located: number;
  museums: number;
  byRegion: Record<RegionName, number>;
}

/** Cifras del catálogo cargado: se calculan, nunca se escriben a mano. */
export function catalogStats(objects: readonly Pick<ArtworkObject, 'region' | 'museum'>[]): CatalogStats {
  const byRegion: Record<RegionName, number> = {
    'Mesoamérica': 0, Andes: 0, Caribe: 0, 'Amazonía': 0, 'Región por definir': 0,
  };
  const museums = new Set<string>();
  for (const o of objects) {
    byRegion[o.region] += 1;
    museums.add(o.museum.id);
  }
  return { total: objects.length, located: objects.length - byRegion['Región por definir'], museums: museums.size, byRegion };
}

const plural = (n: number, one: string, many: string) => `${n.toLocaleString('es-MX')} ${n === 1 ? one : many}`;

/** Primera parada del recorrido del jurado, con las cifras vigentes. */
export function jurorMapNote(stats: CatalogStats): string {
  if (stats.total === 0) return 'Cargando el catálogo para contar las piezas del mapa.';
  const amazonia = stats.byRegion['Amazonía'];
  return `${plural(stats.total, 'pieza', 'piezas')} de ${plural(stats.museums, 'museo', 'museos')}; ${stats.located.toLocaleString('es-MX')} con región de origen en el mapa. ` +
    (amazonia > 0
      ? `Amazonía tiene ${plural(amazonia, 'obra', 'obras')}.`
      : 'Amazonía no tiene obras en el catálogo y se muestra vacía.');
}

/** Cierre de «Museo hoy» en el mapa. */
export function mapMuseumSummary(stats: CatalogStats): string {
  if (stats.total === 0) return 'Las piezas se conservan en museos con fotografía abierta y enlace verificable.';
  return `Hoy ${plural(stats.total, 'pieza se conserva', 'piezas se conservan')} en ${plural(stats.museums, 'museo', 'museos')}, con fotografía abierta y enlace verificable.`;
}
