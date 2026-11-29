import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  BOOM_EASE,
  SCRUB_SPRING,
  backOut,
  backOutBezier,
  bezierYAtLinearX,
  bubbleTiltDeg,
  latchPaint,
  overdampedSettleS,
  timelineProgressLabel,
} from './timeline-boom';

test('T-017: back.out(s) equals cubic-bezier(1/3, (s+3)/3, 2/3, 1) at every t', () => {
  for (const s of [1.4, 2, 2.5, 3.5]) {
    const curve = backOutBezier(s);
    const gsap = backOut(s);
    for (let i = 0; i <= 100; i++) {
      const t = i / 100;
      assert.ok(Math.abs(bezierYAtLinearX(curve, t) - gsap(t)) < 1e-12, `s=${s} t=${t}`);
    }
  }
  assert.deepEqual(
    BOOM_EASE.map((v) => Number(v.toFixed(3))),
    [0.333, 2.167, 0.667, 1]
  );
});

test('T-017: back.out(3.5) peaks ≈1.31 like the measured Two26 balloon (1.29–1.31)', () => {
  const f = backOut(3.5);
  let peak = 0;
  for (let i = 0; i <= 1000; i++) peak = Math.max(peak, f(i / 1000));
  assert.ok(peak > 1.29 && peak < 1.33, `peak=${peak}`);
  // −5° de rotación final ⇒ pico ≈ −6,5° (medido −6,4…−6,6°)
  assert.ok(Math.abs(-5 * peak - -6.55) < 0.15);
});

test('T-017: balloon tilt is −5° from 1024 px and −2° below', () => {
  assert.equal(bubbleTiltDeg(1440), -5);
  assert.equal(bubbleTiltDeg(1024), -5);
  assert.equal(bubbleTiltDeg(1023), -2);
  assert.equal(bubbleTiltDeg(390), -2);
});

test('T-017: painted text only moves forward (scrolling up never un-paints)', () => {
  let paint = 18;
  for (const reading of [10, 30, 55, 40, 20, 70, 0, 120]) {
    const next = latchPaint(paint, reading);
    assert.ok(next >= paint);
    paint = next;
  }
  assert.equal(paint, 100);
  assert.equal(latchPaint(18, -50), 18);
});

test('T-017: scroll drift spring settles in ≈1.2 s like Two26 scrub 1.2', () => {
  const settle = overdampedSettleS(SCRUB_SPRING);
  assert.ok(settle > 1.1 && settle < 1.35, `settle=${settle}`);
});

test('T-017: progress label reads percent and chapter', () => {
  assert.equal(
    timelineProgressLabel(34.6, 1, 6, 'Preclásico tardío'),
    '35 %, capítulo 2 de 6: Preclásico tardío'
  );
  assert.equal(timelineProgressLabel(140, 5, 6, 'X'), '100 %, capítulo 6 de 6: X');
});

test('T-037: el recorrido dibuja un solo zigzag entre capítulos', () => {
  const src = fs.readFileSync(path.resolve(process.cwd(), 'src/routes/TimelinePage.tsx'), 'utf-8');
  assert.equal(src.includes('ExpeditionThread'), false, 'vertical thread must be gone');
  assert.equal(/variant="timeline"/.test(src), false);
  assert.equal((src.match(/<TimelineRouteInk\b/g) ?? []).length, 1, 'un recorrido ilustrado');
});
