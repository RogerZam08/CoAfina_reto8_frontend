import test from 'node:test';
import assert from 'node:assert/strict';
import { copyLooking, focalLayerLabel, jurorMapNoteEn } from './copy-looking.ts';
import { catalogStats } from './catalog-stats.ts';

function walk(a: unknown, b: unknown, path: string, onLeaf: (path: string, es: unknown, en: unknown) => void) {
  if (a && typeof a === 'object') {
    assert.ok(b && typeof b === 'object', `${path}: EN no es objeto`);
    const ka = Object.keys(a as object).sort();
    const kb = Object.keys(b as object).sort();
    assert.deepEqual(kb, ka, `${path}: claves distintas entre es y en`);
    for (const k of ka) {
      walk((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], `${path}.${k}`, onLeaf);
    }
    return;
  }
  onLeaf(path, a, b);
}

test('copy-looking: es y en tienen las mismas claves y ningún EN vacío', () => {
  walk(copyLooking.es, copyLooking.en, 'copy', (path, es, en) => {
    assert.equal(typeof en, typeof es, `${path}: tipo distinto`);
    if (typeof en === 'string') assert.ok(en.trim().length > 0, `${path}: EN vacío`);
    if (typeof en === 'function' && !path.endsWith('.note')) {
      const out = (en as (...a: string[]) => string)('A', 'B', 'C');
      assert.ok(typeof out === 'string' && out.trim().length > 0, `${path}: función EN vacía`);
    }
  });
});

test('copy-looking: ES conserva el literal anterior', () => {
  assert.equal(copyLooking.es.zoom.lens, 'Lupa 2.5×');
  assert.equal(copyLooking.es.zoom.dialogAria('X'), 'Sala de inspección de X');
  assert.equal(copyLooking.es.juror.stops.length, copyLooking.en.juror.stops.length);
  assert.equal(focalLayerLabel('tecnica', 'es'), '03 · Técnica');
  assert.equal(focalLayerLabel('tecnica', 'en'), '03 · Technique');
});

test('jurorMapNoteEn: cifras vigentes y vacío honesto', () => {
  assert.match(jurorMapNoteEn(catalogStats([])), /^Loading the catalog/);
  const one = catalogStats([{ region: 'Andes', museum: { id: 'm1' } } as never]);
  assert.match(jurorMapNoteEn(one), /1 piece from 1 museum; 1 with a region of origin on the map\. Amazonia has no works/);
});
