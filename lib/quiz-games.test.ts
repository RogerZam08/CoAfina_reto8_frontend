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
  assert.equal(extractOriginCountry('Costa sur del Perú, Nasca'), 'Perú');
  assert.equal(extractOriginCountry('Península de Santa Elena, Ecuador'), 'Ecuador');
});

test('GuessCulture quiz produces up to 10 questions with 4 unique non-unknown options', () => {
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
  assert.ok(qs.length >= 6 && qs.length <= QUIZ_ROUND_TOTAL);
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
