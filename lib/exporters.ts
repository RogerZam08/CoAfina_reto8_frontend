import { inferIngestionChannel, type ArtworkObject } from './schema';
import type { ReadinessResponse } from './api';

/**
 * Escapes an RFC-4180 CSV cell while neutralizing spreadsheet formula prefixes
 * (`=`, `+`, `-`, `@`, tab, CR) on non-numeric strings. Plain signed integers/decimals
 * (such as BCE years `-2300` or coordinates) stay numeric.
 */
export function escapeCsvCell(value: unknown): string {
  if (value == null) return '';
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : '';
  }
  const str = String(value);
  const isPlainSignedNumber = /^-?\d+(?:\.\d+)?$/.test(str.trim());
  const safe =
    (!isPlainSignedNumber && /^[\t\r\n]*[=+\-@]/.test(str)) || /^[\t\r]/.test(str)
      ? `'${str}`
      : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildLocalExportContent(
  format: 'json' | 'csv' | 'geojson',
  objects: readonly ArtworkObject[]
): { content: string; mime: string; filename: string } {
  if (format === 'csv') {
    const headers = [
      'id',
      'museum_id',
      'museum_name',
      'ingestion_channel',
      'inventory_number',
      'title_es',
      'title_original',
      'culture',
      'region',
      'place_of_origin',
      'date_label',
      'date_start',
      'date_end',
      'material',
      'license',
      'source_url',
    ];
    const rows = objects.map((o) =>
      [
        o.id,
        o.museum.id,
        o.museum.name,
        o.ingestion_channel ?? inferIngestionChannel(o.museum.id),
        o.inventory_number,
        o.title_es,
        o.title_original ?? '',
        o.culture,
        o.region,
        o.place_of_origin,
        o.date_label,
        o.date_start ?? '',
        o.date_end ?? '',
        o.material,
        o.license,
        o.source_url,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
    return {
      content: [headers.join(','), ...rows].join('\n'),
      mime: 'text/csv;charset=utf-8',
      filename: 'amatohtli-coleccion.csv',
    };
  }

  if (format === 'geojson') {
    const fc = {
      type: 'FeatureCollection',
      license: 'CC0 / Open Access — Amatohtli',
      features: objects.map((o) => ({
        type: 'Feature',
        id: o.id,
        geometry: o.coordinates
          ? { type: 'Point', coordinates: [o.coordinates.lon, o.coordinates.lat] }
          : null,
        properties: {
          title_es: o.title_es,
          culture: o.culture,
          region: o.region,
          place_of_origin: o.place_of_origin,
          museum: o.museum.name,
          inventory_number: o.inventory_number,
          date_label: o.date_label,
          license: o.license,
          source_url: o.source_url,
        },
      })),
    };
    return {
      content: JSON.stringify(fc, null, 2),
      mime: 'application/geo+json;charset=utf-8',
      filename: 'amatohtli-coleccion.geojson',
    };
  }

  return {
    content: JSON.stringify(
      {
        exported_at: new Date().toISOString(),
        license: 'CC0 / Open Access (atribución institucional por obra)',
        total: objects.length,
        items: objects,
      },
      null,
      2
    ),
    mime: 'application/json;charset=utf-8',
    filename: 'amatohtli-coleccion.json',
  };
}

export function buildInstitutionalRecommendationsMarkdown(readiness: ReadinessResponse): string {
  const lines: string[] = [
    '# Amatohtli — Recomendaciones Técnicas para Museos e Instituciones Patrimoniales',
    '',
    `- **Obras verificadas auditadas:** ${readiness.overall.total_artworks}`,
    `- **Museos integrados:** ${readiness.overall.total_museums} (3 vías de ingesta)`,
    `- **Completitud media de metadatos:** ${readiness.overall.avg_completeness}%`,
    '',
    '## 1. Cobertura por institución y vía de publicación',
    '',
    '| Museo | Vía de ingesta | Obras | Completitud | QID | Fechas | Medidas | URL permanente |',
    '|---|---|---:|---:|---:|---:|---:|---:|',
  ];

  for (const col of readiness.collections) {
    lines.push(
      `| ${col.name} | ${col.ingestion_channel_label} | ${col.total_artworks} | ${col.avg_completeness}% | ${col.coverage.wikidata_qid}% | ${col.coverage.dates}% | ${col.coverage.dimensions}% | ${col.coverage.permanent_url}% |`
    );
  }

  lines.push('', '## 2. Recomendaciones accionables', '');
  for (const rec of readiness.institutional_recommendations) {
    lines.push(`### ${rec.pillar}: ${rec.title}`, '', rec.summary, '');
    for (const item of rec.checklist) {
      lines.push(`- [ ] ${item}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}
