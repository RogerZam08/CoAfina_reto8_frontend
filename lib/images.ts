/**
 * Verified responsive image engine for Amatohtli v6+.
 *
 * Key findings verified live via HTTP HEAD against Wikimedia Commons (27 Nov 2026):
 * 1. Wikimedia Thumbor returns HTTP 400 for non-standard widths (/800px-, /1200px-, /1600px-),
 *    and HTTP 200 for its official thumbnail buckets: 500px, 960px, 1280px, 1920px.
 * 2. Three Rietberg records in data/objects.json (which stays untouched) contain stale MD5
 *    directory segments (3/3e, 4/49, 1/12) that return 404, while their live Commons files
 *    resolve with HTTP 200 at b/b3, 4/46, 9/99 (and via Special:FilePath/<filename>?width=...).
 * 3. rietberg-2025-936 (Faja textil inca) is a 452px original served directly from
 *    upload.wikimedia.org without a /thumb/ path, so it must never be upscaled.
 * 4. For non-Wikimedia URLs (Cloudinary, Cleveland CDN, Birmingham), `card` MUST prefer
 *    `healedThumb` instead of `healedFull` so 700+ artwork grids stay fast on mobile.
 */

export type ImageVariant = 'hero' | 'cover' | 'card' | 'detail' | 'zoom';

export const VERIFIED_WIKIMEDIA_BUCKETS = [500, 960, 1280, 1920] as const;

const STALE_RIETBERG_HASH_REWRITES: readonly [string, string][] = [
  [
    '/3/3e/Museum-Rietberg-Z%C3%BCrich-Inv.Nr.-2025.389-Stein-mit-Gesicht.jpg',
    '/b/b3/Museum-Rietberg-Z%C3%BCrich-Inv.Nr.-2025.389-Stein-mit-Gesicht.jpg',
  ],
  [
    '/4/49/Museum-Rietberg-Z%C3%BCrich-Inv.Nr.-2025.343-Schale.jpg',
    '/4/46/Museum-Rietberg-Z%C3%BCrich-Inv.Nr.-2025.343-Schale.jpg',
  ],
  [
    '/1/12/Museum-Rietberg-Z%C3%BCrich-Inv.Nr.-2025.424-Gef%C3%A4ss.jpg',
    '/9/99/Museum-Rietberg-Z%C3%BCrich-Inv.Nr.-2025.424-Gef%C3%A4ss.jpg',
  ],
];

/**
 * Strips tracking `utm_*` parameters that may appear on external CDN or DB image URLs.
 */
export function stripTrackingQueryParams(url: string): string {
  if (!url || !url.includes('utm_')) return url;
  try {
    const parsed = new URL(url);
    let mutated = false;
    for (const key of Array.from(parsed.searchParams.keys())) {
      if (key.toLowerCase().startsWith('utm_')) {
        parsed.searchParams.delete(key);
        mutated = true;
      }
    }
    return mutated ? parsed.toString() : url;
  } catch {
    return url
      .replace(/[?&]utm_[^&]*/gi, '')
      .replace(/[?&]$/, '')
      .replace(/\?&/, '?');
  }
}

/**
 * Self-heals known stale Wikimedia MD5 directory paths without mutating data/objects.json
 * and removes any `utm_*` tracking parameters while supporting both `upload.wikimedia.org`
 * and `thumb.wikimedia.org`.
 */
export function healWikimediaUrl(url: string): string {
  let out = stripTrackingQueryParams(url);
  for (const [stale, live] of STALE_RIETBERG_HASH_REWRITES) {
    if (out.includes(stale)) {
      out = out.replace(stale, live);
    }
  }
  return out;
}

/**
 * Extracts the Wikimedia Commons filename from a thumb or full upload URL to build a
 * guaranteed Special:FilePath fallback if direct CDN requests ever fail.
 */
export function buildSpecialFilePathFallback(url: string, width?: number): string | undefined {
  const thumbMatch = url.match(/\/thumb\/[0-9a-f]\/[0-9a-f]{2}\/([^/]+)\/\d+px-/i);
  const fullMatch = url.match(/\/commons\/[0-9a-f]\/[0-9a-f]{2}\/([^/?#]+)$/i);
  const encodedName = thumbMatch?.[1] ?? fullMatch?.[1];
  if (!encodedName) return undefined;
  const base = `https://commons.wikimedia.org/wiki/Special:FilePath/${encodedName}`;
  return width ? `${base}?width=${width}` : base;
}

export function isWikimediaThumbUrl(url: string): boolean {
  return (
    (url.includes('upload.wikimedia.org/') || url.includes('thumb.wikimedia.org/')) &&
    url.includes('/thumb/') &&
    /\/\d+px-/.test(url)
  );
}

/**
 * Replaces the width prefix in a Wikimedia /thumb/ URL with a verified standard bucket.
 */
export function wikimediaUrlAtWidth(thumbUrl: string, width: number): string {
  const healed = healWikimediaUrl(thumbUrl);
  if (!isWikimediaThumbUrl(healed)) {
    return healed;
  }
  return healed.replace(/\/\d+px-/, `/${width}px-`);
}

export interface ResponsiveImageSpec {
  src: string;
  srcSet?: string;
  sizes?: string;
  fallbackSrc?: string;
  intermediateSrc?: string;
  widths: number[];
}

export function buildResponsiveImageSources(params: {
  thumbUrl: string;
  fullUrl?: string;
  fallbackUrl?: string;
  variant?: ImageVariant;
}): ResponsiveImageSpec {
  const variant = params.variant ?? 'card';
  const healedThumb = healWikimediaUrl(params.thumbUrl);
  const healedFull = params.fullUrl ? healWikimediaUrl(params.fullUrl) : undefined;
  const healedFallback = params.fallbackUrl ? healWikimediaUrl(params.fallbackUrl) : undefined;
  const thumbCapable = isWikimediaThumbUrl(healedThumb);

  if (!thumbCapable) {
    // Cards and small thumbnails MUST prefer healedThumb (e.g. Cloudinary w_400 or Birmingham/Cleveland thumb)
    const safeSrc =
      variant === 'card'
        ? healedThumb || healedFull || healedFallback || ''
        : healedFull || healedThumb || healedFallback || '';

    const specialFallback = buildSpecialFilePathFallback(
      safeSrc,
      variant === 'card' ? 500 : 1280
    );

    return {
      src: safeSrc,
      fallbackSrc:
        healedFallback ??
        (healedThumb && healedThumb !== safeSrc ? healedThumb : undefined) ??
        specialFallback,
      intermediateSrc: healedThumb || safeSrc,
      widths: [],
    };
  }

  const u500 = wikimediaUrlAtWidth(healedThumb, 500);
  const u960 = wikimediaUrlAtWidth(healedThumb, 960);
  const u1280 = wikimediaUrlAtWidth(healedThumb, 1280);
  const u1920 = wikimediaUrlAtWidth(healedThumb, 1920);

  if (variant === 'hero') {
    return {
      src: u1280,
      srcSet: `${u960} 960w, ${u1280} 1280w, ${u1920} 1920w`,
      sizes: '(max-width: 640px) 960px, (max-width: 1440px) 1280px, 1920px',
      fallbackSrc: healedFallback ?? buildSpecialFilePathFallback(healedThumb, 1280) ?? u960,
      intermediateSrc: u960,
      widths: [960, 1280, 1920],
    };
  }

  if (variant === 'cover') {
    return {
      src: u1280,
      srcSet: `${u500} 500w, ${u960} 960w, ${u1280} 1280w`,
      sizes: '(max-width: 640px) 95vw, (max-width: 1024px) 80vw, 1200px',
      fallbackSrc: healedFallback ?? buildSpecialFilePathFallback(healedThumb, 960) ?? u500,
      intermediateSrc: u960,
      widths: [500, 960, 1280],
    };
  }

  if (variant === 'detail') {
    return {
      src: u1280,
      srcSet: `${u500} 500w, ${u960} 960w, ${u1280} 1280w, ${u1920} 1920w`,
      sizes: '(max-width: 1024px) 96vw, 62vw',
      fallbackSrc: healedFallback ?? healedFull ?? buildSpecialFilePathFallback(healedThumb, 1280),
      intermediateSrc: u1280,
      widths: [500, 960, 1280, 1920],
    };
  }

  if (variant === 'zoom') {
    return {
      src: healedFull ?? u1920,
      srcSet: `${u1280} 1280w, ${u1920} 1920w`,
      sizes: '95vw',
      fallbackSrc: healedFallback ?? buildSpecialFilePathFallback(healedThumb, 1920) ?? u1280,
      intermediateSrc: u1280,
      widths: [1280, 1920],
    };
  }

  // Default 'card': crisp 500w primary, 960w available for HiDPI cards
  return {
    src: u500,
    srcSet: `${u500} 500w, ${u960} 960w`,
    sizes: '(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 320px',
    fallbackSrc: healedFallback ?? buildSpecialFilePathFallback(healedThumb, 500),
    intermediateSrc: u500,
    widths: [500, 960],
  };
}
