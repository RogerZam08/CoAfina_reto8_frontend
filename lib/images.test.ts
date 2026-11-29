import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildResponsiveImageSources,
  buildSpecialFilePathFallback,
  healWikimediaUrl,
  wikimediaUrlAtWidth,
} from './images.ts';

test('hero variant uses >= 1280w src and verified Wikimedia buckets', () => {
  const thumb =
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/19/Clevelandart_1962.32.jpg/500px-Clevelandart_1962.32.jpg';
  const spec = buildResponsiveImageSources({
    thumbUrl: thumb,
    fullUrl: 'https://upload.wikimedia.org/wikipedia/commons/1/19/Clevelandart_1962.32.jpg',
    variant: 'hero',
  });

  assert.ok(spec.src.includes('/1280px-'), 'hero src must be 1280px');
  assert.ok(spec.srcSet?.includes('960w') && spec.srcSet?.includes('1280w') && spec.srcSet?.includes('1920w'));
  assert.deepEqual(spec.widths, [960, 1280, 1920]);
});

test('card variant stays on 500w primary to keep collection grids lightweight', () => {
  const thumb =
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/98/Museum-Rietberg-Z%C3%BCrich-Inv.Nr.-2025.614-Figurine.jpg/500px-Museum-Rietberg-Z%C3%BCrich-Inv.Nr.-2025.614-Figurine.jpg';
  const spec = buildResponsiveImageSources({ thumbUrl: thumb, variant: 'card' });
  assert.ok(spec.src.includes('/500px-'));
  assert.deepEqual(spec.widths, [500, 960]);
});

test('non-thumb small original (rietberg-2025-936) is never upscaled', () => {
  const orig =
    'https://upload.wikimedia.org/wikipedia/commons/9/95/Museum-Rietberg-Z%C3%BCrich-Inv.Nr.-2025.936-Gurt.jpg';
  const spec = buildResponsiveImageSources({ thumbUrl: orig, fullUrl: orig, variant: 'cover' });
  assert.equal(spec.src, orig);
  assert.equal(spec.srcSet, undefined);
  assert.deepEqual(spec.widths, []);
});

test('stale MD5 hash segments for 3 Rietberg objects self-heal to live Commons paths', () => {
  const stale =
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3e/Museum-Rietberg-Z%C3%BCrich-Inv.Nr.-2025.389-Stein-mit-Gesicht.jpg/500px-Museum-Rietberg-Z%C3%BCrich-Inv.Nr.-2025.389-Stein-mit-Gesicht.jpg';
  const healed = healWikimediaUrl(stale);
  assert.ok(healed.includes('/b/b3/'));
  assert.ok(wikimediaUrlAtWidth(stale, 1280).includes('/b/b3/') && wikimediaUrlAtWidth(stale, 1280).includes('/1280px-'));

  const fb = buildSpecialFilePathFallback(stale, 500);
  assert.equal(
    fb,
    'https://commons.wikimedia.org/wiki/Special:FilePath/Museum-Rietberg-Z%C3%BCrich-Inv.Nr.-2025.389-Stein-mit-Gesicht.jpg?width=500'
  );
});

test('non-Wikimedia hosted images (Cloudinary / Birmingham) stay lightweight on card variant', () => {
  const thumb = 'https://res.cloudinary.com/demo/image/upload/c_thumb,w_400/birmingham_vessel.jpg';
  const full = 'https://res.cloudinary.com/demo/image/upload/birmingham_vessel.jpg';

  const cardSpec = buildResponsiveImageSources({
    thumbUrl: thumb,
    fullUrl: full,
    variant: 'card',
  });
  assert.equal(cardSpec.src, thumb);

  const detailSpec = buildResponsiveImageSources({
    thumbUrl: thumb,
    fullUrl: full,
    variant: 'detail',
  });
  assert.equal(detailSpec.src, full);
});


test('supports thumb.wikimedia.org resize and strips utm tracking parameters', () => {
  const dirtyThumb =
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/19/Clevelandart_1962.32.jpg/400px-Clevelandart_1962.32.jpg?utm_source=share&utm_medium=social';
  const cleaned = healWikimediaUrl(dirtyThumb);
  assert.equal(cleaned.includes('utm_source'), false);
  assert.equal(cleaned.includes('utm_medium'), false);
  assert.ok(cleaned.includes('https://thumb.wikimedia.org/wikipedia/commons/thumb/'));

  const resized = wikimediaUrlAtWidth(dirtyThumb, 960);
  assert.equal(resized.includes('utm_'), false);
  assert.ok(resized.includes('/960px-'));

  const wide = wikimediaUrlAtWidth(dirtyThumb, 1280);
  assert.ok(wide.includes('/1280px-'));
});
