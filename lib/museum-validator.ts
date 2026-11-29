import type { AppLang } from './i18n';
import { safeExternalUrl } from './url-safety';

export type ValidationTier = 'Bronce' | 'Plata' | 'Oro';

/** Nivel mostrado al lector: «Oro/Plata/Bronce» en ES, «Gold/Silver/Bronze» en EN. El valor interno no cambia. */
export function validationTierLabel(tier: ValidationTier, lang: AppLang = 'es'): string {
  if (lang !== 'en') return tier;
  return tier === 'Oro' ? 'Gold' : tier === 'Plata' ? 'Silver' : 'Bronze';
}

export interface PillarEvaluation {
  id: 'identification' | 'chronology' | 'geography' | 'media_license' | 'multilingual';
  labelEs: string;
  labelEn: string;
  score: number;
  passedCount: number;
  totalCount: number;
  gapSummary: string;
}

export interface ValidationReport {
  totalRecords: number;
  score: number;
  tier: ValidationTier;
  pillars: PillarEvaluation[];
  warnings: string[];
  harmonizedRecords: Record<string, unknown>[];
}

export const SAMPLE_MUSEUM_CSV = `inventory_number,title,title_original,title_original_lang,culture,region,place_of_origin,date_start,date_end,material,dimensions,license,source_url,image_url,wikidata_qid
MCHAP-0102,"Clava insignia mapuche","Clava mapuche",es,"Mapuche","Andes","Araucanía, Chile",1000,1500,"Piedra pulida","Alt. 28 cm","CC BY 4.0","https://commons.wikimedia.org/wiki/File:Museo_Chileno_de_Arte_Precolombino_-_Clava.jpg","https://upload.wikimedia.org/wikipedia/commons/6/64/Example_MCHAP_Clava.jpg",""
MCHAP-0208,"Jarro pato Diaguita","Jarro pato Diaguita",es,"Diaguita","Andes","Valles transversales, Chile",1200,1470,"Cerámica pintada","Alt. 19 cm","CC BY 4.0","https://commons.wikimedia.org/wiki/File:Jarro_pato_Diaguita.jpg","https://upload.wikimedia.org/wikipedia/commons/a/a1/Example_Diaguita.jpg","Q5927082"
MCHAP-0315,"Figura femenina temprana","","","","","","","" ,"Cerámica","","","" ,"",""`;

export const SAMPLE_MUSEUM_JSON = JSON.stringify(
  [
    {
      inventory_number: 'MCHAP-0412',
      title_es: 'Chemamüll (escultura funeraria mapuche)',
      title_original: 'Chemamüll',
      title_original_lang: 'es',
      culture: 'Mapuche',
      region: 'Andes',
      place_of_origin: 'Centro-sur de Chile',
      date_start: 1400,
      date_end: 1600,
      material: 'Madera tallada (roble)',
      dimensions: 'Alt. 210 cm',
      license: 'CC BY 4.0',
      source_url: 'https://commons.wikimedia.org/wiki/Category:Museo_Chileno_de_Arte_Precolombino',
      image_thumb_400: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/34/Chemamull.jpg/500px-Chemamull.jpg',
      wikidata_qid: 'Q5090427',
    },
    {
      inventory_number: 'MCHAP-0501',
      title_es: 'Urna funeraria temprana sin fecha numérica',
      culture: 'Diaguita',
      region: 'Andes',
      material: 'Cerámica',
      license: 'CC0',
      source_url: 'https://commons.wikimedia.org/wiki/Category:Museo_Chileno_de_Arte_Precolombino',
      image_thumb_400: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/45/Diaguita_urn.jpg/500px-Diaguita_urn.jpg',
    },
  ],
  null,
  2
);

const VALIDATOR_MSG = {
  es: {
    tooLarge: 'El archivo o texto supera el límite seguro de 2 MB en navegador.',
    badShape: 'El JSON debe ser un arreglo de objetos o contener `items` / `artworks`.',
    tooMany: (max: number) => `El validador admite hasta ${max} obras por lote.`,
    badJson: 'JSON inválido: verifica llaves y comillas.',
    badCsv: 'El CSV necesita una fila de encabezados y al menos una obra.',
    missingId: (row: string) => `${row}: falta inventory_number, title o source_url con http(s)://.`,
    noId: 'sin ID',
    inverted: (row: string, id: string, a: number, b: number) =>
      `${row} (${id}): date_start (${a}) > date_end (${b}); posible error de signo a. C.`,
    noLicense: (row: string, id: string) => `${row} (${id}): declara una licencia abierta (CC0 / CC BY).`,
    complete: 'Completo',
    gapId: (n: number) => `${n} sin ID/título/URL`,
    gapChrono: (n: number) => `${n} sin fecha válida`,
    gapGeo: (n: number) => `${n} sin cultura/región`,
    gapMedia: (n: number) => `${n} incompletas en media/licencia`,
    gapMulti: (n: number) => `${n} sin título original ni QID`,
  },
  en: {
    tooLarge: 'The file or text exceeds the safe 2 MB browser limit.',
    badShape: 'The JSON must be an array of objects or contain `items` / `artworks`.',
    tooMany: (max: number) => `The validator accepts up to ${max} works per batch.`,
    badJson: 'Invalid JSON: check braces and quotation marks.',
    badCsv: 'The CSV needs a header row and at least one work.',
    missingId: (row: string) => `${row}: inventory_number, title or source_url with http(s):// is missing.`,
    noId: 'no ID',
    inverted: (row: string, id: string, a: number, b: number) =>
      `${row} (${id}): date_start (${a}) > date_end (${b}); possible BCE sign error.`,
    noLicense: (row: string, id: string) => `${row} (${id}): declare an open license (CC0 / CC BY).`,
    complete: 'Complete',
    gapId: (n: number) => `${n} missing ID/title/URL`,
    gapChrono: (n: number) => `${n} without a valid date`,
    gapGeo: (n: number) => `${n} missing culture/region`,
    gapMedia: (n: number) => `${n} incomplete in media/license`,
    gapMulti: (n: number) => `${n} without original title or QID`,
  },
} as const;

const MAX_VALIDATOR_INPUT_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_VALIDATOR_RECORDS = 5000;
const BLOCKED_HEADER_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Pure RFC-4180 CSV parser supporting quoted commas, escaped quotes (`""`), and CRLF/LF newlines.
 */
export function parseCsvRfc4180(raw: string): Record<string, string>[] {
  const text = raw.replace(/^\uFEFF/, '').trim();
  if (!text) return [];

  const rows: string[][] = [];
  let currentRow: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(field.trim());
      field = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') i += 1;
      currentRow.push(field.trim());
      if (currentRow.some((cell) => cell !== '')) rows.push(currentRow);
      currentRow = [];
      field = '';
    } else if (ch === '\n') {
      currentRow.push(field.trim());
      if (currentRow.some((cell) => cell !== '')) rows.push(currentRow);
      currentRow = [];
      field = '';
    } else {
      field += ch;
    }
  }

  currentRow.push(field.trim());
  if (currentRow.some((cell) => cell !== '')) rows.push(currentRow);

  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim().toLowerCase());
  return rows.slice(1).map((cols) => {
    const record = Object.create(null) as Record<string, string>;
    for (let j = 0; j < headers.length; j += 1) {
      const key = headers[j];
      if (!key || BLOCKED_HEADER_KEYS.has(key)) continue;
      record[key] = (cols[j] ?? '').trim();
    }
    return record;
  });
}

function sanitizeParsedRecord(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const src = raw as Record<string, unknown>;
  const safe = Object.create(null) as Record<string, unknown>;
  for (const key of Object.keys(src)) {
    const cleanKey = key.trim();
    if (!cleanKey || BLOCKED_HEADER_KEYS.has(cleanKey)) continue;
    safe[cleanKey] = src[key];
  }
  return safe;
}

function parseInputRecords(rawText: string, lang: AppLang): { records: Record<string, unknown>[]; parseError: string | null } {
  const m = VALIDATOR_MSG[lang];
  if (rawText.length > MAX_VALIDATOR_INPUT_BYTES) {
    return {
      records: [],
      parseError: m.tooLarge,
    };
  }
  const trimmed = rawText.trim();
  if (!trimmed) return { records: [], parseError: null };

  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      const list = Array.isArray(parsed)
        ? parsed
        : parsed && typeof parsed === 'object' && Array.isArray((parsed as { items?: unknown[] }).items)
          ? (parsed as { items: unknown[] }).items
          : parsed && typeof parsed === 'object' && Array.isArray((parsed as { artworks?: unknown[] }).artworks)
            ? (parsed as { artworks: unknown[] }).artworks
            : null;
      if (!list) {
        return {
          records: [],
          parseError: m.badShape,
        };
      }
      if (list.length > MAX_VALIDATOR_RECORDS) {
        return {
          records: [],
          parseError: m.tooMany(MAX_VALIDATOR_RECORDS),
        };
      }
      return {
        records: list
          .map(sanitizeParsedRecord)
          .filter((rec): rec is Record<string, unknown> => rec !== null),
        parseError: null,
      };
    } catch {
      return { records: [], parseError: m.badJson };
    }
  }

  const csvRows = parseCsvRfc4180(trimmed);
  if (csvRows.length === 0) {
    return { records: [], parseError: m.badCsv };
  }
  if (csvRows.length > MAX_VALIDATOR_RECORDS) {
    return {
      records: [],
      parseError: m.tooMany(MAX_VALIDATOR_RECORDS),
    };
  }
  return { records: csvRows, parseError: null };
}

function pickStr(rec: Record<string, unknown>, keys: readonly string[]): string {
  for (const key of keys) {
    const v = rec[key];
    if (typeof v === 'string' && v.trim()) return v.trim();
    if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  }
  return '';
}

function parseIntOrNull(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return Math.trunc(v);
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v.trim());
    if (Number.isFinite(n)) return Math.trunc(n);
  }
  return null;
}

export function evaluateMuseumCollectionInput(rawText: string, lang: AppLang = 'es'): {
  report: ValidationReport | null;
  error: string | null;
} {
  const { records, parseError } = parseInputRecords(rawText, lang);
  const m = VALIDATOR_MSG[lang];
  if (parseError) return { report: null, error: parseError };
  if (records.length === 0) return { report: null, error: null };

  let idHits = 0;
  let chronoHits = 0;
  let geoHits = 0;
  let mediaHits = 0;
  let multiHits = 0;

  const warnings: string[] = [];
  const harmonizedRecords: Record<string, unknown>[] = [];

  const currentYear = new Date().getFullYear();

  for (let i = 0; i < records.length; i += 1) {
    const rec = records[i];
    const rowLabel = `#${i + 1}`;

    const inv = pickStr(rec, ['inventory_number', 'inventario', 'accession_number', 'inv']);
    const title = pickStr(rec, ['title_es', 'title', 'titulo', 'nombre']);
    const sourceUrl = safeExternalUrl(pickStr(rec, ['source_url', 'catalog_url', 'url', 'permalink']));
    const dateStart = parseIntOrNull(rec.date_start ?? rec.anio_inicio);
    const dateEnd = parseIntOrNull(rec.date_end ?? rec.anio_fin);
    const culture = pickStr(rec, ['culture', 'cultura']);
    const region = pickStr(rec, ['region', 'area']);
    const place = pickStr(rec, ['place_of_origin', 'procedencia', 'origin', 'pais']);
    const imageUrl = safeExternalUrl(pickStr(rec, ['image_thumb_400', 'image_full', 'image_url', 'thumb_url', 'imagen']));
    const license = pickStr(rec, ['license', 'licencia']);
    const material = pickStr(rec, ['material', 'medium', 'tecnica']);
    const titleOrig = pickStr(rec, ['title_original', 'titulo_original']);
    const qid = pickStr(rec, ['wikidata_qid', 'qid']);

    const idOk = Boolean(inv && title && sourceUrl);
    if (idOk) idHits += 1;
    else warnings.push(m.missingId(rowLabel));

    const chronoValid =
      dateStart !== null &&
      (dateEnd === null || dateStart <= dateEnd) &&
      dateStart >= -10000 &&
      (dateEnd ?? dateStart) <= currentYear;
    if (dateStart !== null && dateEnd !== null && dateStart > dateEnd) {
      warnings.push(m.inverted(rowLabel, inv || title || m.noId, dateStart, dateEnd));
    }
    if (chronoValid) chronoHits += 1;

    const geoOk = Boolean(culture && (region || place));
    if (geoOk) geoHits += 1;

    const mediaOk = Boolean(imageUrl && license && material);
    if (mediaOk) mediaHits += 1;
    else if (!license) warnings.push(m.noLicense(rowLabel, inv || title || m.noId));

    const multiOk = Boolean(titleOrig || qid);
    if (multiOk) multiHits += 1;

    harmonizedRecords.push({
      inventory_number: inv || `DRAFT-${i + 1}`,
      title_es: title || 'Obra sin título',
      title_original: titleOrig || null,
      title_original_lang: pickStr(rec, ['title_original_lang']) || 'es',
      culture: culture || 'Cultura sin atribución',
      region: region || 'Región por definir',
      place_of_origin: place || 'Origen sin especificar',
      date_start: dateStart,
      date_end: dateEnd ?? dateStart,
      material: material || 'Material sin especificar',
      dimensions: pickStr(rec, ['dimensions', 'dimensiones']) || null,
      license: license || 'Por confirmar',
      source_url: sourceUrl,
      image_thumb_400: imageUrl,
      wikidata_qid: qid || null,
    });
  }

  const total = records.length;
  const pct = (hits: number) => Math.round((hits / total) * 100);

  const pillars: PillarEvaluation[] = [
    {
      id: 'identification',
      labelEs: '1. Identificación y enlace permanente',
      labelEn: '1. Inventory & permanent catalog URL',
      score: pct(idHits),
      passedCount: idHits,
      totalCount: total,
      gapSummary: idHits === total ? m.complete : m.gapId(total - idHits),
    },
    {
      id: 'chronology',
      labelEs: '2. Cronología con enteros con signo',
      labelEn: '2. Signed integer chronology',
      score: pct(chronoHits),
      passedCount: chronoHits,
      totalCount: total,
      gapSummary: chronoHits === total ? m.complete : m.gapChrono(total - chronoHits),
    },
    {
      id: 'geography',
      labelEs: '3. Cultura y geografía honesta',
      labelEn: '3. Culture & honest provenance',
      score: pct(geoHits),
      passedCount: geoHits,
      totalCount: total,
      gapSummary: geoHits === total ? m.complete : m.gapGeo(total - geoHits),
    },
    {
      id: 'media_license',
      labelEs: '4. Fotografía abierta, licencia y material',
      labelEn: '4. Open imagery, license & material',
      score: pct(mediaHits),
      passedCount: mediaHits,
      totalCount: total,
      gapSummary: mediaHits === total ? m.complete : m.gapMedia(total - mediaHits),
    },
    {
      id: 'multilingual',
      labelEs: '5. Multilingüismo y Wikidata QID',
      labelEn: '5. Original title & Wikidata QID',
      score: pct(multiHits),
      passedCount: multiHits,
      totalCount: total,
      gapSummary: multiHits === total ? m.complete : m.gapMulti(total - multiHits),
    },
  ];

  const overallScore = Math.round(pillars.reduce((sum, p) => sum + p.score, 0) / pillars.length);
  const tier: ValidationTier = overallScore >= 85 ? 'Oro' : overallScore >= 60 ? 'Plata' : 'Bronce';

  return {
    report: {
      totalRecords: total,
      score: overallScore,
      tier,
      pillars,
      warnings: warnings.slice(0, 12),
      harmonizedRecords,
    },
    error: null,
  };
}

export function buildValidatorReportMarkdown(report: ValidationReport, lang: 'es' | 'en' = 'es'): string {
  const isEn = lang === 'en';
  const lines: string[] = [
    isEn
      ? '# Amatohtli Open Heritage Validation Report'
      : '# Informe de Validación de Datos Abiertos — Amatohtli',
    '',
    `- **${isEn ? 'Evaluated records' : 'Registros evaluados'}:** ${report.totalRecords}`,
    `- **${isEn ? 'Overall score' : 'Puntaje global'}:** ${report.score}/100 (**${validationTierLabel(report.tier, lang)}**)`,
    '',
    isEn ? '## 5 Editorial Pillars' : '## 5 Pilares Editoriales',
    '',
  ];

  for (const p of report.pillars) {
    lines.push(`- **${isEn ? p.labelEn : p.labelEs}:** ${p.score}% (${p.passedCount}/${p.totalCount}) — ${p.gapSummary}`);
  }

  if (report.warnings.length > 0) {
    lines.push('', isEn ? '## Detected Gaps & Recommendations' : '## Hallazgos y Recomendaciones', '');
    for (const w of report.warnings) {
      lines.push(`- ${w}`);
    }
  }

  return lines.join('\n');
}
