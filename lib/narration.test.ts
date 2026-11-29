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

import { selectNarrationVoice } from './narration';

test('ranks natural voices before enhanced, then MX, US and ES within a tier', () => {
  const voices = [
    { name: 'Desktop', lang: 'es-MX' },
    { name: 'Enhanced', lang: 'es-MX' },
    { name: 'Google español', lang: 'es_ES' },
    { name: 'Online (Natural)', lang: 'es-US' },
    { name: 'Neural', lang: 'es-MX' },
  ];
  assert.equal(selectNarrationVoice(voices, 'es'), voices[4]);
  assert.equal(selectNarrationVoice(voices.slice(0, 4), 'es'), voices[3]);
  assert.equal(selectNarrationVoice(voices.slice(0, 3), 'es'), voices[2]);
  assert.equal(selectNarrationVoice(voices.slice(0, 2), 'es'), voices[1]);
  assert.equal(selectNarrationVoice(voices.slice(0, 1), 'es'), undefined);
});

test('English requires British pronunciation and a recognisable quality tier', () => {
  const us = { name: 'Google', lang: 'en-US' };
  const gb = { name: 'Google UK English', lang: 'en-GB' };
  assert.equal(selectNarrationVoice([us, gb], 'en'), gb);
  assert.equal(selectNarrationVoice([us, { ...gb, name: 'Desktop' }], 'en'), undefined);
  assert.equal(selectNarrationVoice([], 'en'), undefined);
});
