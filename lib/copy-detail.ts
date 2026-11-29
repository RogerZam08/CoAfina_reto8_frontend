import type { ArtworkObject } from './schema';
import type { AppLang } from './i18n';
import {
  INVENTORY_ABSENT,
  hasInventory,
  inventoryClause,
  inventoryTag,
  isPublicDomainLicense,
  licenseStatement,
  type SourceLink,
} from './attribution';
import { translateCountry } from './i18n-data';
import { museumProfile } from './museums';

/**
 * T-053 · Textos de interfaz de la vista Detalle (`/object/:id`): rótulos, capítulos del viaje,
 * ficha reversible, taller de la pieza, estados de carga/error y notas de corrección.
 * El ES es idéntico al literal anterior. Los datos de museo (descripción, procedencia,
 * cultura, origen libre, créditos) NO se traducen aquí: entran como parámetros tal cual.
 */

export type DetailLayerId = 'superficie' | 'material' | 'tecnica' | 'inscripcion';
export type DetailStamp = 'SIN REGISTRO' | 'CORREGIDO' | 'INCOMPLETO';

type Attr = Pick<ArtworkObject, 'inventory_number'>;
type Lic = Pick<ArtworkObject, 'license' | 'credits'>;

/* ---------- Atribución con idioma (el ES delega en lib/attribution.ts) ---------- */

export function inventoryAbsentLang(lang: AppLang): string {
  return lang === 'en' ? 'Inventory number not published' : INVENTORY_ABSENT;
}

/** «Inv. 1965.33» / «Inventory number not published». */
export function inventoryTagLang(obj: Attr, lang: AppLang): string {
  if (lang === 'es') return inventoryTag(obj);
  return hasInventory(obj) ? `Inv. ${obj.inventory_number.trim()}` : inventoryAbsentLang('en');
}

/** Fragmento para frases: «with inventory number 1965.33» / «with no published inventory number». */
export function inventoryClauseLang(obj: Attr, lang: AppLang): string {
  if (lang === 'es') return inventoryClause(obj);
  return hasInventory(obj)
    ? `with inventory number ${obj.inventory_number.trim()}`
    : 'with no published inventory number';
}

/** Qué obliga la licencia, en una cláusula. */
export function licenseStatementLang(obj: Lic, lang: AppLang): string {
  if (lang === 'es') return licenseStatement(obj);
  if (isPublicDomainLicense(obj.license)) return `in the public domain (${obj.license})`;
  return `under license ${obj.license} (credit: ${obj.credits?.replace(/^Fotografía:\s*/i, '') || 'the author'})`;
}

export function sourceLinkLabel(link: SourceLink, kind: 'primary' | 'photo', lang: AppLang): string {
  if (lang === 'es') return link.label;
  if (kind === 'photo') return 'View photo on Wikimedia Commons';
  return link.institutional ? 'View official catalog' : 'View file on Wikimedia Commons';
}

const CITY_EN: Record<string, string> = { Zúrich: 'Zurich' };

/** Ciudad del museo: ES = `place` del registro; EN = «Zurich, Switzerland». */
export function museumPlaceLang(
  museum: Pick<ArtworkObject['museum'], 'id' | 'country'>,
  lang: AppLang
): string {
  const profile = museumProfile(museum.id);
  if (lang === 'es') return profile?.place ?? museum.country;
  if (!profile) return translateCountry(museum.country, 'en');
  return `${CITY_EN[profile.city] ?? profile.city}, ${translateCountry(profile.country, 'en')}`;
}

/**
 * T-059: lugar del sello de llegada del viaje. Igual que `museumPlaceLang`, pero sin
 * repetir la ciudad cuando el nombre oficial ya la lleva tras una coma
 * («Museum Rietberg, Zürich» → «Suiza», no «Zúrich, Suiza»).
 */
export function journeyArrivalPlace(
  museum: Pick<ArtworkObject['museum'], 'id' | 'country' | 'name'>,
  lang: AppLang
): string {
  const place = museumPlaceLang(museum, lang);
  const fold = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const suffix = museum.name.includes(',') ? fold(museum.name.slice(museum.name.lastIndexOf(',') + 1)) : '';
  if (!suffix) return place;
  const [city, ...rest] = place.split(',');
  if (rest.length > 0 && fold(city) === suffix) return rest.join(',').trim();
  return place;
}

/** «a. C.»-aware etiqueta de capa focal (coincide con `focalLayerLabel` de copy-looking). */
const LAYER_LABEL: Record<AppLang, Record<DetailLayerId, string>> = {
  es: {
    superficie: '01 · Superficie',
    material: '02 · Material',
    tecnica: '03 · Técnica',
    inscripcion: '04 · Inscripción / Detalle',
  },
  en: {
    superficie: '01 · Surface',
    material: '02 · Material',
    tecnica: '03 · Technique',
    inscripcion: '04 · Inscription / Detail',
  },
};

export function layerLabel(id: DetailLayerId, lang: AppLang): string {
  return LAYER_LABEL[lang][id];
}

/* ---------- Copy ---------- */

interface DetailCopy {
  states: {
    catalogUnavailable: string;
    catalogFailTitle: string;
    catalogFailBody: (count: number) => string;
    retry: string;
    backToCollection: string;
    notFoundEyebrow: string;
    notFoundTitle: string;
  };
  hud: {
    roomAria: string;
    collection: string;
    save: string;
    saved: string;
    cite: string;
    cited: string;
    share: string;
    shared: string;
    shareAria: string;
    zoom: string;
  };
  stage: {
    layersEyebrow: string;
    layersFullPhoto: string;
    layersAria: string;
    zone: (label: string) => string;
  };
  head: {
    originalTitle: (langCode: string, title: string) => string;
    spanishTitleLine: (title: string) => string;
    spanishTitleMark: string;
    material: string;
    dimensions: string;
    dimensionsAbsent: string;
    era: string;
    license: string;
    photoCredit: (credits: string) => string;
    marqueeCulture: (culture: string) => string;
  };
  citation: (title: string, culture: string, date: string, museum: string, inv: string, url: string) => string;
  journey: {
    eyebrow: (n: number) => string;
    heading: string;
    mapLink: string;
  };
  chapters: {
    labels: readonly [string, string, string, string];
    todayHeading: (license: string) => string;
    originLine: (place: string, culture: string, date: string) => string;
    travelLineProv: (event: string, period: string, country: string) => string;
    travelLineNoProv: (region: string, country: string) => string;
    museumLineProv: (museum: string, period: string, clause: string) => string;
    museumLineNoProv: (museum: string, clause: string) => string;
    todayLineQid: (statement: string, qid: string) => string;
    todayLineNoQid: (statement: string) => string;
    wikidata: (qid: string) => string;
    noQid: string;
  };
  taller: {
    eyebrow: string;
    heading: string;
    intro: string;
    /** Variante para fotos de estudio, donde la capa acerca la foto y marca una zona de lectura. */
    introZones: string;
    layer: (step: string) => string;
    focused: string;
    focus: string;
    titles: Record<DetailLayerId, string>;
    surfaceDetail: (statement: string) => string;
    surfaceNote: (title: string) => string;
    dimensionsRecorded: (dims: string) => string;
    dimensionsAbsent: string;
    materialNote: (material: string, dims: string | null) => string;
    techniqueDetail: (region: string, place: string) => string;
    techniqueNote: (culture: string, date: string, place: string) => string;
    inscriptionField: (langCode: string, title: string) => string;
    inscriptionDetail: (hasInv: boolean, inv: string, qid: string | null) => string;
    inscriptionNote: (museum: string, city: string, clause: string) => string;
  };
  unknown: {
    coordinates: string;
    dimensions: string;
    valdivia: string;
    chimu: string;
    germanTitle: (title: string) => string;
  };
  description: {
    sourceLanguage: string;
    eyebrow: string;
    colophon: (museum: string) => string;
  };
  card: {
    aria: string;
    sideA: string;
    sideAHeading: string;
    flip: (count: number) => string;
    sideB: string;
    sideBHeading: string;
    viewSideA: string;
    fields: {
      titleEs: string;
      titleOriginal: (langCode: string) => string;
      cultureRegion: string;
      dating: string;
      materialSupport: string;
      dimensions: string;
      museumInventory: string;
      license: string;
    };
    stamps: Record<DetailStamp, string>;
    redactions: {
      coordinatesLabel: string;
      coordinatesReason: string;
      qidLabel: string;
      qidReason: (museum: string, inv: string | null) => string;
      datingLabel: string;
      datingValdivia: string;
      datingChimu: string;
      cultureLabel: string;
      cultureReason: (title: string) => string;
      heightLabel: string;
      heightReason: (dims: string) => string;
      provenanceLabel: string;
      provenanceReason: string;
    };
  };
  related: {
    eyebrow: string;
    heading: string;
    all: string;
  };
}

const es: DetailCopy = {
  states: {
    catalogUnavailable: '[ CATÁLOGO NO DISPONIBLE ]',
    catalogFailTitle: 'No pudimos cargar el catálogo completo',
    catalogFailBody: (n) =>
      `Esta obra puede existir; la conexión con el catálogo falló y solo tenemos ${n} ${n === 1 ? 'obra' : 'obras'} de la muestra curada. Reintenta o vuelve a la colección.`,
    retry: 'Reintentar',
    backToCollection: 'Volver a la colección',
    notFoundEyebrow: '[ EXPEDIENTE NO ENCONTRADO ]',
    notFoundTitle: 'No encontramos esta obra en el catálogo',
  },
  hud: {
    roomAria: 'Obra en sala',
    collection: 'Colección',
    save: 'Guardar',
    saved: 'Guardada',
    cite: 'Citar',
    cited: 'Cita copiada',
    share: 'Compartir',
    shared: 'Enlace copiado',
    shareAria: 'Compartir el enlace de esta ficha',
    zoom: 'Ampliar',
  },
  stage: {
    layersFullPhoto: '[ CAPAS DE LA PIEZA · FOTO COMPLETA ]',
    layersEyebrow: '[ CAPAS DE LA PIEZA · ZONA DE LECTURA ]',
    layersAria: 'Capas de inspección',
    zone: (label) => `ZONA DE LECTURA · ${label}`,
  },
  head: {
    originalTitle: (code, title) => `Título original (${code}): «${title}»`,
    spanishTitleLine: (title) => `Título en español: «${title}»`,
    spanishTitleMark: 'Título en español',
    material: 'Material',
    dimensions: 'Dimensiones',
    dimensionsAbsent: 'No publicadas por el museo',
    era: 'Época',
    license: 'Licencia',
    photoCredit: (credits) => `Foto: ${credits.replace(/^Fotografía:\s*/i, '')}`,
    marqueeCulture: (culture) => (/^CULTURA\b/i.test(culture) ? culture : `CULTURA ${culture}`),
  },
  citation: (title, culture, date, museum, inv, url) =>
    `${title} (${culture}, ${date}). ${museum}${inv ? `, inv. ${inv}` : ''}. ${url}`,
  journey: {
    eyebrow: (n) => `[ EL VIAJE DE ESTA PIEZA · CAPÍTULO 0${n} / 04 ]`,
    heading: 'Origen → Viaje → Museo → Hoy',
    mapLink: 'Ver este arco en el mapa',
  },
  chapters: {
    labels: ['Origen', 'Viaje', 'Museo', 'Hoy'],
    todayHeading: (license) => `Repatriación digital · ${license}`,
    originLine: (place, culture, date) => `Nací en ${place} (${culture}), ${date}.`,
    travelLineProv: (event, period, country) =>
      `Mi rastro documental parte de «${event}» (${period}) rumbo a ${country}.`,
    travelLineNoProv: (region, country) =>
      `Crucé desde ${region} hasta ${country} sin registro publicado de excavación.`,
    museumLineProv: (museum, period, clause) =>
      `Ingresé al catálogo de ${museum} (${period}) ${clause}.`,
    museumLineNoProv: (museum, clause) => `Me conservo en ${museum}, ${clause}.`,
    todayLineQid: (statement, qid) =>
      `Hoy circulo ${statement}, con identificador ${qid} y enlace permanente abierto.`,
    todayLineNoQid: (statement) =>
      `Hoy circulo ${statement}, con enlace permanente abierto; aún falta vincular mi Wikidata QID.`,
    wikidata: (qid) => `Wikidata ${qid}`,
    noQid: 'Sin Wikidata QID aún',
  },
  taller: {
    eyebrow: '[ TALLER · EL TALLER DE LA PIEZA ]',
    heading: 'Cómo leer esta pieza capa por capa',
    intro:
      'Selecciona una capa para leer su ficha junto a la fotografía.',
    introZones:
      'Selecciona una capa para leer su ficha. La fotografía se acerca a una zona de lectura orientativa; no es una anotación verificada.',
    layer: (step) => `CAPA ${step}`,
    focused: 'Capa seleccionada ↑',
    focus: 'Ver capa ↑',
    titles: {
      superficie: 'Superficie y forma general',
      material: 'Materia prima documentada',
      tecnica: 'Contexto de taller y horizonte',
      inscripcion: 'Inscripción, detalle y registro',
    },
    surfaceDetail: (statement) => `Fotografía abierta ${statement}.`,
    surfaceNote: (title) =>
      `Fotografía completa de «${title}».`,
    dimensionsRecorded: (dims) => `Dimensiones registradas por el museo: ${dims}.`,
    dimensionsAbsent: 'Dimensiones exactas no publicadas en el registro abierto.',
    materialNote: (material, dims) =>
      `La ficha institucional identifica el soporte como ${material}${dims ? ` con medidas ${dims}` : ' (sin medidas publicadas)'}.`,
    techniqueDetail: (region, place) => `Región cultural: ${region} (${place}).`,
    techniqueNote: (culture, date, place) =>
      `Producida dentro de la tradición ${culture} (${date}) en ${place}.`,
    inscriptionField: (code, title) => `Título original (${code}): «${title}»`,
    inscriptionDetail: (hasInv, inv, qid) =>
      `${hasInv ? `Número de inventario ${inv}` : 'Número de inventario no publicado'}${qid ? ` · Wikidata ${qid}` : ''}.`,
    inscriptionNote: (museum, city, clause) => `Conservada hoy en ${museum} (${city}), ${clause}.`,
  },
  unknown: {
    coordinates:
      'Coordenadas exactas de excavación o sitio arqueológico: no publicadas por el museo (se indica únicamente región de origen).',
    dimensions: 'Dimensiones físicas exactas: ausentes en el registro público enlazado.',
    valdivia:
      'Corrección cronológica aplicada: Wikidata registraba "2300 a. C. – 2000 d. C." (error de signo que la situaba en el siglo XXI); corregido a c. 2300–2000 a. C. (Formativo temprano).',
    chimu:
      'Corrección cronológica aplicada: Wikidata mostraba "100 – 1470 d. C."; afinado al horizonte Chimú documentado (900 – 1470 d. C.).',
    germanTitle: (title) =>
      `Traducción curatorial: el registro original en alemán («${title}») se traduce al español conservando el título original visible.`,
  },
  description: {
    sourceLanguage: 'Descripción en el idioma de la fuente',
    eyebrow: '[ DESCRIPCIÓN EDITORIAL ]',
    colophon: (museum) =>
      `Esta ficha armoniza el registro institucional de ${museum} bajo un esquema bilingüe verificable. Ningún dato de datación, procedencia o iconografía se completa mediante suposiciones: cuando el archivo abierto calla un detalle, la ficha lo declara explícitamente.`,
  },
  card: {
    aria: 'Ficha transparente reversible',
    sideA: '[ FICHA TRANSPARENTE · CARA A ]',
    sideAHeading: 'Lo que consta en fuente primaria',
    flip: (n) => `Dar la vuelta (${n})`,
    sideB: '[ FICHA TRANSPARENTE · CARA B · BRECHAS ]',
    sideBHeading: 'Lo que el archivo no registra',
    viewSideA: 'Ver cara A',
    fields: {
      titleEs: 'Título en español',
      titleOriginal: (code) => `Título original (${code})`,
      cultureRegion: 'Cultura y región',
      dating: 'Datación verificada',
      materialSupport: 'Material y soporte',
      dimensions: 'Dimensiones',
      museumInventory: 'Museo y número de inventario',
      license: 'Licencia abierta',
    },
    stamps: { 'SIN REGISTRO': 'SIN REGISTRO', CORREGIDO: 'CORREGIDO', INCOMPLETO: 'INCOMPLETO' },
    redactions: {
      coordinatesLabel: 'Coordenadas exactas de excavación',
      coordinatesReason:
        'Omitidas deliberadamente en fuentes abiertas para evitar saqueo; se publica únicamente la región cultural.',
      qidLabel: 'Identificador Wikidata (QID)',
      qidReason: (museum, inv) =>
        `Aún no vinculado en Wikidata para ${museum}${inv ? ` (inv. ${inv})` : ''}.`,
      datingLabel: 'Datación en fuente original',
      datingValdivia:
        'El registro en Wikidata omitía el signo negativo (a. C.) y la proyectaba al siglo XXI; corregida a c. 2300–2000 a. C.',
      datingChimu:
        'Horquilla cronológica depurada al horizonte Chimú (900–1470 d. C.) según auditoría documental.',
      cultureLabel: 'Filiación cultural en catálogo',
      cultureReason: (title) =>
        `El título original («${title}») mantiene interrogación de atribución en el museo.`,
      heightLabel: 'Altura del textil',
      heightReason: (dims) =>
        `El catálogo solo publica el ancho («${dims}»); la altura no figura en el registro abierto.`,
      provenanceLabel: 'Cadena de procedencia previa al museo',
      provenanceReason:
        'Solo consta el ingreso o crédito institucional; no se publica el recorrido entre excavación y colección.',
    },
  },
  related: {
    eyebrow: '[ CONTINUAR LA EXPLORACIÓN ]',
    heading: 'Obras en diálogo',
    all: 'Ver toda la colección →',
  },
};

const en: DetailCopy = {
  states: {
    catalogUnavailable: '[ CATALOG UNAVAILABLE ]',
    catalogFailTitle: 'We couldn’t load the full catalog',
    catalogFailBody: (n) =>
      `This work may exist, but the catalog connection failed and we only have ${n} ${n === 1 ? 'work' : 'works'} from the curated sample. Try again or go back to the collection.`,
    retry: 'Try again',
    backToCollection: 'Back to the collection',
    notFoundEyebrow: '[ RECORD NOT FOUND ]',
    notFoundTitle: 'We couldn’t find this work in the catalog',
  },
  hud: {
    roomAria: 'Work on display',
    collection: 'Collection',
    save: 'Save',
    saved: 'Saved',
    cite: 'Cite',
    cited: 'Citation copied',
    share: 'Share',
    shared: 'Link copied',
    shareAria: 'Share the link to this record',
    zoom: 'Zoom in',
  },
  stage: {
    layersFullPhoto: '[ LAYERS OF THE PIECE · FULL PHOTO ]',
    layersEyebrow: '[ LAYERS OF THE PIECE · READING ZONE ]',
    layersAria: 'Inspection layers',
    zone: (label) => `READING ZONE · ${label}`,
  },
  head: {
    originalTitle: (code, title) => `Original title (${code}): “${title}”`,
    spanishTitleLine: (title) => `Spanish catalogue title: “${title}”`,
    spanishTitleMark: 'English title unavailable',
    material: 'Material',
    dimensions: 'Dimensions',
    dimensionsAbsent: 'Not published by the museum',
    era: 'Period',
    license: 'License',
    photoCredit: (credits) => `Photo: ${credits.replace(/^Fotografía:\s*/i, '')}`,
    marqueeCulture: (culture) => (/^(CULTURE|UNATTRIBUTED)\b/i.test(culture) ? culture : `CULTURE ${culture}`),
  },
  citation: (title, culture, date, museum, inv, url) =>
    `${title} (${culture}, ${date}). ${museum}${inv ? `, inv. ${inv}` : ''}. ${url}`,
  journey: {
    eyebrow: (n) => `[ THIS PIECE’S JOURNEY · CHAPTER 0${n} / 04 ]`,
    heading: 'Origin → Journey → Museum → Today',
    mapLink: 'View this arc on the map',
  },
  chapters: {
    labels: ['Origin', 'Journey', 'Museum', 'Today'],
    todayHeading: (license) => `Digital repatriation · ${license}`,
    originLine: (place, culture, date) => `I was born in ${place} (${culture}), ${date}.`,
    travelLineProv: (event, period, country) =>
      `My paper trail begins with “${event}” (${period}), bound for ${country}.`,
    travelLineNoProv: (region, country) =>
      `I crossed from ${region} to ${country} with no published excavation record.`,
    museumLineProv: (museum, period, clause) =>
      `I entered the ${museum} catalog (${period}) ${clause}.`,
    museumLineNoProv: (museum, clause) => `I am kept at ${museum}, ${clause}.`,
    todayLineQid: (statement, qid) =>
      `Today I circulate ${statement}, with identifier ${qid} and an open permanent link.`,
    todayLineNoQid: (statement) =>
      `Today I circulate ${statement}, with an open permanent link; my Wikidata QID is still to be linked.`,
    wikidata: (qid) => `Wikidata ${qid}`,
    noQid: 'No Wikidata QID yet',
  },
  taller: {
    eyebrow: '[ WORKSHOP · THE PIECE’S WORKSHOP ]',
    heading: 'How to read this piece layer by layer',
    intro:
      'Select a layer to read its record alongside the photograph.',
    introZones:
      'Select a layer to read its record. The photograph moves in on a suggested reading zone; it is not a verified annotation.',
    layer: (step) => `LAYER ${step}`,
    focused: 'Selected layer ↑',
    focus: 'View layer ↑',
    titles: {
      superficie: 'Surface and overall shape',
      material: 'Documented raw material',
      tecnica: 'Workshop context and horizon',
      inscripcion: 'Inscription, detail and record',
    },
    surfaceDetail: (statement) => `Open photograph ${statement}.`,
    surfaceNote: (title) =>
      `Full photograph of “${title}”.`,
    dimensionsRecorded: (dims) => `Dimensions recorded by the museum: ${dims}.`,
    dimensionsAbsent: 'Exact dimensions not published in the open record.',
    materialNote: (material, dims) =>
      `The institutional record identifies the support as ${material}${dims ? ` with measurements ${dims}` : ' (no measurements published)'}.`,
    techniqueDetail: (region, place) => `Cultural region: ${region} (${place}).`,
    techniqueNote: (culture, date, place) =>
      `Made within the ${culture} tradition (${date}) in ${place}.`,
    inscriptionField: (code, title) => `Original title (${code}): “${title}”`,
    inscriptionDetail: (hasInv, inv, qid) =>
      `${hasInv ? `Inventory number ${inv}` : 'Inventory number not published'}${qid ? ` · Wikidata ${qid}` : ''}.`,
    inscriptionNote: (museum, city, clause) => `Held today at ${museum} (${city}), ${clause}.`,
  },
  unknown: {
    coordinates:
      'Exact excavation coordinates or archaeological site: not published by the museum (only the region of origin is given).',
    dimensions: 'Exact physical dimensions: missing from the linked public record.',
    valdivia:
      'Chronological correction applied: Wikidata recorded “2300 BCE – 2000 CE” (a sign error that placed it in the 21st century); corrected to c. 2300–2000 BCE (Early Formative).',
    chimu:
      'Chronological correction applied: Wikidata showed “100 – 1470 CE”; refined to the documented Chimú horizon (900 – 1470 CE).',
    germanTitle: (title) =>
      `Curatorial translation: the original German record (“${title}”) is translated into Spanish, and the original title stays visible.`,
  },
  description: {
    sourceLanguage: 'Description in the source language',
    eyebrow: '[ EDITORIAL DESCRIPTION ]',
    colophon: (museum) =>
      `This record harmonizes the institutional record of ${museum} under a verifiable bilingual scheme. No dating, provenance or iconography data is filled in by guesswork: when the open archive is silent on a detail, the record says so explicitly.`,
  },
  card: {
    aria: 'Reversible transparent record',
    sideA: '[ TRANSPARENT RECORD · SIDE A ]',
    sideAHeading: 'What the primary source records',
    flip: (n) => `Flip the card (${n})`,
    sideB: '[ TRANSPARENT RECORD · SIDE B · GAPS ]',
    sideBHeading: 'What the archive does not record',
    viewSideA: 'View side A',
    fields: {
      titleEs: 'Catalogue title (ES)',
      titleOriginal: (code) => `Original title (${code})`,
      cultureRegion: 'Culture and region',
      dating: 'Verified dating',
      materialSupport: 'Material and support',
      dimensions: 'Dimensions',
      museumInventory: 'Museum and inventory number',
      license: 'Open license',
    },
    stamps: { 'SIN REGISTRO': 'NOT RECORDED', CORREGIDO: 'CORRECTED', INCOMPLETO: 'INCOMPLETE' },
    redactions: {
      coordinatesLabel: 'Exact excavation coordinates',
      coordinatesReason:
        'Deliberately omitted from open sources to prevent looting; only the cultural region is published.',
      qidLabel: 'Wikidata identifier (QID)',
      qidReason: (museum, inv) =>
        `Not yet linked on Wikidata for ${museum}${inv ? ` (inv. ${inv})` : ''}.`,
      datingLabel: 'Dating in the original source',
      datingValdivia:
        'The Wikidata record omitted the minus sign (BCE) and projected it into the 21st century; corrected to c. 2300–2000 BCE.',
      datingChimu:
        'Chronological range refined to the Chimú horizon (900–1470 CE) following a documentary audit.',
      cultureLabel: 'Cultural attribution in the catalog',
      cultureReason: (title) =>
        `The original title (“${title}”) keeps a question mark of attribution at the museum.`,
      heightLabel: 'Height of the textile',
      heightReason: (dims) =>
        `The catalog only publishes the width (“${dims}”); the height is not in the open record.`,
      provenanceLabel: 'Provenance chain before the museum',
      provenanceReason:
        'Only the institutional entry or credit is recorded; the path from excavation to collection is not published.',
    },
  },
  related: {
    eyebrow: '[ KEEP EXPLORING ]',
    heading: 'Works in dialogue',
    all: 'View the full collection →',
  },
};

export const DETAIL_COPY = { es, en } as const;

export type { DetailCopy };

export function detailCopy(lang: AppLang): DetailCopy {
  return DETAIL_COPY[lang];
}
