import type { ArtworkObject } from './schema';
import { localizedTitle, translateCulture, translateEraSuffix, translateMaterial, translatePlace } from './i18n-data';

/**
 * T-033 · Guion de lectura en voz alta de una ficha (trabajo de Anghelo, f54e985 / daa612b,
 * `lib/citations.ts#buildNarrationScript`). Adaptado a nuestro contrato y a «datos honestos»:
 * si un campo falta, la voz dice que no está publicado en lugar de leer un hueco.
 */
type Narrated = Pick<
  ArtworkObject,
  | 'title_es'
  | 'title_original'
  | 'title_original_lang'
  | 'culture'
  | 'place_of_origin'
  | 'material'
  | 'date_label'
  | 'inventory_number'
  | 'license'
  | 'museum'
>;

const clean = (value: string | null | undefined): string => (value ?? '').trim();

export function buildNarrationScript(artwork: Narrated, lang: 'es' | 'en' = 'es'): string {
  const museum = clean(artwork.museum?.name);
  const culture = clean(artwork.culture) === 'Cultura sin atribución' ? '' : clean(artwork.culture);
  const place = clean(artwork.place_of_origin) === 'Origen sin especificar' ? '' : clean(artwork.place_of_origin);
  const material = clean(artwork.material) === 'Material no especificado' ? '' : clean(artwork.material);
  const date = clean(artwork.date_label) === 'Fecha desconocida' ? '' : clean(artwork.date_label);
  const inventory = clean(artwork.inventory_number);
  const license = clean(artwork.license);

  if (lang === 'en') {
    const title = localizedTitle(artwork, lang).text;
    return [
      `${title}.`,
      culture ? `Cultural attribution: ${translateCulture(culture, lang)}${place ? `, from ${translatePlace(place, lang)}` : ''}.` : 'Culture not published.',
      material ? `Material: ${translateMaterial(material, 'en')}.` : 'Material not published.',
      date ? `Dated ${translateEraSuffix(date, 'en')}.` : 'Date not published.',
      museum ? `Preserved at ${museum}${inventory ? `, inventory number ${inventory}` : ', no inventory number published'}.` : '',
      license ? `Open access under ${license}.` : '',
    ]
      .filter(Boolean)
      .join(' ');
  }

  return [
    `${clean(artwork.title_es)}.`,
    culture ? `Obra atribuida a la cultura ${culture}${place ? `, procedente de ${place}` : ''}.` : 'Cultura no publicada.',
    material ? `Material: ${material}.` : 'Material no publicado.',
    date ? `Datación: ${date}.` : 'Datación no publicada.',
    museum ? `Conservada en ${museum}${inventory ? `, inventario ${inventory}` : ', sin número de inventario publicado'}.` : '',
    license ? `En acceso abierto ${license}.` : '',
  ]
    .filter(Boolean)
    .join(' ');
}

type VoiceInfo = { name: string; lang: string };

/** Rank only voices with an identifiable quality tier in a supported locale. */
export function selectNarrationVoice<T extends VoiceInfo>(voices: readonly T[], lang: 'es' | 'en'): T | undefined {
  const locales = lang === 'es' ? ['es-mx', 'es-us', 'es-es'] : ['en-gb'];
  let best: T | undefined;
  let lowest = Infinity;
  for (const voice of voices) {
    const locale = locales.indexOf(voice.lang.toLowerCase().replace(/_/g, '-'));
    if (locale < 0) continue;
    const highQuality = /neural|natural|online|google/i.test(voice.name);
    if (!highQuality && !/premium|enhanced|mejorada/i.test(voice.name)) continue;
    const rank = (highQuality ? 0 : locales.length) + locale;
    if (rank < lowest) {
      best = voice;
      lowest = rank;
    }
  }
  return best;
}
