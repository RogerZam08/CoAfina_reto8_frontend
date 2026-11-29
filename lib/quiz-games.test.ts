import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { ArtworkObject } from './schema.ts';
import {
  buildQuizQuestions,
  evaluateQuizChoice,
  extractOriginCountry,
  QUIZ_ROUND_TOTAL,
} from './quiz-games.ts';

const rawJson = fs.readFileSync(path.resolve(process.cwd(), 'data/objects.json'), 'utf8');
const objects: ArtworkObject[] = JSON.parse(rawJson);

test('extractOriginCountry rejects unknown placeholders and maps canonical places', () => {
  assert.equal(extractOriginCountry('Origen sin especificar'), null);
  assert.equal(extractOriginCountry('Desconocida'), null);
  assert.equal(extractOriginCountry('Región del río Usumacinta, Guatemala o México'), null);
  assert.equal(extractOriginCountry('México, Guatemala'), null);
  assert.equal(extractOriginCountry('Costa sur del Perú, Nasca'), 'Perú');
  assert.equal(extractOriginCountry('Península de Santa Elena, Ecuador'), 'Ecuador');
});

test('GuessCulture quiz produces five questions with 4 unique non-unknown options', () => {
  const qs = buildQuizQuestions(objects, 'guess-culture', QUIZ_ROUND_TOTAL, 1);
  assert.equal(qs.length, QUIZ_ROUND_TOTAL);
  for (const q of qs) {
    assert.equal(q.options.length, 4);
    assert.equal(new Set(q.options).size, 4);
    assert.ok(q.options.includes(q.correctAnswer));
    assert.equal(q.options.some((o) => /desconocid/i.test(o)), false);
  }
});

test('WhereFrom quiz produces clean country options with no duplicates and valid artwork references', () => {
  const qs = buildQuizQuestions(objects, 'where-from', QUIZ_ROUND_TOTAL, 2);
  assert.equal(qs.length, 5);
  for (const q of qs) {
    assert.equal(q.options.length, 4);
    assert.equal(new Set(q.options).size, 4);
    assert.ok(q.options.includes(q.correctAnswer));
    assert.ok(q.artwork.id.length > 0);
  }
});

test('evaluateQuizChoice awards streak multipliers cleanly and resets streak on wrong answers', () => {
  const r1 = evaluateQuizChoice('Maya', 'Maya', 0, 0);
  assert.equal(r1.isCorrect, true);
  assert.equal(r1.pointsAwarded, 100);
  assert.equal(r1.nextStreak, 1);
  assert.equal(r1.nextScore, 100);

  const r3 = evaluateQuizChoice('Maya', 'Maya', 2, 200);
  assert.equal(r3.isCorrect, true);
  assert.equal(r3.pointsAwarded, 200);
  assert.equal(r3.nextStreak, 3);
  assert.equal(r3.nextScore, 400);

  const wrong = evaluateQuizChoice('Inca', 'Maya', 3, 400);
  assert.equal(wrong.isCorrect, false);
  assert.equal(wrong.pointsAwarded, 0);
  assert.equal(wrong.nextStreak, 0);
  assert.equal(wrong.nextScore, 400);
});

test('EN placeholders like Origin not specified are rejected cleanly in WhereFrom quiz', () => {
  assert.equal(extractOriginCountry('Origin not specified'), null);
  assert.equal(extractOriginCountry('Region pending attribution'), null);
  assert.equal(extractOriginCountry('Greater Antilles, Caribbean'), 'Caribe / Antillas');
});

test('el origen no convierte estilos en países ni confunde El Perú con el país', () => {
  assert.equal(extractOriginCountry('Central Andes, Wari style (600-1000)'), null);
  assert.equal(extractOriginCountry('Guatemala, Department of the Petén, El Perú'), 'Guatemala');
  assert.equal(extractOriginCountry('Isthmian Region, Panama-Costa Rica, Veraguas style'), null);
});

test('las variantes del nombre de una cultura no compiten en una ronda', () => {
  const labels = ['Cultura Chupícuaro', 'Chupícuaro', 'Nasca', 'Cultura Nazca', 'Maya', 'Valdivia'];
  const pieces = labels.map((culture, i) => ({ ...objects[0], culture, id: String(i) }));
  for (const q of buildQuizQuestions(pieces, 'guess-culture')) {
    assert.equal(new Set(q.options.map(s => s.replace('Cultura ', '').replace('Nazca', 'Nasca'))).size, 4);
  }
});

for (const mode of ['guess-culture', 'where-from'] as const) {
  test(`${mode}: exige cinco obras distintas y cuatro respuestas documentadas`, () => {
    const rounds = buildQuizQuestions(objects, mode);
    assert.equal(new Set(rounds.map(q => q.artwork.id)).size, 5);
    assert.deepEqual(buildQuizQuestions(rounds.slice(0, 4).map(q => q.artwork), mode), []);
    const uncertain = { ...objects[0], id: 'incierta', culture: 'Maya?', place_of_origin: 'México o Guatemala' };
    const withoutPhoto = { ...objects[0], id: 'sin-foto', image_full: '', image_fallback: '', image_thumb_400: '' };
    const sample = [...rounds.map(q => q.artwork), uncertain, withoutPhoto];
    const dealt = buildQuizQuestions(sample, mode);
    assert.equal(dealt.length, 5);
    for (const q of dealt) {
      assert.ok(!['incierta', 'sin-foto'].includes(q.artwork.id));
    }
  });
}

test('la atribución probable en la cartela tampoco sirve como respuesta cultural', () => {
  const piece = objects.find(o => o.id === 'rietberg-2025-498')!;
  const valid = buildQuizQuestions(objects, 'guess-culture').slice(0, 4).map(q => q.artwork);
  assert.deepEqual(buildQuizQuestions([...valid, piece], 'guess-culture'), []);
});

test('ambas trivias dan turno a los museos elegibles con una misma semilla reproducible', () => {
  for (const mode of ['guess-culture', 'where-from'] as const) {
    for (const seed of [1, 2, 97]) {
      const deal = buildQuizQuestions(objects, mode, 5, seed);
      assert.equal(new Set(deal.map(q => q.artwork.museum.id)).size, 2);
      assert.deepEqual(deal, buildQuizQuestions(objects, mode, 5, seed));
    }
  }
});
