import test from 'node:test';
import assert from 'node:assert/strict';
import { buildNarrationScript } from './narration';
import curated from '../data/objects.json';
import type { ArtworkObject } from './schema';

const objects = curated as unknown as ArtworkObject[];

test('la ficha se lee con título, cultura, museo e inventario reales', () => {
  const art = objects[0];
  const script = buildNarrationScript(art, 'es');
  assert.ok(script.startsWith(`${art.title_es}.`));
  assert.ok(script.includes(art.museum.name));
  if (art.inventory_number.trim()) assert.ok(script.includes(art.inventory_number.trim()));
});

test('los huecos se dicen como no publicados, nunca se leen vacíos', () => {
  const art = { ...objects[0], inventory_number: '', material: '  ', place_of_origin: '' };
  const es = buildNarrationScript(art, 'es');
  assert.ok(es.includes('sin número de inventario publicado'));
  assert.ok(es.includes('Material no publicado.'));
  assert.ok(!es.includes('procedente de'));
  assert.ok(!/\s{2,}|\.\s*\./.test(es));
  const en = buildNarrationScript(art, 'en');
  assert.ok(en.includes('no inventory number published'));
});
