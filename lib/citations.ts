import { MUSEUM_META, type ArtworkObject } from './schema';

export interface IndigenousNameEntry {
  idioma?: string;
  contenido: string;
}

export function buildWikidataUrl(artwork: ArtworkObject): string | null {
  return artwork.wikidata_qid
    ? `https://www.wikidata.org/wiki/${encodeURIComponent(artwork.wikidata_qid)}`
    : null;
}

export function buildApaCitation(artwork: ArtworkObject, lang: 'es' | 'en' = 'es'): string {
  const museumName = artwork.museum.name || MUSEUM_META[artwork.museum.id]?.name || artwork.museum.id;
  const title =
    lang === 'en' && artwork.title_original_lang === 'en' && artwork.title_original
      ? artwork.title_original
      : artwork.title_es;
  const datePart = artwork.date_label || (lang === 'en' ? 'n.d.' : 's. f.');
  return `${museumName}. (${datePart}). ${title} [${artwork.object_type}, Inv. ${artwork.inventory_number}]. ${artwork.source_url}`;
}

export function buildBibtexCitation(artwork: ArtworkObject): string {
  const museumName = artwork.museum.name || MUSEUM_META[artwork.museum.id]?.name || artwork.museum.id;
  const safeKey = artwork.id.replace(/[^a-zA-Z0-9_-]/g, '_');
  const yearMatch = artwork.date_start !== null ? String(artwork.date_start) : 's.f.';
  const titleEscaped = artwork.title_es.replace(/[{}]/g, '');
  return `@misc{amatohtli_${safeKey},
  author = {{${museumName}}},
  title = {${titleEscaped}},
  year = {${yearMatch}},
  howpublished = {\\url{${artwork.source_url}}},
  note = {Culture: ${artwork.culture}; Inventory: ${artwork.inventory_number}; License: ${artwork.license}}
}`;
}

export function buildWikimediaAttribution(artwork: ArtworkObject, lang: 'es' | 'en' = 'es'): string {
  const credit = artwork.credits || artwork.museum.name;
  const url = artwork.commons_url || artwork.source_url;
  return lang === 'en'
    ? `"${artwork.title_original ?? artwork.title_es}" — ${credit}. Licensed under ${artwork.license}. Source: ${url}`
    : `«${artwork.title_es}» — ${credit}. Licencia ${artwork.license}. Fuente abierta: ${url}`;
}

export function buildNarrationScript(
  artwork: ArtworkObject,
  lang: 'es' | 'en' = 'es',
  indigenousNames: readonly IndigenousNameEntry[] = []
): string {
  const museumName = artwork.museum.name || MUSEUM_META[artwork.museum.id]?.name || '';
  const nativePart =
    indigenousNames.length > 0
      ? lang === 'en'
        ? ` Recorded indigenous name: ${indigenousNames[0].contenido}.`
        : ` Nombre en lengua originaria registrado: ${indigenousNames[0].contenido}.`
      : '';

  if (lang === 'en') {
    const displayTitle =
      artwork.title_original_lang === 'en' && artwork.title_original
        ? artwork.title_original
        : artwork.title_es;
    return `${displayTitle}.${nativePart} Attributed to ${artwork.culture}, from ${artwork.place_of_origin}. Material: ${artwork.material}. Dated ${artwork.date_label}. Preserved at ${museumName}, inventory number ${artwork.inventory_number}, under ${artwork.license} open access.`;
  }

  return `${artwork.title_es}.${nativePart} Obra atribuida a la cultura ${artwork.culture}, procedente de ${artwork.place_of_origin}. Material: ${artwork.material}. Datación: ${artwork.date_label}. Conservada en ${museumName}, inventario ${artwork.inventory_number}, en acceso abierto ${artwork.license}.`;
}
