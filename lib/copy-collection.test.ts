import test from 'node:test';
import assert from 'node:assert/strict';
import { copyCollection, inventoryTagLang } from './copy-collection.ts';

function shape(value: unknown, path = ''): string[] {
  if (typeof value === 'function') return [`${path}:fn`];
  if (value && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>)
      .sort(([a], [b]) => a.localeCompare(b))
      .flatMap(([key, child]) => shape(child, path ? `${path}.${key}` : key));
  }
  return [`${path}:${typeof value}`];
}

function leaves(value: unknown, path = ''): Array<[string, string]> {
  if (typeof value === 'function') {
    const fn = value as (...args: unknown[]) => unknown;
    return [[path, String(fn('x', 2, 5))]];
  }
  if (value && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
      leaves(child, path ? `${path}.${key}` : key)
    );
  }
  return [[path, String(value)]];
}

test('copy-collection: es y en tienen las mismas claves', () => {
  assert.deepEqual(shape(copyCollection.en), shape(copyCollection.es));
});

test('copy-collection: ningún valor EN está vacío', () => {
  for (const [path, text] of leaves(copyCollection.en)) {
    assert.ok(text.trim().length > 0, `EN vacío en ${path}`);
  }
});

test('copy-collection: las frases con variables incluyen los parámetros', () => {
  assert.match(copyCollection.en.page.worksFiltered(3, 9), /3.*9/);
  assert.match(copyCollection.en.page.viewWork('Mask', 2, 7), /Mask.*2.*7/);
  assert.equal(copyCollection.es.page.pageOf(1, 4), 'Página 1 de 4');
  assert.equal(copyCollection.es.page.worksCount(12), '12 obras');
});

test('inventoryTagLang: el inventario no cambia y la ausencia se traduce', () => {
  assert.equal(inventoryTagLang({ inventory_number: ' 1965.33 ' }, 'en'), 'Inv. 1965.33');
  assert.equal(inventoryTagLang({ inventory_number: '' }, 'es'), 'Inventario no publicado');
  assert.equal(inventoryTagLang({ inventory_number: '' }, 'en'), 'Inventory number not published');
});
