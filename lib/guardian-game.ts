import type { ArtworkObject, MuseumId, RegionName } from './schema';
import { museumProfile } from './museums';
import { translateRegionLabel, type AppLang } from './i18n';
import { translateCountry, translateEraSuffix, translatePlace, localizedTitle } from './i18n-data';
import { COPY_GAMES } from './copy-games';

export type CrowdFigureState = 'yellow' | 'blue' | 'red';
export type CrowdMotif = 'valdivia' | 'maya' | 'chancay';

export interface MapCrowdFigure {
  id: string;
  objectId: string;
  title: string;
  culture: string;
  region: RegionName;
  museumId: MuseumId;
  museumName: string;
  motif: CrowdMotif;
  state: CrowdFigureState;
  routeT: number;
  factBubble: string;
  gapNote: string;
}

export function classifyCrowdState(
  obj: ArtworkObject,
  visitedIds: ReadonlySet<string>
): CrowdFigureState {
  if (visitedIds.has(obj.id)) return 'blue';

  const hasUncertainAttribution =
    obj.title_original.includes('?') ||
    obj.title_es.toLowerCase().includes('atribución probable');
  const hasGalleryOnlyProvenance = (obj.provenance ?? []).some((p) =>
    /galleries|galería|vendido/i.test(p.event)
  );
  if (hasUncertainAttribution || hasGalleryOnlyProvenance) {
    return 'red';
  }

  return 'yellow';
}

export function pickFigureMotif(obj: ArtworkObject): CrowdMotif {
  if (obj.culture === 'Maya' || obj.region === 'Mesoamérica') return 'maya';
  if (
    /textil|fibra|tejido|faja|oro/i.test(obj.material) ||
    obj.culture === 'Chancay' ||
    obj.culture === 'Inca' ||
    obj.culture === 'Nasca' ||
    obj.culture === 'Sinú'
  ) {
    return 'chancay';
  }
  return 'valdivia';
}

function museumShortTag(obj: ArtworkObject, lang: AppLang): string {
  const tag = museumProfile(obj.museum.id)?.shortTag;
  if (!tag) return translateCountry(obj.museum.country, lang);
  return (COPY_GAMES[lang].guardian.museumTags as Record<string, string>)[tag] ?? tag;
}

export function buildVerifiedFactBubble(obj: ArtworkObject, lang: AppLang = 'es'): string {
  const g = COPY_GAMES[lang].guardian;
  const prov = obj.provenance ?? [];
  const lastProv = prov[prov.length - 1];
  const yearMatch = lastProv?.period.match(/\d{4}/);
  const museumShort = museumShortTag(obj, lang);
  const place = translatePlace(obj.place_of_origin, lang);
  const date = translateEraSuffix(obj.date_label, lang);

  if (obj.culture === 'Valdivia') {
    return g.valdiviaFact(obj.culture, place, museumShort, date);
  }
  if (obj.title_original.includes('?')) {
    return g.uncertainFact(obj.culture, museumShort, place);
  }
  const title = localizedTitle(obj, lang).text;
  if (yearMatch) {
    return g.arrivedFact(title, obj.culture, place, museumShort, yearMatch[0], obj.license);
  }
  return g.keptFact(title, obj.culture, date, museumShort, obj.inventory_number);
}

export function buildVerifiedGapNote(obj: ArtworkObject, lang: AppLang = 'es'): string {
  const g = COPY_GAMES[lang].guardian;
  if (obj.culture === 'Valdivia') {
    return g.gapValdivia;
  }
  if (obj.title_original.includes('?')) {
    return g.gapUncertain;
  }
  if (!obj.wikidata_qid) {
    return g.gapNoQid(obj.museum.name);
  }
  if (obj.culture === 'Chimú') {
    return g.gapChimu;
  }
  const place = translatePlace(obj.place_of_origin, lang);
  if (!obj.dimensions) {
    return g.gapNoDimensions(place);
  }
  return g.gapNoCoordinates(place, translateRegionLabel(obj.region, lang));
}

export function buildShortGapBadge(obj: ArtworkObject, lang: AppLang = 'es'): string {
  const g = COPY_GAMES[lang].guardian;
  if (obj.culture === 'Valdivia' || obj.culture === 'Chimú') return g.badgeDoubtfulDate;
  if (obj.title_original.includes('?')) return g.badgeAttribution;
  if (!obj.wikidata_qid) return g.badgeNoQid;
  if (obj.id === 'rietberg-2025-1172' || /de ancho$/i.test(obj.dimensions ?? '')) {
    return g.badgeMissingHeight;
  }
  if (!obj.dimensions) return g.badgeNoMeasures;
  return g.badgeNoSite;
}

export function buildMapCrowdFigures(
  objects: readonly ArtworkObject[],
  visitedIds: ReadonlySet<string>,
  maxCount = 19
): MapCrowdFigure[] {
  const selected = objects.slice(0, maxCount);

  return selected.map((obj) => {
    let state = classifyCrowdState(obj, visitedIds);
    if (visitedIds.size === 0 && obj.id === 'rietberg-2025-1172') {
      state = 'blue';
    }

    return {
      id: `crowd-${obj.id}`,
      objectId: obj.id,
      title: obj.title_es,
      culture: obj.culture,
      region: obj.region,
      museumId: obj.museum.id,
      museumName: obj.museum.name,
      motif: pickFigureMotif(obj),
      state,
      routeT: 0,
      factBubble: buildVerifiedFactBubble(obj),
      gapNote: buildVerifiedGapNote(obj),
    };
  });
}
