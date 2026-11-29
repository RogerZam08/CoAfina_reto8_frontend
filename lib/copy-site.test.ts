import assert from 'node:assert/strict';
import test from 'node:test';
import { SITE_COPY, type SampleStats } from './copy-site.ts';
import { DOOR_COPY } from './copy-door.ts';
import { datasetStatusLabel, openDatasetSources, OPEN_DATASET_SOURCES } from './open-datasets.ts';
import { museumPlaceLabel, MUSEUM_IDS } from './museums.ts';

function keys(value: unknown, prefix = ''): string[] {
  if (value && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>)
      .flatMap(([k, v]) => keys(v, prefix ? `${prefix}.${k}` : k))
      .sort();
  }
  return [`${prefix}:${typeof value}`];
}

function leaves(value: unknown): unknown[] {
  if (value && typeof value === 'object') return Object.values(value).flatMap(leaves);
  return [value];
}

test('T-053 site: es y en tienen las mismas claves', () => {
  assert.deepEqual(keys(SITE_COPY.es), keys(SITE_COPY.en));
  assert.deepEqual(keys(DOOR_COPY.es), keys(DOOR_COPY.en));
});

test('T-053 site: ningún valor EN está vacío y las funciones devuelven texto', () => {
  const sample: SampleStats = { total: 13, qid: 9, amazonia: 0, cc0: 6, dated: 11, regions: 12, originals: 13, museums: 4 };
  for (const v of leaves(SITE_COPY.en)) {
    if (typeof v === 'string') assert.ok(v.trim().length > 0);
    if (typeof v === 'function') {
      const out = (v as (...a: unknown[]) => unknown)(sample, 3, 4);
      assert.ok(typeof out === 'string' && out.trim().length > 0);
    }
  }
});

test('T-053 site: las pruebas con cifras llevan los números en ES y EN', () => {
  const es = SITE_COPY.es.museums.recs['rec-04'].proof;
  const en = SITE_COPY.en.museums.recs['rec-04'].proof;
  assert.equal(typeof es, 'function');
  assert.equal((es as (s: SampleStats) => string)({ total: 13, qid: 9, amazonia: 0, cc0: 6, dated: 11, regions: 12, originals: 13, museums: 4 }), '9 de 13 obras con Wikidata');
  assert.equal((en as (s: SampleStats) => string)({ total: 13, qid: 9, amazonia: 0, cc0: 6, dated: 11, regions: 12, originals: 13, museums: 4 }), '9 of 13 works with Wikidata');
});

test('T-053 site: el EN no deja signos de español en la interfaz de la portada', () => {
  assert.equal(DOOR_COPY.en.piecesLabel(1), 'piece in the archive');
  assert.equal(DOOR_COPY.es.legend, 'Fotos de piezas reales del Museum Rietberg, Zúrich (CC0), no a escala.');
  assert.equal(SITE_COPY.en.colophon.eyebrow, 'Colophon');
});

test('T-053 open-datasets: ES intacto, EN traducido y sin vacíos', () => {
  assert.equal(openDatasetSources('es'), OPEN_DATASET_SOURCES);
  const en = openDatasetSources('en');
  assert.equal(en.length, OPEN_DATASET_SOURCES.length);
  for (const [i, src] of en.entries()) {
    assert.equal(src.id, OPEN_DATASET_SOURCES[i].id);
    assert.equal(src.url, OPEN_DATASET_SOURCES[i].url);
    for (const field of ['name', 'channel', 'description', 'license', 'format', 'approx_size'] as const) {
      assert.ok(src[field].trim().length > 0, `${src.id}.${field}`);
    }
    assert.notEqual(src.description, OPEN_DATASET_SOURCES[i].description);
  }
  assert.equal(datasetStatusLabel('evaluada', 'en'), 'Evaluated · not integrated');
  assert.equal(datasetStatusLabel('evaluada'), 'Evaluada · no integrada');
});

test('T-053 museums: lugar de los museos en EN', () => {
  assert.equal(museumPlaceLabel('rietberg', 'place', 'en'), 'Zurich, Switzerland');
  assert.equal(museumPlaceLabel('rietberg', 'place'), 'Zúrich, Suiza');
  for (const id of MUSEUM_IDS) assert.ok(museumPlaceLabel(id, 'shortTag', 'en').length > 0);
});
