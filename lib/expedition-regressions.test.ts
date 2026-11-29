import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { ArtworkObject } from './schema';
import { buildMapCrowdFigures } from './guardian-game';
import {
  GEO_DROP_ZONES,
  advanceGeographyRound,
  createGeographyDragState,
  evaluateGeographyDrop,
} from './explorer-game';
import { computeWheelZoom } from './map-wheel';
import { getObjectSwatches } from './swatches';
import { computeRibbonPausedState } from '../src/components/ExpeditionThread';
import {
  FOOTER_CROWD_19,
  FOOTER_LOOP_DURATION_SEC,
  FOOTER_WALK_SPEED_PX_S,
  computeFooterTrackHalfWidthPx,
  footerCycleMs,
} from '../src/components/layout/SiteFooter';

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

test('Geography v9 one-journey flow: origin pin emits no duplicate feedback & pulses museum targets, Amazonía stays quiet', () => {
  assert.equal(GEO_DROP_ZONES.length, 6);
  const amazonia = GEO_DROP_ZONES.find((z) => z.id === 'region:Amazonía')!;
  assert.ok(amazonia.y >= 420, 'Amazonía must sit out of the main origin-to-museum drag corridor');

  let state = createGeographyDragState(6, false);

  const maya = objects.find((o) => o.id === 'cleveland-1962-32')!;
  const valdivia = objects.find((o) => o.id === 'rietberg-2025-614')!;
  const taino = objects.find((o) => o.id === 'cleveland-1995-244')!;

  // Wrong drop on Amazonía triggers honest 0-objects message + shake + streak 0
  const wrongAmz = evaluateGeographyDrop(state, maya, 'region:Amazonía');
  assert.equal(wrongAmz.correct, false);
  assert.equal(wrongAmz.nextState.streak, 0);
  assert.equal(wrongAmz.nextState.shakeSeq, 1);
  assert.match(wrongAmz.nextState.lastFeedback ?? '', /Amazonía tiene 0 obras/i);
  state = wrongAmz.nextState;

  // Complete 3 rounds cleanly -> origin pin clears lastFeedback & bumps museumPulseSeq; museum reveals first-person line
  let pulseSeq = state.museumPulseSeq;
  for (const art of [maya, valdivia, taino]) {
    const step1 = evaluateGeographyDrop(state, art, `region:${art.region}`);
    assert.equal(step1.correct, true);
    assert.equal(step1.nextState.stage, 'museum');
    assert.equal(step1.nextState.lastFeedback, null, 'Origin pin must NOT render a duplicate text prompt');
    assert.equal(step1.nextState.museumPulseSeq, pulseSeq + 1, 'Origin pin must pulse museum targets once');
    pulseSeq = step1.nextState.museumPulseSeq;
    state = step1.nextState;

    const step2 = evaluateGeographyDrop(state, art, `museum:${art.museum.id}`);
    assert.equal(step2.correct, true);
    assert.equal(step2.nextState.stage, 'revealed');
    assert.match(step2.nextState.lastFeedback ?? '', /Procedencia/);
    state = advanceGeographyRound(step2.nextState);
  }

  assert.equal(state.streak, 3);
  assert.equal(state.exploradorBadgeUnlocked, true);
  assert.equal(state.score, 600);
});

test('Timeline reserves progress for the chapter zigzag and exposes era navigation (T-037)', () => {
  const timelineSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/routes/TimelinePage.tsx'),
    'utf-8'
  );
  const threadSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/ExpeditionThread.tsx'),
    'utf-8'
  );
  const forbiddenSliderId = ['timeline', 'range'].join('-');
  assert.equal(timelineSrc.includes(forbiddenSliderId), false, 'Range slider testid must be deleted');
  assert.equal(/type="range"/.test(timelineSrc), false, 'No range input slider allowed on Timeline');
  assert.doesNotMatch(timelineSrc, /ProgressTrack|timeline-sticky-track/);
  assert.match(timelineSrc, /<TimelineRouteInk /);
  assert.match(timelineSrc, /<nav aria-label={copy.navAria}/);
  assert.match(fs.readFileSync(path.resolve(process.cwd(), "lib/copy-timeline.ts"), "utf-8"), /navAria: .Épocas./);
  assert.equal(/variant="timeline"/.test(timelineSrc), false, 'Vertical thread must be gone from Timeline');
  assert.equal(/variant === 'timeline'/.test(threadSrc), false, 'Unused timeline variant removed');
});

test('Ribbon v9 preserves invisible pause under all 3 conditions (hover/focus, reduced-motion, off-screen)', () => {
  assert.equal(
    computeRibbonPausedState({ prefersReduced: false, hoveredOrFocused: false, isOnScreen: true }),
    false
  );
  assert.equal(
    computeRibbonPausedState({ prefersReduced: false, hoveredOrFocused: true, isOnScreen: true }),
    true
  );
  assert.equal(
    computeRibbonPausedState({ prefersReduced: true, hoveredOrFocused: false, isOnScreen: true }),
    true
  );
  assert.equal(
    computeRibbonPausedState({ prefersReduced: false, hoveredOrFocused: false, isOnScreen: false }),
    true
  );
});

test('Living Footer procession has 19 crafted figures (56px lead, 40-48px companions), size-derived walk cycles, irregular clusters, and a seamless loop at walking speed', () => {
  assert.equal(FOOTER_CROWD_19.length, 19);
  assert.ok(
    Math.abs(FOOTER_LOOP_DURATION_SEC - computeFooterTrackHalfWidthPx() / FOOTER_WALK_SPEED_PX_S) < 1e-9,
    'Loop duration must be half the track at the walking speed'
  );

  const lead = FOOTER_CROWD_19[0];
  assert.equal(lead.size, 56, 'Lead figure must be 56px');

  const companions = FOOTER_CROWD_19.slice(1);
  for (const c of companions) {
    assert.ok(c.size >= 40 && c.size <= 48, `Companion size ${c.size}px must be 40-48px`);
  }

  const cycles = FOOTER_CROWD_19.map((f) => footerCycleMs(f));
  for (const c of cycles) {
    assert.ok(c >= 960 && c <= 1600, `Footer walk cycle ${c.toFixed(0)}ms must stay within 960-1600ms`);
  }
  assert.ok(new Set(cycles.map((c) => Math.round(c))).size >= 3, 'Footer figures must not march in lockstep');

  const gaps = new Set(FOOTER_CROWD_19.map((f) => f.gapAfterPx));
  assert.ok(gaps.size >= 4, 'Footer procession must use staggered irregular cluster gaps');

  const halfWidth = computeFooterTrackHalfWidthPx();
  assert.ok(halfWidth >= 1200, `Seamless track half-width (${halfWidth}px) must comfortably span desktop width`);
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
