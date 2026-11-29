import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  CSS_KEYFRAMES,
  DEFAULT_CYCLE_MS,
  MAX_CYCLE_MS,
  MIN_CYCLE_MS,
  STANCE_FRACTION,
  buildCrowdWalkCss,
  cycleMsForSpeed,
  measureCycle,
  strideLengthPx,
  walkSpeedPxPerSec,
} from './walk-cycle';
import { DOOR_DAMASK_WALKERS, computeCrossingSec, crossingDistancePx } from '../src/components/LivingDamask';

const metrics = measureCycle();

test('T-015 walk cycle: stance foot is planted and never sinks into the ground', () => {
  assert.equal(STANCE_FRACTION, 0.5);
  assert.ok(metrics.stanceSlipU < 1e-6, `stance slip ${metrics.stanceSlipU}u`);
  assert.ok(metrics.groundPenetrationU < 0.05, `ground penetration ${metrics.groundPenetrationU}u`);
});

test('T-015 walk cycle: foot lifts 13-15% and the body bobs 3-4% twice per cycle (two26)', () => {
  assert.ok(metrics.footLiftRatio >= 0.13 && metrics.footLiftRatio <= 0.15, `lift ${metrics.footLiftRatio}`);
  assert.ok(metrics.bobRatio >= 0.03 && metrics.bobRatio <= 0.04, `bob ${metrics.bobRatio}`);
  assert.equal(metrics.bobsPerCycle, 2);
});

test('T-015 walk cycle: joint ranges stay anatomical', () => {
  const [kMin, kMax] = metrics.rangeDeg.knee;
  assert.ok(kMin >= 0, 'knee never hyperextends');
  assert.ok(kMax <= 110, `knee flexion ${kMax}`);
  const [tMin, tMax] = metrics.rangeDeg.thigh;
  assert.ok(tMax - tMin >= 40 && tMax - tMin <= 68, `thigh swing ${tMin}..${tMax}`);
  const [sMin, sMax] = metrics.rangeDeg.shoulder;
  assert.ok(sMin <= -20 && sMax >= 20 && sMax <= 26, 'arms swing about ±24° (dontlookup ±26°)');
});

test('T-015 anti-slide: speed = stride / stance duration, and back again', () => {
  assert.ok(DEFAULT_CYCLE_MS >= MIN_CYCLE_MS && DEFAULT_CYCLE_MS <= MAX_CYCLE_MS);
  const v = walkSpeedPxPerSec(84, 1200);
  assert.ok(Math.abs(v - strideLengthPx(84) / 0.6) < 1e-9);
  assert.ok(Math.abs(cycleMsForSpeed(84, v) - 1200) < 1e-9);
});

test('T-015 door walkers cross the room at their no-slide speed', () => {
  for (const w of DOOR_DAMASK_WALKERS) {
    assert.ok(w.cycleMs >= MIN_CYCLE_MS && w.cycleMs <= MAX_CYCLE_MS, `${w.id} cycle ${w.cycleMs}`);
    const sec = computeCrossingSec(w, 1440);
    const distance = crossingDistancePx(w.size, 1440);
    assert.equal(distance, 1440 + w.size + 48, 'same path the CSS keyframes travel');
    assert.ok(Math.abs(distance / sec - walkSpeedPxPerSec(w.size, w.cycleMs)) < 1e-9);
  }
});

test('T-015 generated CSS is in sync with lib/walk-cycle.ts', () => {
  const css = fs.readFileSync(path.join(import.meta.dirname, '../src/styles/crowd-walk.css'), 'utf8');
  assert.equal(css, buildCrowdWalkCss(), 'run: npx tsx scripts/gen-crowd-walk-css.ts');
  const thigh = css.slice(css.indexOf('@keyframes cw-thigh {'), css.indexOf('\n}\n', css.indexOf('@keyframes cw-thigh {')));
  assert.equal((thigh.match(/% \{/g) ?? []).length, CSS_KEYFRAMES + 1, 'one keyframe per pose plus the closing 100%');
});
