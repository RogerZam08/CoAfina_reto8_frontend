import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'motion/react';
import { ExternalLink, Minus, Plus, RotateCcw, Search, X } from 'lucide-react';
import { hasRealDimensions, type ArtworkObject } from '../../lib/schema';
import { safeExternalUrl } from '../../lib/url-safety';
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

interface LookingRoomZoomProps {
  artwork: ArtworkObject;
  unknownItems: readonly string[];
  onClose: () => void;
}

const ZOOM_MIN = 1;
const ZOOM_MAX = 3;
const LENS_DIAMETER = 180;
const LENS_MAGNIFICATION = 2.5;

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function getFocalTelemetry(nx: number, ny: number, artwork: ArtworkObject): {
  layer: string;
  fact: string;
} {
  if (ny < 0.36 && nx < 0.55) {
    return {
      layer: '04 · INSCRIPCIÓN / DETALLE',
      fact: `${artwork.culture} · ${artwork.date_label}`,
    };
  }
  if (nx >= 0.52 && ny >= 0.45) {
    return {
      layer: '03 · TÉCNICA',
      fact: artwork.object_type,
    };
  }
  if (nx >= 0.25 && nx <= 0.72 && ny >= 0.22 && ny <= 0.68) {
    return {
      layer: '02 · MATERIAL',
      fact: artwork.material,
    };
  }
  return {
    layer: '01 · SUPERFICIE',
    fact: hasRealDimensions(artwork.dimensions)
      ? artwork.dimensions
      : artwork.place_of_origin,
  };
}

/**
 * Looking Room Zoom Dialog:
 *  - Lens magnifier defaults to OFF (`lensEnabled = false`), toggled opt-in via "Lupa 2.5×".
 *  - Blurred darkened artwork matte replaces harsh pure-black pillarbox bars on tall vertical pieces.
 *  - Exact image-rect pointer mapping accounting for `zoom` and `pan` AND centering lens backgroundPosition
 *    in exact pixels (`LENS_DIAMETER/2 - nx * lensBgW`) so there is zero edge drift.
 *  - Multi-tier `lensSrc` fallback (`1920w` -> `image_full` -> `image_fallback`).
 */
export function LookingRoomZoom({ artwork, unknownItems, onClose }: LookingRoomZoomProps) {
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

  const initialLensSrc = useMemo(() => {
    const candidate = wikimediaUrlAtWidth(artwork.image_thumb_400, 1920);
    return candidate || zoomSpec.src;
  }, [artwork.image_thumb_400, zoomSpec.src]);

  const [lensSrc, setLensSrc] = useState(initialLensSrc);
  useEffect(() => {
    setLensSrc(initialLensSrc);
  }, [initialLensSrc]);

  // Preload lensSrc so we fall back cleanly to image_full / image_fallback if 1920w fails
  useEffect(() => {
    if (!lensSrc || typeof Image === 'undefined') return;
    let cancelled = false;
    const probe = new Image();
    probe.referrerPolicy = 'no-referrer';
    probe.onerror = () => {
      if (cancelled) return;
      const alt = artwork.image_fallback || artwork.image_full || zoomSpec.fallbackSrc;
      if (alt && alt !== lensSrc) {
        setLensSrc(alt);
      }
    };
    probe.src = lensSrc;
    return () => {
      cancelled = true;
    };
  }, [lensSrc, artwork.image_fallback, artwork.image_full, zoomSpec.fallbackSrc]);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const minimapRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  const [fullLoaded, setFullLoaded] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);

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

  // Effective displayed image rect after applying zoom & pan around stage center
  const transformedImageRect = useMemo(() => {
    const cx = stageSize.width / 2;
    const cy = stageSize.height / 2;
    return {
      x: cx + pan.x + (displayedRect.x - cx) * zoom,
      y: cy + pan.y + (displayedRect.y - cy) * zoom,
      width: displayedRect.width * zoom,
      height: displayedRect.height * zoom,
    };
  }, [displayedRect, stageSize.width, stageSize.height, pan.x, pan.y, zoom]);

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
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();
    return () => {
      document.body.style.overflow = prevOverflow;
    };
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

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === '+' || e.key === '=') {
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
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoom, applyZoom, maxPanForZoom, onClose]);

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
      const mapped = mapStagePointerToImageFrac(px, py, transformedImageRect);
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

  const telemetry = getFocalTelemetry(lensPos.nx, lensPos.ny, artwork);

  const { mx, my } = maxPanForZoom(zoom);
  const viewBoxWidthPct = clamp(100 / zoom, 20, 100);
  const viewBoxHeightPct = clamp(100 / zoom, 20, 100);
  const normPanX = mx > 0 ? -pan.x / (2 * mx) : 0;
  const normPanY = my > 0 ? -pan.y / (2 * my) : 0;
  const miniLeftPct = clamp((0.5 + normPanX) * (100 - viewBoxWidthPct), 0, 100 - viewBoxWidthPct);
  const miniTopPct = clamp((0.5 + normPanY) * (100 - viewBoxHeightPct), 0, 100 - viewBoxHeightPct);

  // Exact pixel lens scaling & centered background offset (eliminates ±90px percentage drift)
  const lensBgW = Math.max(1, Math.round(transformedImageRect.width * LENS_MAGNIFICATION));
  const lensBgH = Math.max(1, Math.round(transformedImageRect.height * LENS_MAGNIFICATION));
  const lensBgX = Math.round(LENS_DIAMETER / 2 - lensPos.nx * lensBgW);
  const lensBgY = Math.round(LENS_DIAMETER / 2 - lensPos.ny * lensBgH);

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Sala de inspección de ${artwork.title_es}`}
      data-testid="detail-zoom-dialog"
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[#0e0e0d]/82 p-3 backdrop-blur-sm sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        data-testid="detail-zoom-panel"
        initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: prefersReduced ? 0.2 : 0.28, ease: [0.33, 0, 0, 1] }}
        className="relative flex max-h-[88vh] w-full max-w-[1200px] flex-col overflow-hidden rounded-[14px] border border-white/15 bg-[#141413] text-[#f7f6f2] shadow-[var(--shadow-overlay)]"
      >
        <div className="flex items-center justify-between gap-4 border-b border-white/12 px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <p className="font-mono text-[10px] tracking-[0.14em] text-[#f07465] uppercase">
              [ SALA DE INSPECCIÓN · {artwork.museum.name} · INV. {artwork.inventory_number} ]
            </p>
            <p className="truncate font-display text-lg font-medium text-[#f7f6f2]">
              {artwork.title_es}
            </p>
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
                <span>Lupa 2.5×</span>
              </button>
            )}
            <button
              ref={closeBtnRef}
              type="button"
              data-testid="zoom-close-btn"
              onClick={onClose}
              aria-label="Cerrar sala de inspección"
              className="inline-flex h-9 w-9 items-center justify-center rounded-[7px] border border-white/20 text-[#f7f6f2] hover:bg-white/15 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="grid flex-1 min-h-0 overflow-y-auto lg:grid-cols-[minmax(0,62%)_minmax(0,38%)] lg:overflow-hidden">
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

            {lensEnabled && showLensHint && (
              <div
                role="status"
                data-testid="zoom-lens-hint"
                className="pointer-events-none absolute top-12 left-3 z-20 rounded-[6px] border border-[#f07465]/45 bg-[#141413]/90 px-2.5 py-1 font-mono text-[10px] text-[#f7f6f2]"
              >
                Pasa el cursor sobre la imagen para ampliar 2.5×
              </div>
            )}

            <div className="pointer-events-none absolute top-3 right-3 z-20 rounded-[6px] border border-white/15 bg-[#141413]/80 px-2.5 py-1 font-mono text-[10px] text-[#b8b5ad]">
              {fullLoaded ? 'Original cargado' : '1280w activo · cargando original…'}
            </div>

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
                alt={`${artwork.title_es} en alta resolución`}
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
                  backgroundPosition: `${lensBgX}px ${lensBgY}px`,
                }}
              >
                <span className="absolute top-1/2 left-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#f07465]" />
              </div>
            )}

            <div
              data-testid="zoom-controls"
              className="absolute bottom-3 left-3 z-20 flex flex-wrap items-center gap-1 rounded-[8px] border border-white/18 bg-[#141413]/92 p-1 font-mono text-[11px] text-[#f7f6f2] backdrop-blur-md"
            >
              <button
                type="button"
                data-testid="zoom-out-btn"
                onClick={() => applyZoom(zoom - 0.25)}
                disabled={zoom <= ZOOM_MIN}
                aria-label="Alejar imagen"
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
                aria-label="Acercar imagen"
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
                Ajustar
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
                aria-label="Restablecer encuadre"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[5px] hover:bg-white/15 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {zoom > 1 && (
              <div
                ref={minimapRef}
                data-testid="zoom-minimap"
                role="application"
                aria-label="Minimapa de encuadre: haz clic o arrastra para desplazar"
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

          <aside
            data-testid="zoom-metadata-panel"
            aria-label="Ficha de la pieza en sala de inspección"
            className="flex flex-col gap-4 overflow-y-auto bg-[#1a1917] p-5 text-[#f7f6f2] lg:max-h-[74vh]"
          >
            <div className="space-y-1.5 border-b border-white/12 pb-3.5">
              <p className="font-mono text-[10px] tracking-[0.14em] text-[#f07465] uppercase">
                {artwork.culture} · {artwork.region}
              </p>
              <h2 className="font-display text-2xl font-medium leading-tight text-[#f7f6f2]">
                {artwork.title_es}
              </h2>
              {artwork.title_original && (
                <p className="font-mono text-[11px] text-[#b8b5ad]">
                  Original ({artwork.title_original_lang.toUpperCase()}): «{artwork.title_original}»
                </p>
              )}
            </div>

            <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs border-b border-white/12 pb-4">
              <div>
                <dt className="font-mono text-[10px] uppercase text-[#b8b5ad]">Fecha</dt>
                <dd className="mt-0.5 font-medium text-[#f7f6f2]">{artwork.date_label}</dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase text-[#b8b5ad]">Licencia</dt>
                <dd className="mt-0.5 font-medium text-[#f7f6f2]">{artwork.license} · Abierta</dd>
              </div>
              <div className="col-span-2">
                <dt className="font-mono text-[10px] uppercase text-[#b8b5ad]">Origen declarado</dt>
                <dd className="mt-0.5 text-[#e3dfd4]">{artwork.place_of_origin}</dd>
              </div>
              <div className="col-span-2">
                <dt className="font-mono text-[10px] uppercase text-[#b8b5ad]">Museo actual</dt>
                <dd className="mt-0.5 text-[#e3dfd4]">
                  {artwork.museum.name} ({artwork.museum.country}) · Inv. {artwork.inventory_number}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="font-mono text-[10px] uppercase text-[#b8b5ad]">Material y medidas</dt>
                <dd className="mt-0.5 text-[#e3dfd4]">
                  {artwork.material}
                  {hasRealDimensions(artwork.dimensions) ? ` · ${artwork.dimensions}` : ''}
                </dd>
              </div>
            </dl>

            {(artwork.provenance ?? []).length > 0 && (
              <div className="space-y-1.5 text-xs border-b border-white/12 pb-4">
                <p className="font-mono text-[10px] uppercase text-[#b8b5ad]">Procedencia registrada</p>
                <ul className="space-y-1 text-[#d4d1c9]">
                  {(artwork.provenance ?? []).map((p, idx) => (
                    <li key={idx}>
                      <span className="font-mono text-[10px] text-[#f07465]">{p.period}:</span>{' '}
                      {p.event}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-1.5 text-xs">
              <p className="font-mono text-[10px] uppercase text-[#f07465]">
                Ficha transparente · qué no consta
              </p>
              <ul className="space-y-1 text-[#d4d1c9]">
                {unknownItems.map((line, i) => (
                  <li key={i}>• {line}</li>
                ))}
              </ul>
            </div>

            <div className="mt-auto pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-white/12 text-[11px]">
              <span className="font-mono text-[10px] text-[#b8b5ad]">
                Teclado: + / − zoom · Flechas mover · 0 ajustar · Esc cerrar
              </span>
              {safeExternalUrl(artwork.source_url) && (
                <a
                  href={safeExternalUrl(artwork.source_url)!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-[11px] text-[#f07465] hover:underline"
                >
                  <span>Catálogo oficial</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
            </div>
          </aside>
        </div>
      </motion.div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
}
