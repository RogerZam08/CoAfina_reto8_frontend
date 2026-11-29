import assert from 'node:assert/strict';
import test from 'node:test';
import { museumMaturity } from './museum-maturity';

const mk = (museum: string, over: Record<string, unknown> = {}) =>
  ({
    museum: { id: museum }, source_url: 'https://x.org/1', date_start: -500, dimensions: '10 cm',
    wikidata_qid: null, image_full: 'https://x.org/a.jpg', image_thumb_400: '', ...over,
  }) as any;

test('la madurez sale de las obras cargadas, por museo', () => {
  const rows = museumMaturity([
    mk('rietberg'), mk('rietberg', { date_start: null, wikidata_qid: 'Q1' }),
    mk('cleveland', { dimensions: 'No publicadas' }),
  ]);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].id, 'rietberg');
  assert.equal(rows[0].total, 2);
  assert.equal(rows[0].have.dates, 1);
  assert.equal(rows[0].pct.wikidata, 50);
  assert.equal(rows[1].have.dimensions, 0);
  assert.equal(rows[1].weakest, 'dimensions');
});

test('un museo sin obras no aparece y un catálogo vacío no inventa cifras', () => {
  assert.deepEqual(museumMaturity([]), []);
  assert.equal(museumMaturity([mk('mchap')]).map((r) => r.id).join(), 'mchap');
});
