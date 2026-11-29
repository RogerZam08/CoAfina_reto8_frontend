import test from 'node:test';
import assert from 'node:assert/strict';
import { MUSEUMS, MUSEUM_IDS, isMuseumId, museumCreditList, museumProfile } from './museums';
import { OPEN_DATASET_SOURCES } from './open-datasets';
import { buildFirstPersonMapChapters } from './map-journey';
import { MUSEUM_DESTINATIONS } from '../src/routes/map-data';
import curated from '../data/objects.json';
import type { ArtworkObject } from './schema';

test('el registro tiene los 4 museos y todos los rótulos completos', () => {
  assert.deepEqual([...MUSEUM_IDS].sort(), ['birmingham', 'cleveland', 'mchap', 'rietberg']);
  for (const id of MUSEUM_IDS) {
    for (const [campo, valor] of Object.entries(MUSEUMS[id])) assert.ok(valor.trim(), `${id}.${campo}`);
  }
  assert.deepEqual(MUSEUMS.mchap, { ...MUSEUMS.mchap, city: 'Santiago', country: 'Chile' });
});

test('isMuseumId y museumProfile no inventan museos ni confunden claves heredadas', () => {
  assert.equal(isMuseumId('mchap'), true);
  for (const bad of ['met', '', '__proto__', 'constructor', 'toString', null, 4]) assert.equal(isMuseumId(bad), false, String(bad));
  assert.equal(museumProfile('met'), undefined);
  assert.equal(museumProfile('mchap')?.place, 'Santiago, Chile');
});

test('los créditos incluyen a todos los museos registrados', () => {
  const creditos = museumCreditList();
  for (const id of MUSEUM_IDS) assert.ok(creditos.includes(MUSEUMS[id].credit), id);
});

test('cada museo registrado tiene destino en el mapa y fuente de datos abiertos «integrada» o «por API»', () => {
  for (const id of MUSEUM_IDS) {
    assert.ok(MUSEUM_DESTINATIONS[id], `destino de mapa de ${id}`);
    const fuente = OPEN_DATASET_SOURCES.find(s => s.id === id);
    assert.ok(fuente && (fuente.status === 'integrada' || fuente.status === 'por-api'), `fuente de ${id}`);
  }
});

test('el viaje del mapa rotula MCHAP con Santiago y no como Cleveland', () => {
  const pieza = { ...(curated[0] as unknown as ArtworkObject), museum: { id: 'mchap', name: 'Museo Chileno de Arte Precolombino', country: 'Chile' } } as ArtworkObject;
  const capitulos = buildFirstPersonMapChapters(pieza);
  const texto = JSON.stringify(capitulos);
  assert.ok(texto.includes('Santiago (Chile)'));
  assert.ok(!texto.includes('Cleveland'));
});
