import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { ArtworkObject } from './schema.ts';
import {
  buildMapCrowdFigures,
  createGuardianInitialState,
  dropGuardianPistaOnFigure,
  tickGuardianState,
  getGuardianRating,
  GUARDIAN_MAX_LOST,
  GUARDIAN_PISTA_COST,
} from './guardian-game.ts';
import { computeWheelZoom } from './map-wheel.ts';
import { getObjectSwatches } from './swatches.ts';

const objectsPath = path.resolve(process.cwd(), 'data/objects.json');
const objects: ArtworkObject[] = JSON.parse(fs.readFileSync(objectsPath, 'utf-8'));

test('Map wheel helper zooms in on negative deltaY, zooms out on positive deltaY, and clamps cleanly', () => {
  assert.equal(computeWheelZoom(1, -120), 1.2);
  assert.equal(computeWheelZoom(1.6, 120), 1.4);
  assert.equal(computeWheelZoom(1, 120), 1);
  assert.equal(computeWheelZoom(2.6, -120), 2.6);
  assert.equal(computeWheelZoom(1.4, 0), 1.4);
});

test('Unified Map marker system builds all 19 verified figures with yellow, blue, and red states', () => {
  const figures = buildMapCrowdFigures(objects, new Set());
  assert.equal(figures.length, 19);

  const states = new Set(figures.map((f) => f.state));
  assert.ok(states.has('yellow'), 'Must include at least one yellow metadata-gap figure');
  assert.ok(states.has('blue'), 'Must include at least one blue stamped figure');
  assert.ok(states.has('red'), 'Must include at least one red contested/incomplete provenance figure');

  const ids = new Set(objects.map((o) => o.id));
  for (const fig of figures) {
    assert.ok(ids.has(fig.objectId));
    assert.ok(fig.factBubble.length > 15);
    assert.ok(!/invented|placeholder|lorem/i.test(fig.factBubble));
  }
});

test('Guardián v6 interactive tutorial pauses timer until first yellow drop, then direct clicks win at 19/19', () => {
  let state = createGuardianInitialState(objects, 'playing', { tutorial: true });
  assert.equal(state.targetCount, 19);
  assert.equal(state.tutorialActive, true);
  assert.ok(state.tutorialTargetId);

  // Timer must stay frozen during tutorial before first drop
  const tickedDuringTutorial = tickGuardianState(state, 5);
  assert.equal(tickedDuringTutorial.timeRemaining, state.timeRemaining);
  assert.equal(tickedDuringTutorial.elapsedSec, 0);

  // Clicking the highlighted yellow figure ends tutorial, spends 15 attention, awards +100
  const firstDrop = dropGuardianPistaOnFigure(state, state.tutorialTargetId!);
  assert.equal(firstDrop.outcome, 'rescued');
  assert.equal(firstDrop.pointsAwarded, 100);
  assert.equal(firstDrop.nextState.tutorialActive, false);
  assert.equal(firstDrop.nextState.resolvedCount, 1);

  // Clicking an already-rescued blue figure costs 0 attention and shows "Esa ya está rescatada"
  const attBefore = firstDrop.nextState.attention;
  const repeatDrop = dropGuardianPistaOnFigure(firstDrop.nextState, state.tutorialTargetId!);
  assert.equal(repeatDrop.outcome, 'already-rescued');
  assert.equal(repeatDrop.nextState.attention, attBefore);
  assert.match(repeatDrop.nextState.lastPop?.text ?? '', /ya está rescatada/i);

  // Rescue remaining 18 figures directly -> win state
  state = firstDrop.nextState;
  for (const fig of state.figures) {
    if (state.phase !== 'playing') break;
    const current = state.figures.find((f) => f.id === fig.id)!;
    if (current.status !== 'pending') continue;
    state = { ...state, attention: 100 };
    const res = dropGuardianPistaOnFigure(state, fig.id);
    assert.equal(res.outcome, 'rescued');
    assert.ok(res.pointsAwarded >= 100);
    state = res.nextState;
  }

  assert.equal(state.phase, 'won');
  assert.equal(state.resolvedCount, 19);
  assert.equal(state.lostCount, 0);
  assert.equal(
    getGuardianRating(state.score, state.resolvedCount, state.targetCount, state.lostCount),
    '¡EXPEDICIÓN COMPLETA!'
  );
});

test('Guardián v6 loses when EN EL MUSEO lostCount reaches GUARDIAN_MAX_LOST and rejects drop below Pista cost', () => {
  let state = createGuardianInitialState(objects, 'playing', { tutorial: false });

  // Insufficient attention does not drop
  const lowAtt = dropGuardianPistaOnFigure({ ...state, attention: GUARDIAN_PISTA_COST - 1 }, state.figures[0].id);
  assert.equal(lowAtt.outcome, 'no-attention');

  // Advance simulation without rescuing -> figures arrive at museum and increment integer lostCount
  for (let i = 0; i < 120 && state.phase === 'playing'; i++) {
    state = tickGuardianState(state, 1);
  }
  assert.equal(state.phase, 'lost');
  assert.ok(state.lostCount >= GUARDIAN_MAX_LOST || state.timeRemaining === 0);
  assert.equal(getGuardianRating(0, 0, 19, GUARDIAN_MAX_LOST), '¡SE PERDIÓ EL RASTRO!');
});

test('All 19 objects have verified 3-colour hex swatches without runtime computation', () => {
  for (const obj of objects) {
    const sw = getObjectSwatches(obj.id, obj.dominant_tone);
    assert.equal(sw.length, 3);
    for (const hex of sw) {
      assert.match(hex, /^#[0-9a-f]{6}$/i);
    }
  }
});
