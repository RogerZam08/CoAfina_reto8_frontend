import type { ArtworkObject } from './schema';
import type { AppLang } from './i18n';
import { catalogStats } from './catalog-stats';

type Entry = Pick<ArtworkObject, 'museum' | 'license' | 'region'>;

export function guidedCatalogText(objects: readonly Entry[], lang: AppLang) {
  const { total, museums } = catalogStats(objects);
  if (!total) return lang === 'es' ? 'Todavía no hay piezas disponibles.' : 'No works are available yet.';
  const licenses = [...new Set(objects.map(o => o.license.trim().replace(/^CC0 1\.0$/i, 'CC0')).filter(Boolean))].sort();
  const names = new Intl.ListFormat(lang, { type: 'conjunction' }).format(licenses);
  const n = total.toLocaleString(lang);
  if (lang === 'es') {
    const scope = `El catálogo disponible reúne ${n} ${total === 1 ? 'pieza' : 'piezas'} de ${museums} ${museums === 1 ? 'museo' : 'museos'}.`;
    return names ? `${scope} Licencias registradas: ${names}.` : scope;
  }
  const scope = `The available catalogue includes ${n} ${total === 1 ? 'work' : 'works'} from ${museums} ${museums === 1 ? 'museum' : 'museums'}.`;
  return names ? `${scope} Recorded licences: ${names}.` : scope;
}
