import type { ArtworkObject } from './schema';
import type { AppLang } from './i18n';

/**
 * T-067 · Exportadores del catálogo cargado (idea de Anghelo, f54e985 `lib/exporters.ts`,
 * rehecha para este esquema). Funciones puras: no tocan el DOM; la descarga vive en
 * `src/components/museums/OpenDataExport.tsx`.
 *
 * Datos honestos: cada registro lleva su licencia, su crédito y su enlace de fuente. Lo que el
 * museo no publica sale vacío (CSV), `null` (JSON/GeoJSON) o «—» (Markdown), y el campo
 * `missing_fields` lo nombra. Nunca se rellena con un valor inventado.
 */

export type ExportFormat = 'json' | 'csv' | 'geojson' | 'markdown';

export const EXPORT_FORMATS: readonly ExportFormat[] = ['json', 'csv', 'geojson', 'markdown'];

export interface ExportFile {
  format: ExportFormat;
  filename: string;
  mime: string;
  content: string;
  /** Registros exportados. */
  count: number;
}

/** Valores con los que el esquema marca «el museo no lo dice»: se tratan como ausentes. */
const ABSENT_TEXT =
  /^(?:no publicad[oa]|inventario no publicado|fecha desconocida|origen sin especificar|material no especificado|cultura sin atribuci[oó]n|regi[oó]n por definir|desconocid[oa]|sin dato)$/i;

/** Texto publicado o `null` si el museo no lo da. */
export function publishedText(value: string | null | undefined): string | null {
  const text = value?.trim();
  return !text || ABSENT_TEXT.test(text) ? null : text;
}

const FIELD_LABELS = {
  title_original: 'title_original',
  culture: 'culture',
  region: 'region',
  place_of_origin: 'place_of_origin',
  date_label: 'date_label',
  material: 'material',
  dimensions: 'dimensions',
  inventory_number: 'inventory_number',
  wikidata_qid: 'wikidata_qid',
  coordinates: 'coordinates',
} as const;

/** Un registro plano, igual para CSV, Markdown y las propiedades de GeoJSON. */
export interface ExportRecord {
  id: string;
  museum_id: string;
  museum: string;
  country: string;
  inventory_number: string | null;
  title_es: string;
  title_original: string | null;
  culture: string | null;
  region: string | null;
  place_of_origin: string | null;
  date_label: string | null;
  date_start: number | null;
  date_end: number | null;
  era: string | null;
  object_type: string | null;
  material: string | null;
  dimensions: string | null;
  wikidata_qid: string | null;
  license: string;
  credits: string | null;
  source_url: string;
  commons_url: string | null;
  image_url: string | null;
  lat: number | null;
  lon: number | null;
  /** Campos que el museo no publica para esta pieza. */
  missing_fields: string[];
  /** Cita sugerida: museo, título, inventario, licencia y enlace. */
  citation: string;
}

export function toExportRecord(o: ArtworkObject): ExportRecord {
  const inventory = publishedText(o.inventory_number);
  const rec = {
    id: o.id,
    museum_id: o.museum.id,
    museum: o.museum.name,
    country: o.museum.country,
    inventory_number: inventory,
    title_es: o.title_es,
    title_original: publishedText(o.title_original),
    culture: publishedText(o.culture),
    region: publishedText(o.region),
    place_of_origin: publishedText(o.place_of_origin),
    date_label: publishedText(o.date_label),
    date_start: o.date_start,
    date_end: o.date_end,
    era: publishedText(o.era),
    object_type: publishedText(o.object_type),
    material: publishedText(o.material),
    dimensions: publishedText(o.dimensions),
    wikidata_qid: publishedText(o.wikidata_qid),
    license: o.license,
    credits: publishedText(o.credits),
    source_url: o.source_url,
    commons_url: publishedText(o.commons_url),
    image_url: publishedText(o.image_full),
    lat: o.coordinates ? o.coordinates.lat : null,
    lon: o.coordinates ? o.coordinates.lon : null,
  };
  const missing: string[] = [];
  for (const key of Object.keys(FIELD_LABELS) as (keyof typeof FIELD_LABELS)[]) {
    if (key === 'coordinates') {
      if (rec.lat === null || rec.lon === null) missing.push(key);
    } else if (rec[key] === null) {
      missing.push(key);
    }
  }
  if (rec.date_start === null || rec.date_end === null) missing.push('date_range');
  const citation = [
    `${o.museum.name}.`,
    `«${o.title_es}».`,
    inventory ? `Inv. ${inventory}.` : 'Inventario no publicado.',
    `Licencia ${o.license}.`,
    o.source_url,
  ].join(' ');
  return { ...rec, missing_fields: missing, citation };
}

/**
 * Celda CSV (RFC 4180) que neutraliza las fórmulas de hoja de cálculo: un texto que empieza por
 * `=`, `+`, `-`, `@`, tab o retorno se antepone con `'`. Los números (`-2300`, coordenadas) se
 * dejan como número. Vacío = dato ausente.
 */
export function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '';
  const text = Array.isArray(value) ? value.join('; ') : String(value);
  if (text === '') return '';
  const plainNumber = /^-?\d+(?:\.\d+)?$/.test(text.trim());
  const risky = !plainNumber && /^[\t\r\n]*[=+\-@]/.test(text);
  const safe = risky || /^[\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

export const CSV_COLUMNS: readonly (keyof ExportRecord)[] = [
  'id', 'museum_id', 'museum', 'country', 'inventory_number', 'title_es', 'title_original',
  'culture', 'region', 'place_of_origin', 'date_label', 'date_start', 'date_end', 'era',
  'object_type', 'material', 'dimensions', 'wikidata_qid', 'license', 'credits', 'source_url',
  'commons_url', 'image_url', 'lat', 'lon', 'missing_fields', 'citation',
];

const MARK = 'Amatohtli (CoAfina 2026, Reto 08)';
const FILE_BASE = 'amatohtli-catalogo';

/** Una frase por idioma que explica la licencia y los campos ausentes (va en JSON, GeoJSON y Markdown). */
export function exportNotes(lang: AppLang): { license: string; missing: string; coordinates: string } {
  return lang === 'en'
    ? {
        license:
          'Each record carries its own license and credit; that license governs, not this file. Source: the museum catalog link in source_url.',
        missing:
          'A field the museum does not publish is empty (CSV), null (JSON/GeoJSON) or “—” (Markdown) and is named in missing_fields. Nothing is filled in.',
        coordinates:
          'Coordinates, when present, are the regional reference point given by the project API, not a find spot.',
      }
    : {
        license:
          'Cada registro lleva su propia licencia y crédito; manda esa licencia, no este archivo. Fuente: el enlace de catálogo del museo en source_url.',
        missing:
          'Un campo que el museo no publica sale vacío (CSV), null (JSON/GeoJSON) o «—» (Markdown) y se nombra en missing_fields. No se rellena nada.',
        coordinates:
          'Las coordenadas, cuando existen, son el punto de referencia regional que da la API del proyecto, no el lugar de hallazgo.',
      };
}

export function serializeCsv(objects: readonly ArtworkObject[]): string {
  const header = CSV_COLUMNS.join(',');
  const rows = objects.map((o) => {
    const rec = toExportRecord(o);
    return CSV_COLUMNS.map((col) => escapeCsvCell(rec[col])).join(',');
  });
  // BOM para que Excel y LibreOffice lean UTF-8; CRLF como pide RFC 4180.
  return `﻿${[header, ...rows].join('\r\n')}\r\n`;
}

export function serializeJson(objects: readonly ArtworkObject[], lang: AppLang, exportedAt: string): string {
  const notes = exportNotes(lang);
  return JSON.stringify(
    {
      source: MARK,
      exported_at: exportedAt,
      notes,
      total: objects.length,
      items: objects.map(toExportRecord),
    },
    null,
    2
  );
}

export function serializeGeoJson(objects: readonly ArtworkObject[], lang: AppLang, exportedAt: string): string {
  const notes = exportNotes(lang);
  const features = objects.map((o) => {
    const { lat, lon, ...properties } = toExportRecord(o);
    return {
      type: 'Feature' as const,
      id: o.id,
      // GeoJSON permite `geometry: null`: la pieza sin punto de referencia sigue en el archivo.
      geometry: lat !== null && lon !== null ? { type: 'Point' as const, coordinates: [lon, lat] } : null,
      properties,
    };
  });
  return JSON.stringify(
    {
      type: 'FeatureCollection',
      source: MARK,
      exported_at: exportedAt,
      notes,
      total: objects.length,
      with_coordinates: features.filter((f) => f.geometry !== null).length,
      features,
    },
    null,
    2
  );
}

function mdCell(value: string | number | null): string {
  if (value === null || value === '') return '—';
  return String(value).replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

export function serializeMarkdown(objects: readonly ArtworkObject[], lang: AppLang, exportedAt: string): string {
  const notes = exportNotes(lang);
  const en = lang === 'en';
  const recs = objects.map(toExportRecord);
  const lines = [
    en ? '# Amatohtli · loaded catalog' : '# Amatohtli · catálogo cargado',
    '',
    `- ${en ? 'Source' : 'Fuente'}: ${MARK}`,
    `- ${en ? 'Exported' : 'Exportado'}: ${exportedAt}`,
    `- ${en ? 'Records' : 'Registros'}: ${recs.length}`,
    '',
    `> ${notes.license}`,
    `> ${notes.missing}`,
    '',
    en
      ? '| Museum | Inv. | Title | Culture | Date | License | Missing | Source |'
      : '| Museo | Inv. | Título | Cultura | Fecha | Licencia | Ausentes | Fuente |',
    '|---|---|---|---|---|---|---|---|',
    ...recs.map(
      (r) =>
        `| ${[
          mdCell(r.museum),
          mdCell(r.inventory_number),
          mdCell(r.title_es),
          mdCell(r.culture),
          mdCell(r.date_label),
          mdCell(r.license),
          mdCell(r.missing_fields.join(', ') || null),
          `[${en ? 'catalog' : 'catálogo'}](${r.source_url.replace(/\)/g, '%29')})`,
        ].join(' | ')} |`
    ),
    '',
  ];
  return lines.join('\n');
}

const MIME: Record<ExportFormat, string> = {
  json: 'application/json;charset=utf-8',
  csv: 'text/csv;charset=utf-8',
  geojson: 'application/geo+json;charset=utf-8',
  markdown: 'text/markdown;charset=utf-8',
};

const EXTENSION: Record<ExportFormat, string> = {
  json: 'json',
  csv: 'csv',
  geojson: 'geojson',
  markdown: 'md',
};

/** Arma el archivo de un formato. `exportedAt` se inyecta para que las pruebas sean deterministas. */
export function buildExport(
  format: ExportFormat,
  objects: readonly ArtworkObject[],
  lang: AppLang = 'es',
  exportedAt: string = new Date().toISOString()
): ExportFile {
  const content =
    format === 'csv'
      ? serializeCsv(objects)
      : format === 'geojson'
        ? serializeGeoJson(objects, lang, exportedAt)
        : format === 'markdown'
          ? serializeMarkdown(objects, lang, exportedAt)
          : serializeJson(objects, lang, exportedAt);
  return {
    format,
    filename: `${FILE_BASE}.${EXTENSION[format]}`,
    mime: MIME[format],
    content,
    count: objects.length,
  };
}
