import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { ArtworkObject } from './schema.ts';
import {
  GEOCULTURA_ROUNDS_TOTAL,
  buildGeoCulturaRounds,
  computeMuseumDistanceKm,
  getOriginCoords,
  normalizeGeoCulture,
} from './geocultura-game.ts';

const rawJson = fs.readFileSync(path.resolve(process.cwd(), 'data/objects.json'), 'utf8');
const objects: ArtworkObject[] = JSON.parse(rawJson);

test('computeMuseumDistanceKm handles all 4 museums including MCHAP Chile and Region por definir safely', () => {
  assert.equal(normalizeGeoCulture('Cultura Zapoteca '), 'zapoteca');

  const mchapPiece: ArtworkObject = {
    ...objects[0],
    id: 'mchap-93192695',
    museum: {
      id: 'mchap',
      name: 'Museo Chileno de Arte Precolombino',
      country: 'Chile',
    },
    culture: 'Mapuche',
    place_of_origin: 'Araucanía / Centro-Sur de Chile',
    region: 'Región por definir',
    coordinates: { lat: -33.5, lon: -70.7 },
  };

  assert.equal(computeMuseumDistanceKm({ ...mchapPiece, coordinates: null }), null);
  const origin = getOriginCoords(mchapPiece);
  assert.deepEqual(origin, [-33.5, -70.7]);
  const kmLocal = computeMuseumDistanceKm(mchapPiece);
  assert.ok(kmLocal !== null && kmLocal >= 0 && kmLocal < 150, `Expected Chilean piece near MCHAP (<150 km), got ${kmLocal}`);

  const zurichPiece = objects.find((o) => o.museum.id === 'rietberg');
  assert.ok(zurichPiece);
  const kmAtlantic = computeMuseumDistanceKm(zurichPiece);
  assert.ok(kmAtlantic !== null && kmAtlantic > 7000, `Expected transatlantic distance to Zürich (>7000 km), got ${kmAtlantic}`);
});

test('buildGeoCulturaRounds builds up to 5 multi-museum rounds with 4 distinct options each', () => {
  const mchapExtra: ArtworkObject = {
    ...objects[0],
    id: 'mchap-93192695',
    museum: { id: 'mchap', name: 'MCHAP', country: 'Chile' },
    culture: 'Mapuche',
    place_of_origin: 'Araucanía, Chile',
    region: 'Andes',
  };
  const bmaExtra: ArtworkObject = {
    ...objects[0],
    id: 'birmingham-bma-1962-cocijo',
    museum: { id: 'birmingham', name: 'Birmingham Museum of Art', country: 'EE. UU.' },
    culture: 'Zapoteca',
    place_of_origin: 'Oaxaca, México',
    region: 'Mesoamérica',
  };

  const rounds = buildGeoCulturaRounds([...objects, mchapExtra, bmaExtra], GEOCULTURA_ROUNDS_TOTAL, 42);
  assert.equal(rounds.length, 5);

  const museumIds = new Set(rounds.map((r) => r.artwork.museum.id));
  assert.ok(museumIds.size >= 3, `Expected rounds across at least 3 museums, got ${museumIds.size}`);

  const cultures = new Set(rounds.map((r) => normalizeGeoCulture(r.artwork.culture)));
  assert.equal(cultures.size, 5);

  for (const r of rounds) {
    assert.equal(r.options.length, 4);
    assert.equal(new Set(r.options).size, 4);
    assert.equal(r.options.includes(r.artwork.culture), true);
    assert.ok(r.km !== null && Number.isFinite(r.km) && r.km >= 0);
  }
});
