import assert from 'node:assert/strict';
import test from 'node:test';
import { catalogStats, jurorMapNote, mapMuseumSummary } from './catalog-stats';

const mk = (region: any, museum: string) => ({ region, museum: { id: museum } }) as any;

test('las cifras salen del catálogo cargado', () => {
  const objs = [...Array(733).fill(0).map((_, i) => mk(i % 2 ? 'Andes' : 'Mesoamérica', ['rietberg', 'cleveland', 'birmingham'][i % 3])),
    mk('Amazonía', 'rietberg'), mk('Caribe', 'cleveland'), mk('Caribe', 'birmingham')];
  const s = catalogStats(objs);
  assert.equal(s.total, 736);
  assert.equal(s.museums, 3);
  assert.equal(s.byRegion['Amazonía'], 1);
  const note = jurorMapNote(s);
  assert.match(note, /736 piezas de 3 museos; 736 con región de origen/);
  assert.match(note, /Amazonía tiene 1 obra\./);
  assert.doesNotMatch(note, /\b19\b/);
  assert.match(mapMuseumSummary(s), /736 piezas se conservan en 3 museos/);
});

test('las piezas sin región no se cuentan como ubicadas', () => {
  const s = catalogStats([mk('Andes', 'rietberg'), mk('Región por definir', 'cleveland')]);
  assert.equal(s.located, 1);
  assert.match(jurorMapNote(s), /2 piezas de 2 museos; 1 con región/);
});

test('sin Amazonía lo dice; con catálogo vacío no inventa cifras', () => {
  assert.match(jurorMapNote(catalogStats([mk('Andes', 'rietberg')])), /1 pieza de 1 museo; 1 con región.*Amazonía no tiene obras/);
  assert.doesNotMatch(jurorMapNote(catalogStats([])), /\d/);
});
