import test from 'node:test';
import assert from 'node:assert/strict';
import curated from '../data/objects.json';
import type { ArtworkObject } from './schema';
import {
  CSV_COLUMNS,
  EXPORT_FORMATS,
  buildExport,
  escapeCsvCell,
  publishedText,
  toExportRecord,
} from './exporters';

const objects = curated as unknown as ArtworkObject[];
const AT = '2026-11-29T12:00:00.000Z';

/** Lector CSV mínimo (RFC 4180) para comprobar que lo escrito vuelve a leerse igual. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const body = text.replace(/^﻿/, '');
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (quoted) {
      if (ch === '"' && body[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\r' && body[i + 1] === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; i++; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

const piece = (patch: Partial<ArtworkObject>): ArtworkObject => ({ ...objects[0], ...patch });

test('escapeCsvCell neutraliza fórmulas, duplica comillas y deja los números', () => {
  assert.equal(escapeCsvCell(null), '');
  assert.equal(escapeCsvCell(-2300), '-2300');
  assert.equal(escapeCsvCell('-2300'), '"-2300"');
  assert.equal(escapeCsvCell('=HYPERLINK("x")'), `"'=HYPERLINK(""x"")"`);
  assert.equal(escapeCsvCell('+1 y @a'), `"'+1 y @a"`);
  assert.equal(escapeCsvCell('dijo "hola", adiós'), '"dijo ""hola"", adiós"');
  assert.equal(escapeCsvCell(['a', 'b']), '"a; b"');
});

test('publishedText trata los rótulos «no publicado» como ausentes', () => {
  assert.equal(publishedText('Inventario no publicado'), null);
  assert.equal(publishedText('  '), null);
  assert.equal(publishedText('Región por definir'), null);
  assert.equal(publishedText('Maya'), 'Maya');
});

test('CSV: cabecera fija, una fila por pieza y ida y vuelta sin pérdida', () => {
  const file = buildExport('csv', objects, 'es', AT);
  assert.equal(file.filename, 'amatohtli-catalogo.csv');
  assert.ok(file.content.startsWith('﻿'));
  const rows = parseCsv(file.content);
  assert.deepEqual(rows[0], [...CSV_COLUMNS]);
  assert.equal(rows.length, objects.length + 1);
  assert.ok(rows.slice(1).every((r) => r.length === CSV_COLUMNS.length));
  const idCol = CSV_COLUMNS.indexOf('id');
  assert.deepEqual(rows.slice(1).map((r) => r[idCol]), objects.map((o) => o.id));
  const title = CSV_COLUMNS.indexOf('title_es');
  assert.equal(rows[1][title], objects[0].title_es);
});

test('CSV: un título con fórmula, coma y comillas no se ejecuta ni rompe columnas', () => {
  const evil = piece({ id: 'x-1', title_es: '=SUMA(1,2) "peligro"' });
  const rows = parseCsv(buildExport('csv', [evil], 'es', AT).content);
  assert.equal(rows[1].length, CSV_COLUMNS.length);
  assert.equal(rows[1][CSV_COLUMNS.indexOf('title_es')], `'=SUMA(1,2) "peligro"`);
});

test('JSON: total, licencia por registro y notas de ausentes', () => {
  const data = JSON.parse(buildExport('json', objects, 'es', AT).content);
  assert.equal(data.total, objects.length);
  assert.equal(data.items.length, objects.length);
  assert.equal(data.exported_at, AT);
  assert.ok(data.notes.missing.includes('missing_fields'));
  for (const item of data.items) {
    assert.ok(item.license, item.id);
    assert.match(item.source_url, /^https:\/\//, item.id);
    assert.ok(Array.isArray(item.missing_fields));
  }
});

test('los campos ausentes salen null y se nombran, sin inventar valores', () => {
  const bare = piece({
    inventory_number: '',
    wikidata_qid: null,
    place_of_origin: 'Origen sin especificar',
    date_start: null,
    date_end: null,
    coordinates: null,
  });
  const rec = toExportRecord(bare);
  assert.equal(rec.inventory_number, null);
  assert.equal(rec.place_of_origin, null);
  assert.equal(rec.lat, null);
  for (const f of ['inventory_number', 'wikidata_qid', 'place_of_origin', 'coordinates', 'date_range']) {
    assert.ok(rec.missing_fields.includes(f), f);
  }
  assert.match(rec.citation, /Inventario no publicado/);
});

test('GeoJSON: FeatureCollection válida; sin coordenadas la geometría es null y la pieza queda', () => {
  const withPoint = piece({ id: 'p-1', coordinates: { lat: -2.2, lon: -80.9 } });
  const without = piece({ id: 'p-2', coordinates: null });
  const fc = JSON.parse(buildExport('geojson', [withPoint, without], 'es', AT).content);
  assert.equal(fc.type, 'FeatureCollection');
  assert.equal(fc.features.length, 2);
  assert.deepEqual(fc.features[0].geometry, { type: 'Point', coordinates: [-80.9, -2.2] });
  assert.equal(fc.features[1].geometry, null);
  assert.equal(fc.with_coordinates, 1);
  for (const f of fc.features) {
    assert.equal(f.type, 'Feature');
    assert.ok(f.properties.license);
    assert.equal('lat' in f.properties, false);
  }
  const [lon, lat] = fc.features[0].geometry.coordinates;
  assert.ok(lon >= -180 && lon <= 180 && lat >= -90 && lat <= 90);
});

test('Markdown: una fila de tabla por pieza, barras escapadas y enlace de catálogo', () => {
  const tricky = piece({ id: 'm-1', title_es: 'Vaso | con barra' });
  const md = buildExport('markdown', [tricky, ...objects.slice(1, 3)], 'es', AT).content;
  const tableRows = md.split('\n').filter((l) => l.startsWith('| ') && !l.startsWith('| Museo'));
  assert.equal(tableRows.length, 3);
  assert.ok(tableRows[0].includes('Vaso \\| con barra'));
  assert.ok(md.includes('](https://'));
  assert.match(md, /manda esa licencia/);
});

test('inglés: las notas y los rótulos cambian, los datos no', () => {
  const es = JSON.parse(buildExport('json', objects, 'es', AT).content);
  const en = JSON.parse(buildExport('json', objects, 'en', AT).content);
  assert.notEqual(es.notes.license, en.notes.license);
  assert.deepEqual(es.items, en.items);
  assert.match(buildExport('markdown', objects, 'en', AT).content, /\| Museum \| Inv\./);
});

test('los cuatro formatos tienen nombre, tipo MIME y número de registros', () => {
  const names = new Set<string>();
  for (const format of EXPORT_FORMATS) {
    const file = buildExport(format, objects, 'es', AT);
    assert.equal(file.count, objects.length);
    assert.ok(file.content.length > 0);
    assert.match(file.mime, /charset=utf-8$/);
    names.add(file.filename);
  }
  assert.equal(names.size, 4);
  assert.deepEqual([...names].sort(), [
    'amatohtli-catalogo.csv',
    'amatohtli-catalogo.geojson',
    'amatohtli-catalogo.json',
    'amatohtli-catalogo.md',
  ]);
});
