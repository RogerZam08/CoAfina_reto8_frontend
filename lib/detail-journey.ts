import { dimensionsLang, provenanceLang } from './copy-detail-data';
import type { ArtworkObject } from './schema';
import { hasInventory } from './attribution';
import type { AppLang } from './i18n';
import {
  detailCopy,
  inventoryAbsentLang,
  inventoryClauseLang,
  inventoryTagLang,
  licenseStatementLang,
} from './copy-detail';
import {
  translateCountry,
  translateCulture,
  translateEraName,
  translateEraSuffix,
  translateMaterial,
  translateObjectType,
  translatePlace,
  translateCultureRegion,
} from './i18n-data';

export interface DetailJourneyProgress {
  /** Strictly monotonic linear progress (0..1) for SVG pathLength */
  pathLength: number;
  /** Active chapter index (0..3): Origen -> Viaje -> Museo -> Hoy */
  activeStep: 0 | 1 | 2 | 3;
}

export interface DetailJourneyChapter {
  index: 0 | 1 | 2 | 3;
  code: string;
  label: string;
  heading: string;
  /** First-person factual line derived strictly from data/objects.json (Idea #2) */
  firstPersonLine: string;
  meta: string;
}

export interface TransparentCardField {
  label: string;
  value: string;
}

export interface TransparentRedaction {
  label: string;
  stamp: 'SIN REGISTRO' | 'CORREGIDO' | 'INCOMPLETO';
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

/**
 * Fix 4 (v7): Computes strictly monotonic pathLength and active chapter step (0..3)
 * from the journey section's scroll progress (`0..1`).
 * Never hardcoded to 3; zero spring overshoot.
 */
export function computeDetailJourneyState(rawProgress: number): DetailJourneyProgress {
  const pathLength = clamp01(rawProgress);
  const rawStep = Math.floor(pathLength * 4);
  const activeStep = Math.min(3, Math.max(0, rawStep)) as 0 | 1 | 2 | 3;
  return { pathLength, activeStep };
}

/**
 * Idea #2 (v7): First-person factual 4-chapter journey lines built strictly
 * from verified fields in data/objects.json — zero invented narrative.
 * T-053: `lang` opcional (ES por defecto). En EN solo se traduce vocabulario controlado
 * (región, país, época, material, sufijo a. C./d. C.); los datos de museo van tal cual.
 */
export function buildFirstPersonDetailChapters(
  obj: ArtworkObject,
  lang: AppLang = 'es'
): DetailJourneyChapter[] {
  const c = detailCopy(lang).chapters;
  const prov = obj.provenance ?? [];
  const firstProv = prov[0];
  const lastProv = prov[prov.length - 1];

  const region = translateCultureRegion(obj.region, lang);
  const place = translatePlace(obj.place_of_origin, lang);
  const country = translateCountry(obj.museum.country, lang);
  const date = translateEraSuffix(obj.date_label, lang);
  const clause = inventoryClauseLang(obj, lang);
  const statement = licenseStatementLang(obj, lang);

  const viajeLine = firstProv
    ? c.travelLineProv(provenanceLang(firstProv.event, lang), provenanceLang(translateEraSuffix(firstProv.period, lang), lang), country)
    : c.travelLineNoProv(region, country);

  const museoLine = lastProv
    ? c.museumLineProv(obj.museum.name, provenanceLang(translateEraSuffix(lastProv.period, lang), lang), clause)
    : c.museumLineNoProv(obj.museum.name, clause);

  const hoyLine = obj.wikidata_qid
    ? c.todayLineQid(statement, obj.wikidata_qid)
    : c.todayLineNoQid(statement);

  return [
    {
      index: 0,
      code: '01',
      label: c.labels[0],
      heading: place,
      firstPersonLine: c.originLine(place, translateCulture(obj.culture, lang), date),
      meta: `${region} · ${translateEraName(obj.era, lang)}`,
    },
    {
      index: 1,
      code: '02',
      label: c.labels[1],
      heading: `${region} → ${country}`,
      firstPersonLine: viajeLine,
      meta: `${translateMaterial(obj.material, lang)} · ${dimensionsLang(obj.dimensions, lang)}`,
    },
    {
      index: 2,
      code: '03',
      label: c.labels[2],
      heading: obj.museum.name,
      firstPersonLine: museoLine,
      meta: inventoryTagLang(obj, lang),
    },
    {
      index: 3,
      code: '04',
      label: c.labels[3],
      heading: c.todayHeading(obj.license),
      firstPersonLine: hoyLine,
      meta: obj.wikidata_qid ? c.wikidata(obj.wikidata_qid) : c.noQid,
    },
  ];
}

const DATE_CORRECTED_IDS = new Set([
  'rietberg-2025-614',
  'rietberg-2025-616',
  'rietberg-2025-424',
]);

/**
 * Idea #4 (v7): Builds front (known verified facts) & back (redacted gaps)
 * for the interactive "Ficha transparente" flip card strictly from data/objects.json.
 * T-053: `lang` opcional. `stamp` conserva su clave semántica en español (la lógica y los
 * tests la usan); el rótulo visible sale de `detailCopy(lang).card.stamps[stamp]`.
 */
export function buildTransparentCardData(
  obj: ArtworkObject,
  lang: AppLang = 'es'
): TransparentCardData {
  const k = detailCopy(lang).card;
  const r = k.redactions;
  const known: TransparentCardField[] = [
    { label: k.fields.titleEs, value: obj.title_es },
    {
      label: k.fields.titleOriginal(obj.title_original_lang.toUpperCase()),
      value: obj.title_original,
    },
    {
      label: k.fields.cultureRegion,
      value: `${translateCulture(obj.culture, lang)} · ${translateCultureRegion(obj.region, lang)}`,
    },
    { label: k.fields.dating, value: translateEraSuffix(obj.date_label, lang) },
    {
      label: k.fields.materialSupport,
      value: `${translateMaterial(obj.material, lang)} (${translateObjectType(obj.object_type, lang)})`,
    },
    { label: k.fields.dimensions, value: dimensionsLang(obj.dimensions, lang) },
    {
      label: k.fields.museumInventory,
      value: `${obj.museum.name} · ${hasInventory(obj) ? obj.inventory_number : inventoryAbsentLang(lang)}`,
    },
    { label: k.fields.license, value: obj.license },
  ];

  const redactions: TransparentRedaction[] = [
    {
      label: r.coordinatesLabel,
      stamp: 'SIN REGISTRO',
      reason: r.coordinatesReason,
    },
  ];

  if (!obj.wikidata_qid) {
    redactions.push({
      label: r.qidLabel,
      stamp: 'SIN REGISTRO',
      reason: r.qidReason(obj.museum.name, hasInventory(obj) ? obj.inventory_number : null),
    });
  }

  if (DATE_CORRECTED_IDS.has(obj.id)) {
    redactions.push({
      label: r.datingLabel,
      stamp: 'CORREGIDO',
      reason: obj.culture === 'Valdivia' ? r.datingValdivia : r.datingChimu,
    });
  }

  if (obj.title_original.includes('?')) {
    redactions.push({
      label: r.cultureLabel,
      stamp: 'INCOMPLETO',
      reason: r.cultureReason(obj.title_original),
    });
  }

  if (obj.id === 'rietberg-2025-1172' || /de ancho$/i.test(obj.dimensions)) {
    redactions.push({
      label: r.heightLabel,
      stamp: 'INCOMPLETO',
      reason: r.heightReason(dimensionsLang(obj.dimensions, lang)),
    });
  }

  if ((obj.provenance ?? []).length < 2) {
    redactions.push({
      label: r.provenanceLabel,
      stamp: 'SIN REGISTRO',
      reason: r.provenanceReason,
    });
  }

  return { known, redactions };
}
