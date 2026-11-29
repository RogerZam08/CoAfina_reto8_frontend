import test from 'node:test';
import assert from 'node:assert/strict';
import { guidedCatalogText } from './guided-catalog';
import type { ArtworkObject } from './schema';

function entry(id: ArtworkObject['museum']['id'], license: string) {
  return { region: 'Andes' as const, museum: { id, name: id, country: '' }, license };
}
test('catálogo mixto: deduplica museos y variantes de CC0 en ambos idiomas', () => {
  const works = [entry('cleveland', 'CC0 1.0'), entry('cleveland', 'CC0'), entry('rietberg', 'CC BY 3.0')];
  assert.equal(guidedCatalogText(works, 'es'), 'El catálogo disponible reúne 3 piezas de 2 museos. Licencias registradas: CC BY 3.0 y CC0.');
  assert.equal(guidedCatalogText(works, 'en'), 'The available catalogue includes 3 works from 2 museums. Recorded licences: CC BY 3.0 and CC0.');
});
test('muestra parcial: singular y licencia ausente', () => {
  assert.equal(guidedCatalogText([entry('rietberg', '')], 'es'), 'El catálogo disponible reúne 1 pieza de 1 museo.');
  assert.equal(guidedCatalogText([entry('rietberg', '')], 'en'), 'The available catalogue includes 1 work from 1 museum.');
});
test('catálogo vacío: sin cifras ni licencias inventadas', () => {
  assert.equal(guidedCatalogText([], 'es'), 'Todavía no hay piezas disponibles.');
  assert.equal(guidedCatalogText([], 'en'), 'No works are available yet.');
});
