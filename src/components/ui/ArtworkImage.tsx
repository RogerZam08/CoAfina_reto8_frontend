import { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '../../../lib/utils';
import {
  buildResponsiveImageSources,
  type ImageVariant,
} from '../../../lib/images';

interface ArtworkImageProps {
  src: string;
  fullSrc?: string;
  fallbackSrc?: string;
  alt: string;
  dominantTone?: string;
  variant?: ImageVariant;
  sizesOverride?: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
  /** True for initially hidden/off-screen above-the-fold images (e.g. inactive carousel slides). */
  lowPriority?: boolean;
  aspectClassName?: string;
  objectPosition?: string;
  imgStyle?: React.CSSProperties;
}

/**
 * Artwork image with verified Wikimedia srcSet (500w / 960w / 1280w / 1920w),
 * dominant-tone archival placeholder, zero layout shift, and seamless fallback.
 */
export function ArtworkImage({
  src,
  fullSrc,
  fallbackSrc,
  alt,
  dominantTone = '#ded8cc',
  variant = 'card',
  sizesOverride,
  className,
  imgClassName,
  priority = false,
  lowPriority = false,
  aspectClassName = 'aspect-[4/3]',
  objectPosition,
  imgStyle,
}: ArtworkImageProps) {
  const spec = useMemo(
    () =>
      buildResponsiveImageSources({
        thumbUrl: src,
        fullUrl: fullSrc,
        fallbackUrl: fallbackSrc,
        variant,
      }),
    [src, fullSrc, fallbackSrc, variant]
  );

  const [activeSrc, setActiveSrc] = useState(spec.src);
  const [activeSrcSet, setActiveSrcSet] = useState<string | undefined>(spec.srcSet);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const prevSpecSrcRef = useRef(spec.src);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (prevSpecSrcRef.current !== spec.src) {
      prevSpecSrcRef.current = spec.src;
      setActiveSrc(spec.src);
      setActiveSrcSet(spec.srcSet);
      setFailed(false);
      setLoaded(false);
    }
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [spec.src, spec.srcSet]);

  return (
    <div
      className={cn('relative overflow-hidden', aspectClassName, className)}
      style={{ backgroundColor: dominantTone }}
    >
      {!loaded && !failed && (
        <div
          aria-hidden="true"
          className="absolute inset-0 animate-pulse"
          style={{
            background: `linear-gradient(110deg, ${dominantTone} 25%, rgba(255,255,255,0.22) 50%, ${dominantTone} 75%)`,
          }}
        />
      )}

      {!failed ? (
        <img
          ref={imgRef}
          src={activeSrc}
          srcSet={activeSrcSet}
          sizes={sizesOverride ?? spec.sizes}
          alt={alt}
          width={variant === 'hero' || variant === 'cover' || variant === 'detail' ? 1280 : 500}
          height={variant === 'hero' || variant === 'cover' || variant === 'detail' ? 960 : 500}
          loading={priority ? 'eager' : 'lazy'}
          decoding={priority ? 'sync' : 'async'}
          fetchPriority={priority ? 'high' : lowPriority ? 'low' : undefined}
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => {
            if (spec.fallbackSrc && activeSrc !== spec.fallbackSrc) {
              setActiveSrc(spec.fallbackSrc);
              setActiveSrcSet(undefined);
            } else {
              setFailed(true);
            }
          }}
          style={{
            objectPosition,
            ...imgStyle,
          }}
          className={cn(
            'h-full w-full object-cover transition-opacity duration-500',
            loaded ? 'opacity-100' : 'opacity-0',
            imgClassName
          )}
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center text-xs text-[var(--color-ink-secondary)]">
          <span className="font-display text-sm font-medium">Imagen de archivo no disponible</span>
          <span className="mt-1 opacity-80">Consulta el enlace oficial del museo</span>
        </div>
      )}
    </div>
  );
}
