import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { ArtworkObject } from './schema.ts';
import {
  GEOCULTURA_ROUNDS_TOTAL,
  buildGeoCulturaRounds,
  computeMuseumDistanceKm,
  buildCultureRegionIndex,
  explainGeoCulturaAnswer,
  getOriginCoords,
  isGeoCulturaCorrect,
  isGeoCulturaEligible,
  normalizeGeoCulture,
  scoreGeoCulturaAnswer,
  summarizeGeoCultura,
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

function piece(over: Partial<ArtworkObject>): ArtworkObject {
  return { ...objects[0], ...over };
}

test('T-080 · solo entran piezas con cultura, región y museo verificados', () => {
  const base = objects.find((o) => o.museum.id === 'cleveland' && o.region === 'Mesoamérica');
  assert.ok(base);
  assert.equal(isGeoCulturaEligible(base), true);
  assert.equal(isGeoCulturaEligible({ ...base, region: 'Región por definir' }), false);
  assert.equal(isGeoCulturaEligible({ ...base, museum: { ...base.museum, id: 'museo-sin-ubicacion' } as unknown as ArtworkObject['museum'] }), false);
  assert.equal(isGeoCulturaEligible({ ...base, culture: 'Sin atribución' }), false);
  assert.equal(isGeoCulturaEligible({ ...base, culture: 'Andes Centrales' }), false, 'una región no es una cultura');
  assert.equal(isGeoCulturaEligible({ ...base, culture: 'Policromo Papagayo' }), false, 'un estilo cerámico no es una cultura');
  assert.equal(isGeoCulturaEligible({ ...base, image_thumb_400: '', image_full: '' }), false);

  const rounds = buildGeoCulturaRounds(
    [...objects, { ...base, id: 'x-sin-region', culture: 'Inventada', region: 'Región por definir' }],
    GEOCULTURA_ROUNDS_TOTAL,
    7
  );
  for (const r of rounds) {
    assert.notEqual(r.artwork.region, 'Región por definir');
    assert.ok(r.options.every((o) => o !== 'Inventada'), 'una cultura sin región no se ofrece como opción');
  }
});

test('T-080 · puntuación del equipo: 200 por acierto y +50 por racha; el fallo reinicia', () => {
  assert.deepEqual(scoreGeoCulturaAnswer(true, 0), { points: 200, streak: 1 });
  assert.deepEqual(scoreGeoCulturaAnswer(true, 1), { points: 250, streak: 2 });
  assert.deepEqual(scoreGeoCulturaAnswer(true, 3), { points: 350, streak: 4 });
  assert.deepEqual(scoreGeoCulturaAnswer(false, 4), { points: 0, streak: 0 });
});

test('T-080 · la explicación dice por qué: otra región, misma región o acierto', () => {
  const maya = piece({ id: 'a', culture: 'Maya', region: 'Mesoamérica', museum: { id: 'cleveland', name: 'CMA', country: 'EE. UU.' } });
  const azteca = piece({ id: 'b', culture: 'Azteca (Mexica)', region: 'Mesoamérica', museum: { id: 'cleveland', name: 'CMA', country: 'EE. UU.' } });
  const moche = piece({ id: 'c', culture: 'Moche', region: 'Andes', museum: { id: 'rietberg', name: 'Rietberg', country: 'Suiza' } });
  const index = buildCultureRegionIndex([maya, azteca, moche]);
  assert.equal(index.get('moche'), 'Andes');
  assert.equal(index.get('azteca'), 'Mesoamérica');

  const round = { artwork: maya };
  assert.deepEqual(explainGeoCulturaAnswer(round, 'Cultura Maya', index), { kind: 'correct' });
  assert.equal(isGeoCulturaCorrect(round, 'maya '), true);
  assert.deepEqual(explainGeoCulturaAnswer(round, 'Moche', index), { kind: 'other-region', chosenRegion: 'Andes' });
  assert.deepEqual(explainGeoCulturaAnswer(round, 'Azteca (Mexica)', index), { kind: 'same-region' });
  assert.deepEqual(explainGeoCulturaAnswer(round, 'Olmeca', index), { kind: 'region-unknown' });
});

test('T-080 · resumen: aciertos, mejor racha y solo las distancias conocidas', () => {
  const a = piece({ id: 'a' });
  const s = summarizeGeoCultura([
    { artwork: a, chosen: 'x', correct: true, km: 1000 },
    { artwork: a, chosen: 'x', correct: true, km: null },
    { artwork: a, chosen: 'x', correct: false, km: 500 },
    { artwork: a, chosen: 'x', correct: true, km: 250 },
  ]);
  assert.deepEqual(s, { hits: 3, total: 4, bestStreak: 2, knownKm: 1750, knownKmCount: 3 });
});

test('T-080 · cada ronda trae al menos una cultura vecina de la misma región si existe', () => {
  const mk = (id: string, culture: string, region: ArtworkObject['region']) =>
    piece({ id, culture, region, museum: { id: 'rietberg', name: 'Rietberg', country: 'Suiza' } });
  const pool = [
    mk('m1', 'Maya', 'Mesoamérica'), mk('m2', 'Olmeca', 'Mesoamérica'), mk('m3', 'Azteca', 'Mesoamérica'),
    mk('a1', 'Moche', 'Andes'), mk('a2', 'Inca', 'Andes'), mk('a3', 'Chimú', 'Andes'), mk('a4', 'Nasca', 'Andes'),
  ];
  for (const seed of [1, 2, 3, 4, 5]) {
    for (const r of buildGeoCulturaRounds(pool, 5, seed)) {
      const sameRegion = r.options.filter(
        (o) => o !== r.artwork.culture && pool.find((p) => p.culture === o)?.region === r.artwork.region
      );
      assert.ok(sameRegion.length >= 1, `ronda ${r.artwork.culture} sin vecina (semilla ${seed})`);
    }
  }
});
