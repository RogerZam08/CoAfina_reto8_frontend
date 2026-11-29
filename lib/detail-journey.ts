import { hasRealDimensions, type ArtworkObject } from './schema';

export interface DetailJourneyProgress {
  pathLength: number;
  activeStep: 0 | 1 | 2 | 3;
}

export interface DetailJourneyChapter {
  index: 0 | 1 | 2 | 3;
  code: string;
  label: string;
  heading: string;
  firstPersonLine: string;
  meta: string;
}

export interface TransparentCardField {
  label: string;
  value: string;
}

export type TransparentStamp = 'SIN REGISTRO' | 'CORREGIDO' | 'INCOMPLETO';

export interface TransparentRedaction {
  label: string;
  stamp: TransparentStamp;
  reason: string;
}

export interface TransparentCardData {
  known: TransparentCardField[];
  redactions: TransparentRedaction[];
}

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

export function computeDetailJourneyState(rawProgress: number): DetailJourneyProgress {
  const pathLength = clamp01(rawProgress);
  const rawStep = Math.floor(pathLength * 4);
  const activeStep = Math.min(3, Math.max(0, rawStep)) as 0 | 1 | 2 | 3;
  return { pathLength, activeStep };
}

/**
 * First-person factual 4-chapter journey derived exclusively from verified artwork metadata
 * across all four participating museums (zero fabricated narrative).
 */
export function buildFirstPersonDetailChapters(
  obj: ArtworkObject,
  lang: 'es' | 'en' = 'es'
): DetailJourneyChapter[] {
  const prov = obj.provenance ?? [];
  const firstProv = prov[0];
  const lastProv = prov[prov.length - 1];
  const isEn = lang === 'en';
  const dimText = hasRealDimensions(obj.dimensions)
    ? obj.dimensions
    : isEn
      ? 'Dimensions not published'
      : 'Medidas no publicadas';

  if (isEn) {
    const viajeLine = firstProv
      ? `My documented trail begins at «${firstProv.event}» (${firstProv.period}) toward ${obj.museum.country}.`
      : `I traveled from ${obj.region} to ${obj.museum.country} with no published excavation chain.`;
    const museoLine = lastProv
      ? `Entered ${obj.museum.name} (${lastProv.period}) under inventory ${obj.inventory_number}.`
      : `Cared for at ${obj.museum.name} under inventory number ${obj.inventory_number}.`;
    const hoyLine = obj.wikidata_qid
      ? `Circulating today under open license (${obj.license}) with Wikidata ${obj.wikidata_qid} and a permanent link.`
      : `Circulating today under open license (${obj.license}) with an open catalog record; Wikidata QID still pending.`;

    return [
      {
        index: 0,
        code: '01',
        label: 'Origin',
        heading: obj.place_of_origin,
        firstPersonLine: `Created in ${obj.place_of_origin} (${obj.culture}), ${obj.date_label}.`,
        meta: `${obj.region} · ${obj.era}`,
      },
      {
        index: 1,
        code: '02',
        label: 'Journey',
        heading: `${obj.region} → ${obj.museum.country}`,
        firstPersonLine: viajeLine,
        meta: `${obj.material} · ${dimText}`,
      },
      {
        index: 2,
        code: '03',
        label: 'Museum',
        heading: obj.museum.name,
        firstPersonLine: museoLine,
        meta: `Inv. ${obj.inventory_number}`,
      },
      {
        index: 3,
        code: '04',
        label: 'Today',
        heading: `Digital repatriation · ${obj.license}`,
        firstPersonLine: hoyLine,
        meta: obj.wikidata_qid ? `Wikidata ${obj.wikidata_qid}` : 'Wikidata QID pending',
      },
    ];
  }

  const viajeLine = firstProv
    ? `Mi rastro documental parte de «${firstProv.event}» (${firstProv.period}) rumbo a ${obj.museum.country}.`
    : `Crucé desde ${obj.region} hasta ${obj.museum.country} sin registro publicado de excavación.`;

  const museoLine = lastProv
    ? `Ingresé al catálogo de ${obj.museum.name} (${lastProv.period}) con inventario ${obj.inventory_number}.`
    : `Me conservo en ${obj.museum.name} bajo el número de inventario ${obj.inventory_number}.`;

  const hoyLine = obj.wikidata_qid
    ? `Hoy circulo en acceso abierto (${obj.license}) con identificador ${obj.wikidata_qid} y catálogo permanente.`
    : `Hoy circulo en acceso abierto (${obj.license}) con catálogo verificable; aún falta vincular mi Wikidata QID.`;

  return [
    {
      index: 0,
      code: '01',
      label: 'Origen',
      heading: obj.place_of_origin,
      firstPersonLine: `Nací en ${obj.place_of_origin} (${obj.culture}), ${obj.date_label}.`,
      meta: `${obj.region} · ${obj.era}`,
    },
    {
      index: 1,
      code: '02',
      label: 'Viaje',
      heading: `${obj.region} → ${obj.museum.country}`,
      firstPersonLine: viajeLine,
      meta: `${obj.material} · ${dimText}`,
    },
    {
      index: 2,
      code: '03',
      label: 'Museo',
      heading: obj.museum.name,
      firstPersonLine: museoLine,
      meta: `Inv. ${obj.inventory_number}`,
    },
    {
      index: 3,
      code: '04',
      label: 'Hoy',
      heading: `Repatriación digital · ${obj.license}`,
      firstPersonLine: hoyLine,
      meta: obj.wikidata_qid ? `Wikidata ${obj.wikidata_qid}` : 'Sin Wikidata QID aún',
    },
  ];
}

const DATE_CORRECTED_IDS = new Set([
  'rietberg-2025-614',
  'rietberg-2025-616',
  'rietberg-2025-424',
]);

/**
 * Builds both the verified front face (`known`) and honest documentation stamps (`redactions`)
 * for the reversible Ficha Transparente panel.
 */
export function buildTransparentCardData(
  obj: ArtworkObject,
  lang: 'es' | 'en' = 'es'
): TransparentCardData {
  const isEn = lang === 'en';
  const originalTitle = obj.title_original ?? '';
  const hasRealDim = hasRealDimensions(obj.dimensions);

  const known: TransparentCardField[] = [
    { label: isEn ? 'Active title' : 'Título armonizado', value: obj.title_es },
    ...(originalTitle
      ? [
          {
            label: isEn
              ? `Original title (${obj.title_original_lang.toUpperCase()})`
              : `Título original (${obj.title_original_lang.toUpperCase()})`,
            value: originalTitle,
          },
        ]
      : []),
    {
      label: isEn ? 'Culture & region' : 'Cultura y región',
      value: `${obj.culture} · ${obj.region}`,
    },
    { label: isEn ? 'Verified dating' : 'Datación verificada', value: obj.date_label },
    {
      label: isEn ? 'Material & type' : 'Material y soporte',
      value: `${obj.material} (${obj.object_type})`,
    },
    {
      label: isEn ? 'Dimensions' : 'Dimensiones',
      value: hasRealDim
        ? obj.dimensions
        : isEn
          ? 'Not published in open record'
          : 'No publicadas en el registro abierto',
    },
    {
      label: isEn ? 'Museum & inventory' : 'Museo e inventario',
      value: `${obj.museum.name} · ${obj.inventory_number}`,
    },
    { label: isEn ? 'Open license' : 'Licencia abierta', value: obj.license },
  ];

  const redactions: TransparentRedaction[] = [
    {
      label: isEn ? 'Exact excavation coordinates' : 'Coordenadas exactas de excavación',
      stamp: 'SIN REGISTRO',
      reason: isEn
        ? 'Deliberately withheld in open sources to prevent looting; only cultural region or museum centroid is published.'
        : 'Omitidas deliberadamente en fuentes abiertas para evitar saqueo; se publica únicamente la región cultural o centroide de referencia.',
    },
  ];

  if (!obj.wikidata_qid) {
    redactions.push({
      label: isEn ? 'Wikidata persistent ID (QID)' : 'Identificador Wikidata (QID)',
      stamp: 'SIN REGISTRO',
      reason: isEn
        ? `Not yet linked in Wikidata for ${obj.museum.name} (inv. ${obj.inventory_number}).`
        : `Aún no vinculado en Wikidata para ${obj.museum.name} (inv. ${obj.inventory_number}).`,
    });
  }

  if (DATE_CORRECTED_IDS.has(obj.id)) {
    redactions.push({
      label: isEn ? 'Source chronology normalization' : 'Datación en fuente original',
      stamp: 'CORREGIDO',
      reason:
        obj.culture === 'Valdivia'
          ? isEn
            ? 'Source record lacked a minus sign (BCE) and projected the piece into the 21st century; restored to c. 2300–2000 BCE.'
            : 'El registro original omitía el signo negativo (a. C.) y la proyectaba al siglo XXI; corregida a c. 2300–2000 a. C.'
          : isEn
            ? 'Chronological bracket normalized to the Chimú horizon (900–1470 CE) following source audit.'
            : 'Horquilla cronológica depurada al horizonte Chimú (900–1470 d. C.) según auditoría documental.',
    });
  }

  if (originalTitle.includes('?')) {
    redactions.push({
      label: isEn ? 'Catalog cultural attribution' : 'Filiación cultural en catálogo',
      stamp: 'INCOMPLETO',
      reason: isEn
        ? `Original title («${originalTitle}») retains an attribution question mark in the museum record.`
        : `El título original («${originalTitle}») mantiene interrogación de atribución en el museo.`,
    });
  }

  if (!hasRealDim) {
    redactions.push({
      label: isEn ? 'Metric measurements' : 'Medidas métricas',
      stamp: 'INCOMPLETO',
      reason: isEn
        ? 'The custodial institution has not published complete metric dimensions in the open feed.'
        : 'La institución custodia no ha publicado dimensiones métricas completas en el flujo abierto.',
    });
  } else if (obj.id === 'rietberg-2025-1172' || /de ancho$/i.test(obj.dimensions ?? '')) {
    redactions.push({
      label: isEn ? 'Textile height' : 'Altura del textil',
      stamp: 'INCOMPLETO',
      reason: isEn
        ? `Catalog only reports width («${obj.dimensions}»); full height is missing in open data.`
        : `El catálogo solo publica el ancho («${obj.dimensions}»); la altura no figura en el registro abierto.`,
    });
  }

  if (obj.title_original_lang === 'de' && originalTitle && originalTitle !== obj.title_es) {
    redactions.push({
      label: isEn ? 'German catalog title normalization' : 'Traducción curatorial desde alemán',
      stamp: 'CORREGIDO',
      reason: isEn
        ? `Original German catalog entry («${originalTitle}») is harmonized while preserving source terminology.`
        : `El registro original en alemán («${originalTitle}») se traduce al español conservando el título original visible.`,
    });
  }

  if ((obj.provenance ?? []).length < 2) {
    redactions.push({
      label: isEn ? 'Pre-museum provenance chain' : 'Cadena de procedencia previa al museo',
      stamp: 'SIN REGISTRO',
      reason: isEn
        ? 'Only custodial intake or credit line is published; pre-collection trajectory is undocumented.'
        : 'Solo consta el ingreso o crédito institucional; no se publica el recorrido previo entre excavación y colección.',
    });
  }

  return { known, redactions };
}
