import test from 'node:test';
import assert from 'node:assert/strict';
import { COLLECTION_CARD_SIZES, buildResponsiveImageSources, pickWikimediaBucket } from './images';

const THUMB =
  'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/19/Clevelandart_1962.32.jpg/500px-Clevelandart_1962.32.jpg';

test('pickWikimediaBucket elige el menor bucket verificado que cubre ancho × DPR', () => {
  assert.equal(pickWikimediaBucket(171, 1), 500);
  assert.equal(pickWikimediaBucket(171, 2), 500);
  assert.equal(pickWikimediaBucket(171, 3), 960);
  assert.equal(pickWikimediaBucket(357, 2), 960);
  assert.equal(pickWikimediaBucket(357, 3), 1280);
  assert.equal(pickWikimediaBucket(1200, 2), 1920);
  assert.equal(pickWikimediaBucket(5000, 3), 1920);
});

test('la tarjeta de la Colección ofrece 500/960/1280 y nunca un bucket no verificado', () => {
  const spec = buildResponsiveImageSources({ thumbUrl: THUMB, variant: 'card' });
  assert.deepEqual(spec.widths, [500, 960, 1280]);
  assert.match(spec.srcSet ?? '', /\/500px-.* 500w, .*\/960px-.* 960w, .*\/1280px-.* 1280w/);
});

test('COLLECTION_CARD_SIZES refleja el ancho real: 2 columnas en móvil, 4 en escritorio ancho', () => {
  assert.match(COLLECTION_CARD_SIZES, /^\(max-width: 639px\) calc\(\(100vw - 48px\) \/ 2\)/);
  assert.match(COLLECTION_CARD_SIZES, /, 289px$/);
  assert.ok(!COLLECTION_CARD_SIZES.includes('50vw'));
});
