import test from 'node:test';
import assert from 'node:assert/strict';
import { DATASET_STATUS_LABEL, OPEN_DATASET_SOURCES } from './open-datasets';
import curated from '../data/objects.json';

test('cada fuente tiene enlace https, licencia y estado rotulado', () => {
  for (const src of OPEN_DATASET_SOURCES) {
    assert.match(src.url, /^https:\/\//, src.id);
    assert.ok(src.license.trim(), src.id);
    assert.ok(DATASET_STATUS_LABEL[src.status], src.id);
  }
});

test('solo se declara «integrada» un museo que está de verdad en la muestra curada', () => {
  const inSample = new Set((curated as { museum: { id: string } }[]).map((o) => o.museum.id));
  for (const src of OPEN_DATASET_SOURCES.filter((s) => s.status === 'integrada')) {
    assert.ok(inSample.has(src.id), `${src.id} dice integrada pero no está en data/objects.json`);
  }
  for (const id of ['met', 'lacma', 'bern']) {
    assert.equal(OPEN_DATASET_SOURCES.find((s) => s.id === id)?.status, 'evaluada');
  }
});
