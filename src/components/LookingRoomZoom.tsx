import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DialogBackdrop, DialogClose, DialogContent, DialogTitle } from '@ui-sdk/react/dialog';
import { motion, useReducedMotion } from 'motion/react';
import { ExternalLink, Minus, Plus, RotateCcw, Search, X } from 'lucide-react';
import type { ArtworkObject } from '../../lib/schema';
import {
  buildResponsiveImageSources,
  wikimediaUrlAtWidth,
  type ResponsiveImageSpec,
} from '../../lib/images';
import {
  computeDisplayedImageRect,
  mapStagePointerToImageFrac,
} from '../../lib/focal';
import { cn } from '../../lib/utils';
import { hasInventory, inventoryTag } from '../../lib/attribution';
import type { AppLang } from '../../lib/i18n';
import { translateRegionLabel } from '../../lib/i18n';
import { translateCulture,
  localizedTitle,
  translateCountry,
  translateEraSuffix,
  translateMaterial,
  translateObjectType,
  translatePlace,
} from '../../lib/i18n-data';
import { lookingCopy } from '../../lib/copy-looking';
import { useLanguage } from '../context/LanguageContext';

interface LookingRoomZoomProps {
  artwork: ArtworkObject;
  unknownItems: readonly string[];
}

const ZOOM_MIN = 1;
const ZOOM_MAX = 3;
const LENS_DIAMETER = 180;
const LENS_MAGNIFICATION = 2.5;

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function getFocalTelemetry(nx: number, ny: number, artwork: ArtworkObject, lang: AppLang): {
  layer: string;
  fact: string;
} {
  const focal = lookingCopy(lang).focal;
  if (ny < 0.36 && nx < 0.55) {
    return {
      layer: focal.inscripcion,
      fact: `${translateCulture(artwork.culture, lang)} · ${translateEraSuffix(artwork.date_label, lang)}`,
    };
  }
  if (nx >= 0.52 && ny >= 0.45) {
    return {
      layer: focal.tecnica,
      fact: translateObjectType(artwork.object_type, lang),
    };
  }
  if (nx >= 0.25 && nx <= 0.72 && ny >= 0.22 && ny <= 0.68) {
    return {
      layer: focal.material,
      fact: translateMaterial(artwork.material, lang),
    };
  }
  return {
    layer: focal.superficie,
    fact: artwork.dimensions ?? translatePlace(artwork.place_of_origin, lang),
  };
}

/**
 * FIX 6 (v6) — Bounded Looking Room Zoom Dialog:
 *  - Lens magnifier defaults to OFF (`lensEnabled = false`), toggled opt-in via "Lupa 2.5×".
 *  - Blurred darkened artwork matte replaces harsh pure-black pillarbox bars on tall vertical pieces.
 *  - Exact image-rect pointer mapping via `computeDisplayedImageRect` + `mapStagePointerToImageFrac`
 *    so the 2.5x lens only engages over the real artwork pixels and maps accurately on vertical textiles.
 *  - 140x100px bottom-right interactive minimap visible while zoomed (>100%) + always-visible metadata panel.
 */
export function LookingRoomZoom(props: LookingRoomZoomProps) {
  const { lang } = useLanguage();
  const copy = lookingCopy(lang).zoom;
  const title = localizedTitle(props.artwork, lang).text;
  return (
    <>
      <DialogBackdrop className="fixed inset-0 z-[90] bg-[#0e0e0d]/82 backdrop-blur-sm" />
      <DialogContent
        aria-label={copy.dialogAria(title)}
        data-testid="detail-zoom-dialog"
        initialFocus="[data-testid=zoom-close-btn]"
        className="pointer-events-none fixed inset-0 z-[90] m-0 flex size-full max-h-none max-w-none items-center justify-center overflow-visible border-0 bg-transparent p-3 outline-none sm:p-6"
      >
        <LookingRoomZoomPanel {...props} />
      </DialogContent>
    </>
  );
}

function LookingRoomZoomPanel({ artwork, unknownItems }: LookingRoomZoomProps) {
  const { lang } = useLanguage();
  const copy = lookingCopy(lang).zoom;
  const titleInfo = localizedTitle(artwork, lang);
  const inventoryLabel =
    lang === 'en' && !hasInventory(artwork)
      ? copy.inventoryAbsent
      : inventoryTag(artwork).toUpperCase();
  const prefersReduced = useReducedMotion();

  const zoomSpec: ResponsiveImageSpec = useMemo(
    () =>
      buildResponsiveImageSources({
        thumbUrl: artwork.image_thumb_400,
        fullUrl: artwork.image_full,
        fallbackUrl: artwork.image_fallback,
        variant: 'zoom',
      }),
    [artwork]
  );

  const lensSrc = useMemo(
    () => wikimediaUrlAtWidth(artwork.image_thumb_400, 1920),
    [artwork.image_thumb_400]
  );

  const stageRef = useRef<HTMLDivElement | null>(null);
  const minimapRef = useRef<HTMLDivElement | null>(null);

  const [fullLoaded, setFullLoaded] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);

  // Fix 6: Opt-in 2.5x lens (default OFF)
  const [lensEnabled, setLensEnabled] = useState(false);
  const [showLensHint, setShowLensHint] = useState(false);
  const [finePointer, setFinePointer] = useState(true);

  const [stageSize, setStageSize] = useState({ width: 700, height: 520 });
  const [naturalSize, setNaturalSize] = useState({ width: 0, height: 0 });

  const [lensPos, setLensPos] = useState<{
    visible: boolean;
    insideImage: boolean;
    px: number;
    py: number;
    nx: number;
    ny: number;
  }>({ visible: false, insideImage: false, px: 0, py: 0, nx: 0.5, ny: 0.5 });

  const panDragRef = useRef<{
    pointerId: number | null;
    startX: number;
    startY: number;
    baseX: number;
    baseY: number;
  }>({ pointerId: null, startX: 0, startY: 0, baseX: 0, baseY: 0 });

  const minimapDraggingRef = useRef(false);

  // Measure actual stage size for exact image-rect calculation
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        setStageSize({ width: r.width, height: r.height });
      }
    };
    update();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  const displayedRect = useMemo(
    () =>
      computeDisplayedImageRect(
        stageSize.width,
        stageSize.height,
        naturalSize.width,
        naturalSize.height
      ),
    [stageSize.width, stageSize.height, naturalSize.width, naturalSize.height]
  );

  const maxPanForZoom = useCallback((z: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    const w = rect?.width ?? 680;
    const h = rect?.height ?? 520;
    return {
      mx: Math.max(0, ((z - 1) * w) / 2),
      my: Math.max(0, ((z - 1) * h) / 2),
    };
  }, []);

  const applyZoom = useCallback(
    (nextZoomRaw: number) => {
      const nextZ = clamp(Math.round(nextZoomRaw * 100) / 100, ZOOM_MIN, ZOOM_MAX);
      setZoom(nextZ);
      if (nextZ <= 1) {
        setPan({ x: 0, y: 0 });
      } else {
        const { mx, my } = maxPanForZoom(nextZ);
        setPan((prev) => ({
          x: clamp(prev.x, -mx, mx),
          y: clamp(prev.y, -my, my),
        }));
      }
    },
    [maxPanForZoom]
  );

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      setFinePointer(window.matchMedia('(pointer: fine)').matches);
    }
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const onNativeWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const step = e.deltaY < 0 ? 0.25 : -0.25;
      setZoom((prev) => {
        const nextZ = clamp(Math.round((prev + step) * 100) / 100, ZOOM_MIN, ZOOM_MAX);
        if (nextZ <= 1) {
          setPan({ x: 0, y: 0 });
        } else {
          const rect = stage.getBoundingClientRect();
          const mx = ((nextZ - 1) * rect.width) / 2;
          const my = ((nextZ - 1) * rect.height) / 2;
          setPan((p) => ({ x: clamp(p.x, -mx, mx), y: clamp(p.y, -my, my) }));
        }
        return nextZ;
      });
    };
    stage.addEventListener('wheel', onNativeWheel, { passive: false });
    return () => stage.removeEventListener('wheel', onNativeWheel);
  }, []);

  const handleZoomKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      applyZoom(zoom + 0.25);
    } else if (e.key === '-' || e.key === '_') {
      e.preventDefault();
      applyZoom(zoom - 0.25);
    } else if (e.key === '0') {
      e.preventDefault();
      applyZoom(1);
    } else if (zoom > 1 && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault();
      const step = 48;
      const { mx, my } = maxPanForZoom(zoom);
      setPan((prev) => ({
        x: clamp(
          prev.x + (e.key === 'ArrowLeft' ? step : e.key === 'ArrowRight' ? -step : 0),
          -mx,
          mx
        ),
        y: clamp(
          prev.y + (e.key === 'ArrowUp' ? step : e.key === 'ArrowDown' ? -step : 0),
          -my,
          my
        ),
      }));
    }
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, [data-testid="zoom-minimap"]')) return;
    if (zoom <= 1 || e.button > 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    panDragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      baseX: pan.x,
      baseY: pan.y,
    };
    setIsPanning(true);
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (rect && rect.width > 0 && rect.height > 0) {
      const px = clamp(e.clientX - rect.left, 0, rect.width);
      const py = clamp(e.clientY - rect.top, 0, rect.height);
      const mapped = mapStagePointerToImageFrac(px, py, displayedRect);
      setLensPos({
        visible: true,
        insideImage: mapped.insideImage,
        px,
        py,
        nx: mapped.nx,
        ny: mapped.ny,
      });
    }

    const d = panDragRef.current;
    if (d.pointerId !== e.pointerId || zoom <= 1) return;
    const { mx, my } = maxPanForZoom(zoom);
    setPan({
      x: clamp(d.baseX + (e.clientX - d.startX), -mx, mx),
      y: clamp(d.baseY + (e.clientY - d.startY), -my, my),
    });
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (panDragRef.current.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    panDragRef.current.pointerId = null;
    setIsPanning(false);
  };

  const panFromMinimapEvent = (clientX: number, clientY: number) => {
    const miniRect = minimapRef.current?.getBoundingClientRect();
    if (!miniRect || zoom <= 1) return;
    const fx = clamp((clientX - miniRect.left) / miniRect.width, 0, 1);
    const fy = clamp((clientY - miniRect.top) / miniRect.height, 0, 1);
    const { mx, my } = maxPanForZoom(zoom);
    setPan({
      x: clamp((0.5 - fx) * 2 * mx, -mx, mx),
      y: clamp((0.5 - fy) * 2 * my, -my, my),
    });
  };

  const toggleLens = () => {
    setLensEnabled((prev) => {
      const next = !prev;
      if (next) setShowLensHint(true);
      return next;
    });
  };

  const telemetry = getFocalTelemetry(lensPos.nx, lensPos.ny, artwork, lang);

  const { mx, my } = maxPanForZoom(zoom);
  const viewBoxWidthPct = clamp(100 / zoom, 20, 100);
  const viewBoxHeightPct = clamp(100 / zoom, 20, 100);
  const normPanX = mx > 0 ? -pan.x / (2 * mx) : 0;
  const normPanY = my > 0 ? -pan.y / (2 * my) : 0;
  const miniLeftPct = clamp((0.5 + normPanX) * (100 - viewBoxWidthPct), 0, 100 - viewBoxWidthPct);
  const miniTopPct = clamp((0.5 + normPanY) * (100 - viewBoxHeightPct), 0, 100 - viewBoxHeightPct);

  const lensBgW = Math.round(displayedRect.width * LENS_MAGNIFICATION);
  const lensBgH = Math.round(displayedRect.height * LENS_MAGNIFICATION);

  return (
    <motion.div
      data-testid="detail-zoom-panel"
      onKeyDown={handleZoomKeyDown}
      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: prefersReduced ? 0.2 : 0.28, ease: [0.33, 0, 0, 1] }}
      className="pointer-events-auto relative flex max-h-[88vh] w-full max-w-[1200px] flex-col overflow-hidden rounded-[14px] border border-white/15 bg-[#141413] text-[#f7f6f2] shadow-[var(--shadow-overlay)]"
    >
      {/* Top bar */}
      <div className="flex items-center justify-between gap-4 border-b border-white/12 px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <p className="font-mono text-[10px] tracking-[0.14em] text-[#f07465] uppercase">
            {copy.eyebrow(artwork.museum.name, inventoryLabel)}
          </p>
          <DialogTitle render={<p />} className="truncate font-display text-lg font-medium text-[#f7f6f2]">
            {titleInfo.text}
          </DialogTitle>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {finePointer && (
            <button
              type="button"
              data-testid="zoom-lens-toggle"
              onClick={toggleLens}
              aria-pressed={lensEnabled}
              className={cn(
                'hidden sm:inline-flex h-9 items-center gap-1.5 rounded-[7px] border px-3 font-mono text-[11px] cursor-pointer',
                lensEnabled
                  ? 'border-[#f07465] bg-[#f07465]/18 text-[#f7f6f2]'
                  : 'border-white/20 bg-white/5 text-[#b8b5ad] hover:text-[#f7f6f2]'
              )}
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.lens}</span>
            </button>
          )}
          <DialogClose
            data-testid="zoom-close-btn"
            aria-label={copy.closeAria}
            className="inline-flex h-9 w-9 items-center justify-center rounded-[7px] border border-white/20 text-[#f7f6f2] hover:bg-white/15 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </DialogClose>
        </div>
      </div>

      {/* Two-column Looking Room */}
      <div className="grid flex-1 min-h-0 overflow-y-auto lg:grid-cols-[minmax(0,62%)_minmax(0,38%)] lg:overflow-hidden">
        {/* LEFT COLUMN: Bounded Image Stage with blurred darkened artwork matte */}
        <div
          ref={stageRef}
          data-testid="zoom-image-stage"
          data-zoom-level={Math.round(zoom * 100)}
          data-lens-enabled={lensEnabled ? 'true' : 'false'}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          onPointerCancel={handleStagePointerUp}
          onPointerLeave={() => setLensPos((p) => ({ ...p, visible: false }))}
          style={{
            touchAction: zoom > 1 ? 'none' : 'pan-y',
            backgroundColor: artwork.dominant_tone,
          }}
          className={cn(
            'relative flex h-[48vh] max-h-[76vh] min-h-[320px] items-center justify-center overflow-hidden select-none lg:h-[74vh] lg:border-r lg:border-white/12',
            zoom > 1
              ? isPanning
                ? 'cursor-grabbing'
                : 'cursor-grab'
              : lensEnabled
                ? 'cursor-crosshair'
                : 'cursor-default'
          )}
        >
          {/* Blurred darkened copy of the same artwork — eliminates harsh black sidebars */}
          <img
            src={zoomSpec.intermediateSrc ?? zoomSpec.src}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="artwork-blurred-matte"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[#141413]/38"
          />

          {/* Focal-zone telemetry readout */}
          <div
            data-testid="zoom-focal-readout"
            className="pointer-events-none absolute top-3 left-3 z-20 rounded-[6px] border border-white/15 bg-[#141413]/85 px-2.5 py-1.5 font-mono text-[10px] text-[#f7f6f2] backdrop-blur-sm"
          >
            <span className="text-[#f07465]">{telemetry.layer}</span>
            <span className="mx-1.5 opacity-45">·</span>
            <span className="text-[#d4d1c9]">{telemetry.fact}</span>
            <span className="ml-2 opacity-60 tabular-nums">
              ({Math.round(lensPos.nx * 100)}%, {Math.round(lensPos.ny * 100)}%)
            </span>
          </div>

          {/* Opt-in one-line lens hint when first enabled */}
          {lensEnabled && showLensHint && (
            <div
              role="status"
              data-testid="zoom-lens-hint"
              className="pointer-events-none absolute top-12 left-3 z-20 rounded-[6px] border border-[#f07465]/45 bg-[#141413]/90 px-2.5 py-1 font-mono text-[10px] text-[#f7f6f2]"
            >
              {copy.lensHint}
            </div>
          )}

          {/* Loading state indicator */}
          <div className="pointer-events-none absolute top-3 right-3 z-20 rounded-[6px] border border-white/15 bg-[#141413]/80 px-2.5 py-1 font-mono text-[10px] text-[#b8b5ad]">
            {fullLoaded ? copy.loaded : copy.loading}
          </div>

          {/* Zoomable/Pannable sharp artwork canvas */}
          <div
            className="relative z-10 flex h-full w-full items-center justify-center transition-transform duration-150 ease-out"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transitionDuration: isPanning || prefersReduced ? '0ms' : '180ms',
            }}
          >
            {!fullLoaded && zoomSpec.intermediateSrc && (
              <img
                src={zoomSpec.intermediateSrc}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                onLoad={(e) => {
                  if (naturalSize.width === 0) {
                    setNaturalSize({
                      width: e.currentTarget.naturalWidth,
                      height: e.currentTarget.naturalHeight,
                    });
                  }
                }}
                className="max-h-full max-w-full object-contain pointer-events-none drop-shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
              />
            )}
            <img
              src={zoomSpec.src}
              alt={copy.imageAlt(titleInfo.text)}
              referrerPolicy="no-referrer"
              onLoad={(e) => {
                setFullLoaded(true);
                setNaturalSize({
                  width: e.currentTarget.naturalWidth,
                  height: e.currentTarget.naturalHeight,
                });
              }}
              onError={(e) => {
                if (zoomSpec.fallbackSrc && e.currentTarget.src !== zoomSpec.fallbackSrc) {
                  e.currentTarget.src = zoomSpec.fallbackSrc;
                }
              }}
              className={cn(
                'max-h-full max-w-full object-contain pointer-events-none transition-opacity duration-300 drop-shadow-[0_12px_32px_rgba(0,0,0,0.45)]',
                fullLoaded ? 'opacity-100' : 'absolute opacity-0'
              )}
            />
          </div>

          {/* Opt-in 180px Circular 2.5x Lens Magnifier (only active when toggled ON and pointer is on image) */}
          {finePointer && lensEnabled && lensPos.visible && lensPos.insideImage && !isPanning && (
            <div
              data-testid="zoom-lens"
              aria-hidden="true"
              className="zoom-lens-ring pointer-events-none absolute z-30 rounded-full bg-[#141413] bg-no-repeat"
              style={{
                width: `${LENS_DIAMETER}px`,
                height: `${LENS_DIAMETER}px`,
                left: `${clamp(lensPos.px - LENS_DIAMETER / 2, 8, Math.max(8, stageSize.width - LENS_DIAMETER - 8))}px`,
                top: `${clamp(lensPos.py - LENS_DIAMETER / 2, 8, Math.max(8, stageSize.height - LENS_DIAMETER - 8))}px`,
                backgroundImage: `url("${lensSrc}")`,
                backgroundSize: `${lensBgW}px ${lensBgH}px`,
                backgroundPosition: `${Math.round(lensPos.nx * 100)}% ${Math.round(lensPos.ny * 100)}%`,
              }}
            >
              <span className="absolute top-1/2 left-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#f07465]" />
            </div>
          )}

          {/* Bottom-Left Zoom Controls */}
          <div
            data-testid="zoom-controls"
            className="absolute bottom-3 left-3 z-20 flex flex-wrap items-center gap-1 rounded-[8px] border border-white/18 bg-[#141413]/92 p-1 font-mono text-[11px] text-[#f7f6f2] backdrop-blur-md"
          >
            <button
              type="button"
              data-testid="zoom-out-btn"
              onClick={() => applyZoom(zoom - 0.25)}
              disabled={zoom <= ZOOM_MIN}
              aria-label={copy.zoomOutAria}
              className="inline-flex h-8 w-8 items-center justify-center rounded-[5px] hover:bg-white/15 disabled:opacity-35 cursor-pointer"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span className="w-11 text-center tabular-nums">{Math.round(zoom * 100)}%</span>
            <button
              type="button"
              data-testid="zoom-in-btn"
              onClick={() => applyZoom(zoom + 0.25)}
              disabled={zoom >= ZOOM_MAX}
              aria-label={copy.zoomInAria}
              className="inline-flex h-8 w-8 items-center justify-center rounded-[5px] hover:bg-white/15 disabled:opacity-35 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span className="mx-0.5 h-4 w-px bg-white/15" aria-hidden="true" />
            <button
              type="button"
              onClick={() => applyZoom(1)}
              className={cn(
                'h-8 rounded-[5px] px-2 cursor-pointer',
                zoom === 1 ? 'bg-[#f7f6f2] text-[#141413] font-semibold' : 'hover:bg-white/15'
              )}
            >
              {copy.fit}
            </button>
            <button
              type="button"
              data-testid="zoom-toggle-200-btn"
              onClick={() => applyZoom(zoom >= 2 ? 1 : 2)}
              className={cn(
                'h-8 rounded-[5px] px-2 cursor-pointer',
                zoom >= 2 ? 'bg-[#b52f21] text-white font-semibold' : 'hover:bg-white/15'
              )}
            >
              {zoom >= 2 ? '100%' : '200%'}
            </button>
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
              aria-label={copy.resetAria}
              className="inline-flex h-8 w-8 items-center justify-center rounded-[5px] hover:bg-white/15 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Bottom-Right 140x100px Interactive Minimap (visible while zoomed > 100%) */}
          {zoom > 1 && (
            <div
              ref={minimapRef}
              data-testid="zoom-minimap"
              role="application"
              aria-label={copy.minimapAria}
              onPointerDown={(e) => {
                e.stopPropagation();
                minimapDraggingRef.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                panFromMinimapEvent(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (!minimapDraggingRef.current) return;
                e.stopPropagation();
                panFromMinimapEvent(e.clientX, e.clientY);
              }}
              onPointerUp={(e) => {
                minimapDraggingRef.current = false;
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
              }}
              className="zoom-minimap-box absolute right-3 bottom-3 z-20 h-[100px] w-[140px] overflow-hidden rounded-[7px] border border-white/30 bg-[#141413]/90 cursor-crosshair"
            >
              <img
                src={zoomSpec.intermediateSrc ?? zoomSpec.src}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="h-full w-full object-contain opacity-85 pointer-events-none"
              />
              <div
                data-testid="zoom-minimap-rect"
                className="pointer-events-none absolute border-2 border-[#f07465] bg-[#f07465]/18"
                style={{
                  left: `${miniLeftPct}%`,
                  top: `${miniTopPct}%`,
                  width: `${viewBoxWidthPct}%`,
                  height: `${viewBoxHeightPct}%`,
                }}
              />
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Always-Visible Metadata Column */}
        <aside
          data-testid="zoom-metadata-panel"
          aria-label={copy.asideAria}
          className="flex flex-col gap-4 overflow-y-auto bg-[#1a1917] p-5 text-[#f7f6f2] lg:max-h-[74vh]"
        >
          <div className="space-y-1.5 border-b border-white/12 pb-3.5">
            <p className="font-mono text-[10px] tracking-[0.14em] text-[#f07465] uppercase">
              {translateCulture(artwork.culture, lang)} · {translateRegionLabel(artwork.region, lang)}
            </p>
            <h2 className="font-display text-2xl font-medium leading-tight text-[#f7f6f2]">
              {titleInfo.text}
            </h2>
            {titleInfo.spanishFallback && (
              <p className="font-mono text-[10px] text-[#b8b5ad]">{copy.spanishTitleNote}</p>
            )}
            <p className="font-mono text-[11px] text-[#b8b5ad]">
              {copy.originalTitle(artwork.title_original_lang.toUpperCase(), artwork.title_original)}
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs border-b border-white/12 pb-4">
            <div>
              <dt className="font-mono text-[10px] uppercase text-[#b8b5ad]">{copy.date}</dt>
              <dd className="mt-0.5 font-medium text-[#f7f6f2]">{translateEraSuffix(artwork.date_label, lang)}</dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase text-[#b8b5ad]">{copy.license}</dt>
              <dd className="mt-0.5 font-medium text-[#f7f6f2]">{artwork.license} · {copy.licenseOpen}</dd>
            </div>
            <div className="col-span-2">
              <dt className="font-mono text-[10px] uppercase text-[#b8b5ad]">{copy.declaredOrigin}</dt>
              <dd className="mt-0.5 text-[#e3dfd4]">{translatePlace(artwork.place_of_origin, lang)}</dd>
            </div>
            <div className="col-span-2">
              <dt className="font-mono text-[10px] uppercase text-[#b8b5ad]">{copy.currentMuseum}</dt>
              <dd className="mt-0.5 text-[#e3dfd4]">
                {copy.museumLine(
                  artwork.museum.name,
                  translateCountry(artwork.museum.country, lang),
                  artwork.inventory_number
                )}
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="font-mono text-[10px] uppercase text-[#b8b5ad]">{copy.materialAndSize}</dt>
              <dd className="mt-0.5 text-[#e3dfd4]">
                {translateMaterial(artwork.material, lang)}
                {artwork.dimensions ? ` · ${artwork.dimensions}` : ''}
              </dd>
            </div>
          </dl>

          <div className="space-y-1.5 text-xs border-b border-white/12 pb-4">
            <p className="font-mono text-[10px] uppercase text-[#b8b5ad]">{copy.provenance}</p>
            <ul className="space-y-1 text-[#d4d1c9]">
              {(artwork.provenance ?? []).map((p, idx) => (
                <li key={idx}>
                  <span className="font-mono text-[10px] text-[#f07465]">{translateEraSuffix(p.period, lang)}:</span>{' '}
                  {p.event}
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-1.5 text-xs">
            <p className="font-mono text-[10px] uppercase text-[#f07465]">
              {copy.transparent}
            </p>
            <ul className="space-y-1 text-[#d4d1c9]">
              {unknownItems.map((line, i) => (
                <li key={i}>• {line}</li>
              ))}
            </ul>
          </div>

          <div className="mt-auto pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-white/12 text-[11px]">
            <span className="font-mono text-[10px] text-[#b8b5ad]">
              {copy.keyboard}
            </span>
            <a
              href={artwork.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-mono text-[11px] text-[#f07465] hover:underline"
            >
              <span>{copy.officialCatalog}</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          </div>
        </aside>
      </div>
    </motion.div>
  );
}
