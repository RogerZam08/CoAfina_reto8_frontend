import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { ArtworkObject } from './schema';
import { resolveActiveJourneyTarget } from './map-journey';
import {
  consumeRouteTransitionIntent,
  setRouteTransitionIntent,
} from './view-transition';
import {
  applyScrollEraReading,
  beginTimelineJump,
  computeLinearRailScale,
  endTimelineJump,
} from './timeline-jump';
import {
  computeDisplayedImageRect,
  getFocalPreset,
  mapImageBoxToStagePx,
  mapImageOriginToStagePct,
  mapStagePointerToImageFrac,
} from './focal';

const objectsPath = path.resolve(process.cwd(), 'data/objects.json');
const objects: ArtworkObject[] = JSON.parse(fs.readFileSync(objectsPath, 'utf-8'));

test('Fix 1: Map journey target resolves strictly per region (Andes -> Mesoamérica -> Caribe) without stale Andes lock', () => {
  const andesTarget = resolveActiveJourneyTarget({
    selectedRegion: 'Andes',
    selectedPinId: null,
    objects,
  });
  assert.ok(andesTarget);
  assert.equal(andesTarget.region, 'Andes');

  // After playing Andes, switching region clears pin & stale artwork -> Mesoamérica MUST return a Mesoamérica object
  const mesoTarget = resolveActiveJourneyTarget({
    selectedRegion: 'Mesoamérica',
    selectedPinId: null,
    objects,
  });
  assert.ok(mesoTarget);
  assert.equal(mesoTarget.region, 'Mesoamérica');
  assert.notEqual(mesoTarget.id, andesTarget.id);

  // Switching to Caribe MUST return the Taíno Caribe object
  const caribeTarget = resolveActiveJourneyTarget({
    selectedRegion: 'Caribe',
    selectedPinId: null,
    objects,
  });
  assert.ok(caribeTarget);
  assert.equal(caribeTarget.region, 'Caribe');
  assert.equal(caribeTarget.id, 'cleveland-1995-244');

  // Explicit pin overrides region
  const explicitPin = resolveActiveJourneyTarget({
    selectedRegion: 'Andes',
    selectedPinId: 'rietberg-2025-936',
    objects,
  });
  assert.equal(explicitPin?.id, 'rietberg-2025-936');
});

test('Fix 2: consumeRouteTransitionIntent resets to forward after a single read (one-shot)', () => {
  setRouteTransitionIntent({ direction: 'back', sourceArtworkId: 'rietberg-2025-614' });

  const firstRead = consumeRouteTransitionIntent();
  assert.equal(firstRead.direction, 'back');
  assert.equal(firstRead.sourceArtworkId, 'rietberg-2025-614');

  const secondRead = consumeRouteTransitionIntent();
  assert.equal(secondRead.direction, 'forward');
  assert.equal(secondRead.sourceArtworkId, undefined);
});

test('Fix 3: Timeline jump lock keeps thumb monotonic and linear rail never overshoots', () => {
  // User jumps from era 0 (2300 a. C.) to era 3 (Clásico)
  let jumpState = beginTimelineJump(6, 3);
  assert.equal(jumpState.activeIdx, 3);
  assert.equal(jumpState.jumping, true);

  // Intermediate scroll events during smooth scroll (passing era 1, era 2) MUST NOT bounce thumb back
  const observedPositions: number[] = [jumpState.activeIdx];
  for (const intermediateEra of [0, 1, 2, 3]) {
    jumpState = applyScrollEraReading(jumpState, intermediateEra);
    observedPositions.push(jumpState.activeIdx);
  }
  jumpState = endTimelineJump(jumpState);
  observedPositions.push(jumpState.activeIdx);

  // Every reading during the jump stayed pinned at 3 (monotonic, zero backward bounce)
  assert.deepEqual(observedPositions, [3, 3, 3, 3, 3, 3]);

  // Linear rail scale is strictly monotonic across [0, 1] and bounded within [0.08, 1]
  let prev = 0;
  for (let p = 0; p <= 10; p++) {
    const scale = computeLinearRailScale(p / 10);
    assert.ok(scale >= prev, `Expected monotonic rail scale: ${scale} >= ${prev}`);
    assert.ok(scale >= 0.08 && scale <= 1);
    prev = scale;
  }
});

test('Fix 6: Vertical Faja textil inca (1:8) focal box & zoom origin stay 100% inside displayed image rect (zero matte overlap)', () => {
  const stageW = 720;
  const stageH = 495; // 16:11 stage
  const naturalW = 452;
  const naturalH = 3616; // ~1:8 ultra-tall vertical textile

  const imgRect = computeDisplayedImageRect(stageW, stageH, naturalW, naturalH);
  // Displayed image is centered horizontally with width = 495 * (452/3616) = 61.875px
  assert.ok(Math.abs(imgRect.height - stageH) < 0.01);
  assert.ok(imgRect.width > 60 && imgRect.width < 64);
  assert.ok(imgRect.x > 320 && imgRect.x < 335);

  for (const layerId of ['superficie', 'material', 'tecnica', 'inscripcion'] as const) {
    const preset = getFocalPreset(layerId, naturalW, naturalH);
    const box = mapImageBoxToStagePx(preset.boxFrac, imgRect);

    // Strictly contained within displayed image rect — zero pixels on matte!
    assert.ok(box.left >= imgRect.x - 0.01, `${layerId} left ${box.left} < imgRect.x ${imgRect.x}`);
    assert.ok(box.top >= imgRect.y - 0.01, `${layerId} top ${box.top} < imgRect.y ${imgRect.y}`);
    assert.ok(
      box.left + box.width <= imgRect.x + imgRect.width + 0.01,
      `${layerId} right exceeds image rect`
    );
    assert.ok(
      box.top + box.height <= imgRect.y + imgRect.height + 0.01,
      `${layerId} bottom exceeds image rect`
    );
  }

  // Transform origin stays strictly inside displayed image X band (~45.7%..54.3%)
  const insc = getFocalPreset('inscripcion', naturalW, naturalH);
  const originCss = mapImageOriginToStagePct(insc.originFrac, imgRect, stageW, stageH);
  const [oxPct] = originCss.split(' ').map((s) => parseFloat(s));
  const minImgPct = (imgRect.x / stageW) * 100;
  const maxImgPct = ((imgRect.x + imgRect.width) / stageW) * 100;
  assert.ok(oxPct >= minImgPct && oxPct <= maxImgPct, `Origin ${oxPct}% outside image band [${minImgPct}%, ${maxImgPct}%]`);

  // Pointer outside displayed image rect is flagged insideImage = false
  const matteCheck = mapStagePointerToImageFrac(40, 200, imgRect);
  assert.equal(matteCheck.insideImage, false);
  const textileCheck = mapStagePointerToImageFrac(stageW / 2, 200, imgRect);
  assert.equal(textileCheck.insideImage, true);
});

test('Q01: Amazonía reproduce la tapa de urna 2025.447 y nunca cae a Andes; sin obras no hay destino', () => {
  const tapa = { ...objects[0], id: 'rietberg-2025-447', region: 'Amazonía' as const } as ArtworkObject;
  const withAmazonia = resolveActiveJourneyTarget({ selectedRegion: 'Amazonía', selectedPinId: null, objects: [...objects, tapa] });
  assert.equal(withAmazonia?.id, 'rietberg-2025-447');

  // Catálogo curado sin Amazonía (aún sin sincronizar): sin destino, no el ancla Valdivia
  const without = resolveActiveJourneyTarget({ selectedRegion: 'Amazonía', selectedPinId: null, objects });
  assert.equal(without, null);

  // Sin región: ancla destacada
  const none = resolveActiveJourneyTarget({ selectedRegion: null, selectedPinId: null, objects });
  assert.ok(none);
});
