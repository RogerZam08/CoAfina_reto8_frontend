/**
 * Verified responsive image engine for Amatohtli v4.
 *
 * Key findings verified live via HTTP HEAD against Wikimedia Commons (27 Nov 2026):
 * 1. Wikimedia Thumbor returns HTTP 400 for non-standard widths (/800px-, /1200px-, /1600px-),
 *    and HTTP 200 for its official thumbnail buckets: 500px, 960px, 1280px, 1920px.
 * 2. Three Rietberg records in data/objects.json (which stays untouched) contain stale MD5
 *    directory segments (3/3e, 4/49, 1/12) that return 404, while their live Commons files
 *    resolve with HTTP 200 at b/b3, 4/46, 9/99 (and via Special:FilePath/<filename>?width=...).
 * 3. rietberg-2025-936 (Faja textil inca) is a 452px original served directly from
 *    upload.wikimedia.org without a /thumb/ path, so it must never be upscaled.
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
 * Self-heals known stale Wikimedia MD5 directory paths without mutating data/objects.json.
 */
export function healWikimediaUrl(url: string): string {
  let out = url;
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
  return url.includes('/thumb/') && /\/\d+px-/.test(url);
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
  const thumbCapable = isWikimediaThumbUrl(healedThumb);

  if (!thumbCapable) {
    const safeSrc = variant === 'card' ? healedThumb : healedFull ?? healedThumb;
    return {
      src: safeSrc,
      fallbackSrc: params.fallbackUrl ?? buildSpecialFilePathFallback(safeSrc),
      intermediateSrc: safeSrc,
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
      fallbackSrc: params.fallbackUrl ?? buildSpecialFilePathFallback(healedThumb, 1280) ?? u960,
      intermediateSrc: u960,
      widths: [960, 1280, 1920],
    };
  }

  if (variant === 'cover') {
    return {
      src: u1280,
      srcSet: `${u500} 500w, ${u960} 960w, ${u1280} 1280w`,
      sizes: '(max-width: 640px) 95vw, (max-width: 1024px) 80vw, 1200px',
      fallbackSrc: params.fallbackUrl ?? buildSpecialFilePathFallback(healedThumb, 960) ?? u500,
      intermediateSrc: u960,
      widths: [500, 960, 1280],
    };
  }

  if (variant === 'detail') {
    return {
      src: u1280,
      srcSet: `${u500} 500w, ${u960} 960w, ${u1280} 1280w, ${u1920} 1920w`,
      sizes: '(max-width: 1024px) 96vw, 62vw',
      fallbackSrc: params.fallbackUrl ?? healedFull ?? buildSpecialFilePathFallback(healedThumb, 1280),
      intermediateSrc: u1280,
      widths: [500, 960, 1280, 1920],
    };
  }

  if (variant === 'zoom') {
    return {
      src: healedFull ?? u1920,
      srcSet: `${u1280} 1280w, ${u1920} 1920w`,
      sizes: '95vw',
      fallbackSrc: params.fallbackUrl ?? u1280,
      intermediateSrc: u1280,
      widths: [1280, 1920],
    };
  }

  // Default 'card': 500w for small boxes, 960w/1280w so a wide or HiDPI card is never stretched from 500 px
  return {
    src: u500,
    srcSet: `${u500} 500w, ${u960} 960w, ${u1280} 1280w`,
    sizes: '(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 320px',
    fallbackSrc: params.fallbackUrl ?? buildSpecialFilePathFallback(healedThumb, 500),
    intermediateSrc: u500,
    widths: [500, 960, 1280],
  };
}

/**
 * `sizes` for the Collection grid cards. Each term is the real card width in CSS px at that
 * viewport (page padding 16/24/32 px and gutter 16/20/20 px, 2/2/3/4 columns, 1216 px content cap),
 * so the browser multiplies it by the DPR and picks the right bucket instead of stretching 500w.
 */
export const COLLECTION_CARD_SIZES =
  '(max-width: 639px) calc((100vw - 48px) / 2), (max-width: 1023px) calc((100vw - 68px) / 2), (max-width: 1279px) calc((100vw - 104px) / 3), 289px';

/** Smallest verified Wikimedia bucket that covers `cssWidth × dpr` device pixels (never smaller). */
export function pickWikimediaBucket(cssWidth: number, dpr = 1): number {
  const needed = Math.max(0, cssWidth) * Math.max(1, dpr);
  return (
    VERIFIED_WIKIMEDIA_BUCKETS.find((bucket) => bucket >= needed) ??
    VERIFIED_WIKIMEDIA_BUCKETS[VERIFIED_WIKIMEDIA_BUCKETS.length - 1]
  );
}
