import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { ArtworkObject } from './schema.ts';
import {
  buildFirstPersonDetailChapters,
  buildTransparentCardData,
  computeDetailJourneyState,
} from './detail-journey.ts';

const rawJson = fs.readFileSync(path.resolve(process.cwd(), 'data/objects.json'), 'utf8');
const objects: ArtworkObject[] = JSON.parse(rawJson);

test('computeDetailJourneyState clamps raw progress linearly across 4 chapters', () => {
  assert.deepEqual(computeDetailJourneyState(-0.5), { pathLength: 0, activeStep: 0 });
  assert.deepEqual(computeDetailJourneyState(0.55), { pathLength: 0.55, activeStep: 2 });
  assert.deepEqual(computeDetailJourneyState(1.4), { pathLength: 1, activeStep: 3 });
});

test('buildFirstPersonDetailChapters produces 4 factual ES and EN chapters', () => {
  const maya = objects.find((o) => o.id === 'cleveland-1962-32');
  assert.ok(maya);

  const es = buildFirstPersonDetailChapters(maya, 'es');
  assert.equal(es.length, 4);
  assert.equal(es[0].label, 'Origen');
  assert.ok(es[0].firstPersonLine.includes('Maya'));

  const en = buildFirstPersonDetailChapters(maya, 'en');
  assert.equal(en.length, 4);
  assert.equal(en[0].label, 'Origin');
  assert.equal(en[3].label, 'Today');
});

test('buildTransparentCardData emits honest CORREGIDO, SIN REGISTRO, and INCOMPLETO stamps safely', () => {
  const valdivia = objects.find((o) => o.id === 'rietberg-2025-614');
  assert.ok(valdivia);
  const valCard = buildTransparentCardData(valdivia, 'es');
  assert.ok(valCard.known.length >= 6);
  assert.equal(valCard.redactions.some((r) => r.stamp === 'CORREGIDO'), true);
  assert.equal(valCard.redactions.some((r) => r.stamp === 'SIN REGISTRO'), true);

  const sparse: ArtworkObject = {
    ...valdivia,
    id: 'mchap-test-sparse',
    title_original: null,
    title_original_lang: 'es',
    dimensions: 'No publicadas en el registro abierto',
    wikidata_qid: null,
    provenance: undefined,
  };
  const sparseCard = buildTransparentCardData(sparse, 'en');
  assert.equal(sparseCard.redactions.some((r) => r.stamp === 'SIN REGISTRO'), true);
  assert.equal(sparseCard.redactions.some((r) => r.stamp === 'INCOMPLETO'), true);
});
