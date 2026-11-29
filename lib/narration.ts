import type { ArtworkObject } from './schema';
import { translateEraSuffix, translateMaterial } from './i18n-data';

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
  const culture = clean(artwork.culture);
  const place = clean(artwork.place_of_origin);
  const material = clean(artwork.material);
  const date = clean(artwork.date_label);
  const inventory = clean(artwork.inventory_number);
  const license = clean(artwork.license);

  if (lang === 'en') {
    const title =
      artwork.title_original_lang === 'en' && clean(artwork.title_original)
        ? clean(artwork.title_original)
        : clean(artwork.title_es);
    return [
      `${title}.`,
      culture ? `Attributed to the ${culture} culture${place ? `, from ${place}` : ''}.` : 'Culture not published.',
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
