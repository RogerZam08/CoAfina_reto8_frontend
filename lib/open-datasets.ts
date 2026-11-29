import type { AppLang } from './i18n';

/**
 * T-033 · Fuentes del reto y Portal de datos abiertos (trabajo de Jorge Ortega, 66dcbb1,
 * `lib/local-fallbacks.ts#OPEN_DATASETS_SPECS`). El estado dice qué se ve de verdad en esta
 * versión: lo evaluado o en integración no se presenta como integrado.
 */
export type DatasetStatus = 'integrada' | 'por-api' | 'en-integracion' | 'evaluada';

export interface OpenDatasetSource {
  id: 'rietberg' | 'cleveland' | 'birmingham' | 'mchap' | 'met' | 'lacma' | 'bern';
  name: string;
  status: DatasetStatus;
  channel: string;
  url: string;
  description: string;
  license: string;
  format: string;
  approx_size: string;
}

export const DATASET_STATUS_LABEL: Record<DatasetStatus, string> = {
  integrada: 'Integrada · muestra curada',
  'por-api': 'Integrada · vía API del proyecto',
  'en-integracion': 'En integración (backend)',
  evaluada: 'Evaluada · no integrada',
};

export const OPEN_DATASET_SOURCES: readonly OpenDatasetSource[] = [
  {
    id: 'rietberg',
    name: 'Museum Rietberg — Colección Anne-Marie y Caspar Reinhart',
    status: 'integrada',
    channel: 'Vía 3 · Wikidata + Wikimedia Commons',
    url: 'https://commons.wikimedia.org/wiki/Category:Donation_Anne-Marie_and_Caspar_Reinhart',
    description:
      'Colección donada en 2025 al Museum Rietberg (Zúrich) con fichas en alemán, QIDs en Wikidata y fotografías en Wikimedia Commons.',
    license: 'CC0 1.0 (dominio público)',
    format: 'Wikitext / MediaWiki API + Wikidata SPARQL / JSON',
    approx_size: '681 objetos en la colección (680 americanos tras excluir Inv. 2025.336 Kuba); 13 en la muestra curada, el resto llega por la API',
  },
  {
    id: 'cleveland',
    name: 'The Cleveland Museum of Art — Open Access (Art of the Americas)',
    status: 'integrada',
    channel: 'Vía 1 · API institucional propia',
    url: 'https://openaccess-api.clevelandart.org/api/artworks/?department=Art+of+the+Americas&has_image=1&cc0=1',
    description:
      'API JSON oficial Open Access del Cleveland Museum of Art con procedencia documentada, medidas métricas, citas permanentes e imágenes en alta resolución.',
    license: 'CC0 1.0 Universal',
    format: 'REST API JSON + JPEG/TIFF Open Access CDN',
    approx_size: 'Selección verificada CC0 (Art of the Americas); 6 en la muestra curada, el resto llega por la API',
  },
  {
    id: 'birmingham',
    name: 'Birmingham Museum of Art — Pre-Columbian Art en Commons',
    status: 'por-api',
    channel: 'Vía 2 · Solo Wikimedia Commons',
    url: 'https://commons.wikimedia.org/wiki/Category:Pre-Columbian_art_in_the_Birmingham_Museum_of_Art',
    description:
      'Acervo precolombino del Birmingham Museum of Art publicado en categorías de Wikimedia Commons con plantillas de museo. Llega desde la API del proyecto cuando está en línea.',
    license: 'CC BY 3.0 / CC0 (según ficha Commons)',
    format: 'MediaWiki API / extmetadata JSON + imágenes JPG',
    approx_size: 'Según la API del proyecto',
  },
  {
    id: 'mchap',
    name: 'Museo Chileno de Arte Precolombino — Colecciones en Commons',
    status: 'por-api',
    channel: 'Vía 2 · Solo Wikimedia Commons',
    url: 'https://commons.wikimedia.org/wiki/Category:Museo_Chileno_de_Arte_Precolombino',
    description:
      'Museo de Santiago de Chile con fotografía libre en Wikimedia Commons. Llega desde la API del proyecto: 15 fichas verificadas, con la autoría fotográfica de Commons como crédito. Fechas y número de inventario faltan en la mayoría y se muestran como ausentes.',
    license: 'CC BY-SA 3.0 / 4.0 (según ficha Commons)',
    format: 'MediaWiki API / extmetadata JSON + imágenes JPG',
    approx_size: '15 fichas (API del proyecto)',
  },
  {
    id: 'met',
    name: 'The Metropolitan Museum of Art — Open Access (The Met)',
    status: 'evaluada',
    channel: 'Evaluada · Anexo §1.1',
    url: 'https://github.com/metmuseum/openaccess',
    description:
      'Dataset abierto oficial del Met con más de 470.000 registros y API pública sin clave. Fuente preseleccionada en el Anexo del reto; su subconjunto precolombino (255 objetos en una versión anterior de Amatohtli) queda pendiente de integración.',
    license: 'CC0 1.0 (verificar isPublicDomain por objeto)',
    format: 'REST API JSON + CSV completo (MetObjects.csv)',
    approx_size: '470.000+ registros; subconjunto precolombino por integrar',
  },
  {
    id: 'lacma',
    name: 'LACMA — Los Angeles County Museum of Art',
    status: 'evaluada',
    channel: 'Evaluada · Anexo §1.1',
    url: 'https://unframed.lacma.org/2013/03/14/what-do-cats-have-to-do-with-it-welcome-to-our-new-collections-website/',
    description:
      'LACMA libera cerca de 20.000 imágenes en alta resolución de obras en dominio público. No ofrece API pública ni descarga masiva: cada imagen reutilizable lleva la marca «Public Domain High Resolution Image Available».',
    license: 'Dominio público solo en el subconjunto marcado (no es CC0 general)',
    format: 'Collections Online en web (sin API pública encontrada)',
    approx_size: '~20.000 imágenes libres de ~80.000 obras en línea',
  },
  {
    id: 'bern',
    name: 'Bernisches Historisches Museum (Berna)',
    status: 'evaluada',
    channel: 'Evaluada · no publicable como datos abiertos',
    url: 'https://www.bhm.ch/de',
    description:
      'Custodia unos 500.000 objetos, pero no se encontró programa de acceso abierto ni dataset descargable. Las fotos en Wikimedia Commons tienen licencia por archivo y deben confirmarse una por una.',
    license: 'Sin dataset abierto verificado; licencia por confirmar foto por foto',
    format: 'Sin publicación abierta encontrada (base interna MuseumPlus)',
    approx_size: '~500.000 objetos en total',
  },
];

/** T-053 · Etiqueta de estado en el idioma pedido (ES por defecto, idéntico al anterior). */
const DATASET_STATUS_LABEL_EN: Record<DatasetStatus, string> = {
  integrada: 'Integrated · curated sample',
  'por-api': 'Integrated · via project API',
  'en-integracion': 'Integrating (backend)',
  evaluada: 'Evaluated · not integrated',
};

export function datasetStatusLabel(status: DatasetStatus, lang: AppLang = 'es'): string {
  return (lang === 'en' ? DATASET_STATUS_LABEL_EN : DATASET_STATUS_LABEL)[status];
}

type DatasetText = Pick<OpenDatasetSource, 'name' | 'channel' | 'description' | 'license' | 'format' | 'approx_size'>;

/** Textos en inglés de cada fuente. El nombre de la institución es propio y no se traduce. */
const OPEN_DATASET_TEXT_EN: Record<OpenDatasetSource['id'], DatasetText> = {
  rietberg: {
    name: 'Museum Rietberg — Anne-Marie and Caspar Reinhart Collection',
    channel: 'Pathway 3 · Wikidata + Wikimedia Commons',
    description:
      'Collection donated in 2025 to the Museum Rietberg (Zurich), with German-language records, Wikidata QIDs and photographs on Wikimedia Commons.',
    license: 'CC0 1.0 (public domain)',
    format: 'Wikitext / MediaWiki API + Wikidata SPARQL / JSON',
    approx_size: '681 objects in the collection (680 American after excluding Inv. 2025.336 Kuba); 13 in the curated sample, the rest arrive through the API',
  },
  cleveland: {
    name: 'The Cleveland Museum of Art — Open Access (Art of the Americas)',
    channel: 'Pathway 1 · Institution\'s own API',
    description:
      'Official Open Access JSON API of the Cleveland Museum of Art, with documented provenance, metric measurements, permanent citations and high-resolution images.',
    license: 'CC0 1.0 Universal',
    format: 'REST API JSON + JPEG/TIFF Open Access CDN',
    approx_size: 'Verified CC0 selection (Art of the Americas); 6 in the curated sample, the rest arrive through the API',
  },
  birmingham: {
    name: 'Birmingham Museum of Art — Pre-Columbian Art on Commons',
    channel: 'Pathway 2 · Wikimedia Commons only',
    description:
      'Pre-Columbian holdings of the Birmingham Museum of Art, published in Wikimedia Commons categories with museum templates. They arrive from the project API when it is online.',
    license: 'CC BY 3.0 / CC0 (per Commons record)',
    format: 'MediaWiki API / extmetadata JSON + JPG images',
    approx_size: 'Depends on the project API',
  },
  mchap: {
    name: 'Museo Chileno de Arte Precolombino — Collections on Commons',
    channel: 'Pathway 2 · Wikimedia Commons only',
    description:
      'Museum in Santiago, Chile, with free photography on Wikimedia Commons. It arrives from the project API: 15 verified records, credited to the Commons photographer. Dates and inventory numbers are missing in most and are shown as absent.',
    license: 'CC BY-SA 3.0 / 4.0 (per Commons record)',
    format: 'MediaWiki API / extmetadata JSON + JPG images',
    approx_size: '15 records (project API)',
  },
  met: {
    name: 'The Metropolitan Museum of Art — Open Access (The Met)',
    channel: 'Evaluated · Annex §1.1',
    description:
      'Official open dataset of the Met with more than 470,000 records and a public API that needs no key. Pre-selected in the challenge Annex; its pre-Columbian subset (255 objects in an earlier version of Amatohtli) is still to be integrated.',
    license: 'CC0 1.0 (check isPublicDomain per object)',
    format: 'REST API JSON + full CSV (MetObjects.csv)',
    approx_size: '470,000+ records; pre-Columbian subset to be integrated',
  },
  lacma: {
    name: 'LACMA — Los Angeles County Museum of Art',
    channel: 'Evaluated · Annex §1.1',
    description:
      'LACMA releases about 20,000 high-resolution images of public domain works. It offers no public API or bulk download: each reusable image carries the label "Public Domain High Resolution Image Available".',
    license: 'Public domain only in the labeled subset (not general CC0)',
    format: 'Collections Online on the web (no public API found)',
    approx_size: '~20,000 free images out of ~80,000 works online',
  },
  bern: {
    name: 'Bernisches Historisches Museum (Bern)',
    channel: 'Evaluated · cannot be published as open data',
    description:
      'Holds about 500,000 objects, but no open access program or downloadable dataset was found. Photos on Wikimedia Commons are licensed file by file and must be confirmed one at a time.',
    license: 'No verified open dataset; license to be confirmed photo by photo',
    format: 'No open publication found (internal MuseumPlus database)',
    approx_size: '~500,000 objects in total',
  },
};

/** Fuentes con sus textos en el idioma pedido. ES devuelve la lista original sin cambios. */
export function openDatasetSources(lang: AppLang = 'es'): readonly OpenDatasetSource[] {
  if (lang !== 'en') return OPEN_DATASET_SOURCES;
  return OPEN_DATASET_SOURCES.map((src) => ({ ...src, ...OPEN_DATASET_TEXT_EN[src.id] }));
}
