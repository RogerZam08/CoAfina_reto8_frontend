import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { ArtworkObject } from './schema.ts';
import {
  computeExplorerProfile,
  getExplorerQuizQuestions,
  createInitialChallengeState,
  decodeGalleryShareParam,
  encodeGalleryShareParam,
  evaluateChallengeRound,
  expireGraceWindow,
  getChallengeRating,
  stepRollingScore,
} from './explorer-game.ts';

const objects: ArtworkObject[] = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'data/objects.json'), 'utf8')
);

test('Night Drive challenge awards +100 origin +100 museum and increments combo every 2 streak up to x5', () => {
  let state = createInitialChallengeState();
  const maya = objects.find((o) => o.id === 'cleveland-1962-32')!;

  // Hit 1: streak 1 -> combo x1 -> +200
  const r1 = evaluateChallengeRound(state, maya, 'Mesoamérica', 'cleveland');
  assert.equal(r1.awardedPoints, 200);
  assert.equal(r1.nextState.combo, 1);
  state = r1.nextState;

  // Hit 2: streak 2 -> combo x2 -> +400
  const r2 = evaluateChallengeRound(state, maya, 'Mesoamérica', 'cleveland');
  assert.equal(r2.awardedPoints, 400);
  assert.equal(r2.nextState.combo, 2);
  state = r2.nextState;

  // Miss enters 2s grace window first, then expires to PISTA PERDIDA
  const r3 = evaluateChallengeRound(state, maya, 'Andes', 'rietberg');
  assert.equal(r3.nextState.graceActive, true);
  assert.equal(r3.nextState.lastOutcome, 'grace');
  const expired = expireGraceWindow(r3.nextState);
  assert.equal(expired.combo, 1);
  assert.equal(expired.streak, 0);
  assert.equal(expired.lastOutcome, 'lost');
});

test('Rolling score closes ~1/6 of the gap per frame and rating ladder classifies scores', () => {
  assert.equal(stepRollingScore(0, 600), 100);
  assert.equal(stepRollingScore(599, 600), 600);
  assert.equal(getChallengeRating(600), 'BUEN RASTRO');
  assert.equal(getChallengeRating(1200), 'GRAN RASTRO');
  assert.equal(getChallengeRating(1800), 'EXPEDICIÓN PERFECTA');
});

test('Delta explorer quiz maps answers to a real filtered Collection route with verified counts', () => {
  const result = computeExplorerProfile(['oro-textil', 'oro-textil', 'maya-piedra'], objects);
  assert.equal(result.id, 'oro-textil');
  assert.equal(result.routeTitle, 'Ruta del Oro y el Textil');
  assert.ok(result.matchCount > 0);
  assert.ok(result.collectionUrl.startsWith('/collection?'));
});

test('UNESCO custom gallery share parameter encodes and decodes cleanly', () => {
  const encoded = encodeGalleryShareParam({
    name: 'Oro y Barro Andino',
    objectIds: ['rietberg-2025-614', 'cleveland-1954-588'],
  });
  const decoded = decodeGalleryShareParam(encoded);
  assert.deepEqual(decoded, {
    name: 'Oro y Barro Andino',
    objectIds: ['rietberg-2025-614', 'cleveland-1954-588'],
  });

  const oversizedIds = Array.from({ length: 40 }, (_, i) => `id-${i + 1}`).join(',');
  const longName = 'Galería '.repeat(12);
  const capped = decodeGalleryShareParam(`${longName}|${oversizedIds}`);
  assert.ok(capped);
  assert.equal(capped.name.length, 48);
  assert.equal(capped.objectIds.length, 25);
  assert.equal(capped.objectIds[24], 'id-25');
});

test('el perfil presenta cinco preguntas bilingües y quince elecciones con una obra real', () => {
  const es = getExplorerQuizQuestions('es');
  const en = getExplorerQuizQuestions('en');
  assert.equal(es.length, 5);
  assert.equal(en.length, 5);
  for (const [i, question] of es.entries()) {
    assert.notEqual(question.prompt, en[i].prompt);
    assert.equal(new Set(question.choices.map(c => c.pointsTo)).size, 3);
    for (const [j, choice] of question.choices.entries()) {
      assert.ok(objects.find(art => art.id === choice.artworkId)?.image_thumb_400);
      assert.equal(en[i].choices[j].pointsTo, choice.pointsTo);
    }
  }
});
