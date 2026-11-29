import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { ArtworkObject } from './schema';
import {
  DOOR_TIMING_BUDGET,
  MAP_JOURNEY_DURATION_MS,
  evaluateMapJourneyChapter,
  buildFirstPersonMapChapters,
  resolveMapDockSlot,
} from './map-journey';
import {
  computeDetailJourneyState,
  buildFirstPersonDetailChapters,
  buildTransparentCardData,
} from './detail-journey';
const objectsPath = path.resolve(process.cwd(), 'data/objects.json');
const objects: ArtworkObject[] = JSON.parse(fs.readFileSync(objectsPath, 'utf-8'));

test('v7 Fix 1: Door timing budgets stay strictly under 1.2s for drag-end and click-to-open', () => {
  const dragEndToClickable =
    DOOR_TIMING_BUDGET.dwellGateMs +
    DOOR_TIMING_BUDGET.coverStaggerMs * 2 +
    DOOR_TIMING_BUDGET.coverTransitionMs;
  const clickToClickable =
    DOOR_TIMING_BUDGET.clickReplayMs + dragEndToClickable;

  assert.ok(
    dragEndToClickable <= DOOR_TIMING_BUDGET.maxDragEndToClickableMs,
    `dragEndToClickable (${dragEndToClickable}ms) must be <= 1200ms`
  );
  assert.ok(
    clickToClickable <= DOOR_TIMING_BUDGET.maxDragEndToClickableMs,
    `clickToClickable (${clickToClickable}ms) must be <= 1200ms`
  );
});

test('v7 Fix 5: Map journey runs 6 seconds across 3 chapters with 400ms boundary pauses and monotonic progress', () => {
  assert.equal(MAP_JOURNEY_DURATION_MS, 6000);

  const samples = [0, 800, 1700, 2000, 3000, 3750, 4000, 5200, 6000];
  let prevArcT = -1;
  let prevPct = -1;

  for (const ms of samples) {
    const ev = evaluateMapJourneyChapter(ms);
    assert.ok(ev.arcT >= prevArcT, `arcT regressed at ${ms}ms`);
    assert.ok(ev.headerPct >= prevPct, `headerPct regressed at ${ms}ms`);
    prevArcT = ev.arcT;
    prevPct = ev.headerPct;
  }

  assert.equal(evaluateMapJourneyChapter(500).chapterIdx, 0);
  assert.equal(evaluateMapJourneyChapter(1700).inBoundaryPause, true);
  assert.equal(evaluateMapJourneyChapter(2100).chapterIdx, 1);
  assert.equal(evaluateMapJourneyChapter(3750).inBoundaryPause, true);
  assert.equal(evaluateMapJourneyChapter(4100).chapterIdx, 2);
  assert.equal(evaluateMapJourneyChapter(6000).completed, true);
  assert.equal(evaluateMapJourneyChapter(6000).headerPct, 100);
});

test('v7 Fix 5: Single bottom-left dock slot strictly prioritizes journey > crowd > pin', () => {
  assert.equal(
    resolveMapDockSlot({ journeyOpen: true, activeCrowdId: 'crowd-1', selectedPinId: 'pin-1' }),
    'journey'
  );
  assert.equal(
    resolveMapDockSlot({ journeyOpen: false, activeCrowdId: 'crowd-1', selectedPinId: 'pin-1' }),
    'crowd'
  );
  assert.equal(
    resolveMapDockSlot({ journeyOpen: false, activeCrowdId: null, selectedPinId: 'pin-1' }),
    'pin'
  );
  assert.equal(
    resolveMapDockSlot({ journeyOpen: false, activeCrowdId: null, selectedPinId: null }),
    'none'
  );
});

test('v7 Fix 4: Detail journey progress computes strictly monotonic pathLength and activeStep 0..3', () => {
  const points = [0, 0.2, 0.25, 0.49, 0.5, 0.74, 0.75, 0.99, 1];
  const expectedSteps = [0, 0, 1, 1, 2, 2, 3, 3, 3];
  let prevLen = -1;

  points.forEach((p, idx) => {
    const st = computeDetailJourneyState(p);
    assert.ok(st.pathLength >= prevLen);
    assert.equal(st.activeStep, expectedSteps[idx]);
    prevLen = st.pathLength;
  });
});

test('v7 Idea #2 & #4: First-person chapters and Ficha transparente redactions use only verified JSON facts', () => {
  const cleveland = objects.find((o) => o.id === 'cleveland-1962-32')!;
  const valdivia = objects.find((o) => o.id === 'rietberg-2025-614')!;
  const chupicuaro = objects.find((o) => o.id === 'rietberg-2025-498')!;

  const mapCh = buildFirstPersonMapChapters(cleveland);
  assert.equal(mapCh.length, 3);
  assert.match(mapCh[0].caption, /^Nací en /);
  assert.match(mapCh[2].caption, /1962\.32/);

  const detailCh = buildFirstPersonDetailChapters(valdivia);
  assert.equal(detailCh.length, 4);
  assert.match(detailCh[0].firstPersonLine, /Valdivia/);

  const cardCleveland = buildTransparentCardData(cleveland);
  assert.ok(cardCleveland.redactions.some((r) => /Wikidata/i.test(r.label)));

  const cardValdivia = buildTransparentCardData(valdivia);
  assert.ok(cardValdivia.redactions.some((r) => r.stamp === 'CORREGIDO'));

  const cardChup = buildTransparentCardData(chupicuaro);
  assert.ok(cardChup.redactions.some((r) => r.stamp === 'INCOMPLETO'));
});
