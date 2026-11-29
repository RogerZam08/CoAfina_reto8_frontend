import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { ArrowRight, GripVertical } from 'lucide-react';
import { FEATURED_HERO_STATIC, useCollection } from '../context/CollectionContext';
import { markDoorEntered } from '../../lib/storage';
import { buildResponsiveImageSources } from '../../lib/images';
import { runViewTransition } from '../../lib/view-transition';
import { dispatchDoorOpened, markDoorActiveClosed } from '../../lib/door-events';
import { EXPEDITION_ROUTES, type ExpeditionRouteSpec } from '../../lib/routes-data';
import { DoorExpeditionThread } from '../components/DoorExpeditionThread';
import { RouteSheet } from '../components/RouteSheet';

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Exact cubic-bezier(0.7, 0.05, 0.13, 1) (--ease-parallax) evaluator for the
 * 1.2s click-to-open animated drag choreography so clicking plays the exact
 * same door parting + 140px scribe push + warm seam widening as a hand drag.
 */
function cubicBezierParallax(t: number): number {
  const u = clamp(t, 0, 1);
  // 5-iteration Newton solve for x(s) = u on P1=(0.7, 0.05), P2=(0.13, 1)
  let s = u;
  for (let i = 0; i < 6; i++) {
    const cx = 3 * (1 - s) * (1 - s) * s * 0.7 + 3 * (1 - s) * s * s * 0.13 + s * s * s;
    const dx =
      3 * (1 - s) * (1 - s) * 0.7 +
      6 * (1 - s) * s * (0.13 - 0.7) +
      3 * s * s * (1 - 0.13);
    if (Math.abs(dx) < 1e-5) break;
    s = clamp(s - (cx - u) / dx, 0, 1);
  }
  return 3 * (1 - s) * (1 - s) * s * 0.05 + 3 * (1 - s) * s * s * 1.0 + s * s * s;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

// Verified panel artworks from data/objects.json (960w, clear archival tone — Fix 4)
const LEFT_PANEL_ARTWORK = {
  title: 'Figura de la cultura Valdivia · c. 2300–2000 a. C.',
  thumb:
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/98/Museum-Rietberg-Z%C3%BCrich-Inv.Nr.-2025.614-Figur.jpg/500px-Museum-Rietberg-Z%C3%BCrich-Inv.Nr.-2025.614-Figur.jpg',
  full:
    'https://upload.wikimedia.org/wikipedia/commons/9/98/Museum-Rietberg-Z%C3%BCrich-Inv.Nr.-2025.614-Figur.jpg',
} as const;

const RIGHT_PANEL_ARTWORK = {
  title: 'Tejido Chancay con motivos animales · 1000–1470 d. C.',
  thumb:
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/48/Museum-Rietberg-Z%C3%BCrich-Inv.Nr.-2025.1172-Gewebe-mit-Tiermuster.jpg/500px-Museum-Rietberg-Z%C3%BCrich-Inv.Nr.-2025.1172-Gewebe-mit-Tiermuster.jpg',
  full:
    'https://upload.wikimedia.org/wikipedia/commons/4/48/Museum-Rietberg-Z%C3%BCrich-Inv.Nr.-2025.1172-Gewebe-mit-Tiermuster.jpg',
} as const;

/**
 * 0. The Door v6 (Fix 4 + Fix 9):
 *  - Click/tap on grip (<6px movement & <300ms) or Enter/Space plays the exact 1.2s
 *    `--ease-parallax` opening animation (progress 0 -> 1 via RAF) so the 140px bottom-centre
 *    scribe visibly pushes the doors 1:1 and the 12px warm paper light gap widens & fades.
 *  - Zero permanent vertical red line down the middle of the screen.
 *  - Closed panel artworks (Valdivia + Chancay) use grayscale(45%) brightness(0.72) and
 *    warm 0.55 gradient scrim so the artworks are rich and unmistakable while AMATOHTLI stays AA/AAA.
 *  - After opening: fires `amatohtli:doorOpened`, dwells 1.8s on "¿Qué quieres descubrir hoy?",
 *    rises 3 route covers that open the instant `RouteSheet`, plus "Entrar a la expedición →".
 *  - Zero `motion/react` imports so Door JS first-paint stays well under 200 KB gzip.
 */
export function DoorPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const reducedMotion = usePrefersReducedMotion();
  const { objects, ensureLoaded } = useCollection();

  const heroImageSpec = useMemo(
    () =>
      buildResponsiveImageSources({
        thumbUrl: FEATURED_HERO_STATIC.image_thumb_400,
        fullUrl: FEATURED_HERO_STATIC.image_full,
        fallbackUrl: FEATURED_HERO_STATIC.image_fallback,
        variant: 'hero',
      }),
    []
  );

  const leftPanelSpec = useMemo(
    () =>
      buildResponsiveImageSources({
        thumbUrl: LEFT_PANEL_ARTWORK.thumb,
        fullUrl: LEFT_PANEL_ARTWORK.full,
        variant: 'cover',
      }),
    []
  );

  const rightPanelSpec = useMemo(
    () =>
      buildResponsiveImageSources({
        thumbUrl: RIGHT_PANEL_ARTWORK.thumb,
        fullUrl: RIGHT_PANEL_ARTWORK.full,
        variant: 'cover',
      }),
    []
  );

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [progress, setProgress] = useState(0); // 0 = closed, 1 = fully open
  const [isDragging, setIsDragging] = useState(false);
  const [isAutoOpening, setIsAutoOpening] = useState(false);
  const [doorOpened, setDoorOpened] = useState(false);
  const [routesRevealed, setRoutesRevealed] = useState(false);
  const [activeRouteSheet, setActiveRouteSheet] = useState<ExpeditionRouteSpec | null>(null);

  const enteredRef = useRef(false);
  const dwellTimerRef = useRef<number | null>(null);
  const autoOpenRafRef = useRef<number | null>(null);

  const dragRef = useRef<{
    pointerId: number | null;
    startX: number;
    startProgress: number;
    startTime: number;
    lastX: number;
    lastTime: number;
    velocityPxPerMs: number;
    maxMovedPx: number;
    direction: 0 | 1 | -1;
    halfWidth: number;
  }>({
    pointerId: null,
    startX: 0,
    startProgress: 0,
    startTime: 0,
    lastX: 0,
    lastTime: 0,
    velocityPxPerMs: 0,
    maxMovedPx: 0,
    direction: 0,
    halfWidth: 400,
  });

  useEffect(() => {
    markDoorActiveClosed();
    return () => {
      if (dwellTimerRef.current !== null) window.clearTimeout(dwellTimerRef.current);
      if (autoOpenRafRef.current !== null) cancelAnimationFrame(autoOpenRafRef.current);
    };
  }, []);

  const navigateWithSheet = useCallback(
    (to: string, source: 'skip' | 'autostart' | 'button' | 'route-card') => {
      if (enteredRef.current) return;
      enteredRef.current = true;
      markDoorEntered();
      dispatchDoorOpened(source);
      runViewTransition(() => navigate(to, { replace: true }), 'forward');
    },
    [navigate]
  );

  useEffect(() => {
    if (searchParams.get('autostart') === '1') {
      navigateWithSheet('/home', 'autostart');
    }
  }, [searchParams, navigateWithSheet]);

  const finishOpeningAndDwell = useCallback(
    (source: 'drag' | 'button' = 'drag') => {
      setIsDragging(false);
      setIsAutoOpening(false);
      setDoorOpened(true);
      setProgress(1);
      markDoorEntered();
      dispatchDoorOpened(source);
      ensureLoaded();

      const dwellMs = reducedMotion ? 200 : 1800;
      if (dwellTimerRef.current !== null) window.clearTimeout(dwellTimerRef.current);
      dwellTimerRef.current = window.setTimeout(() => {
        setRoutesRevealed(true);
      }, dwellMs);
    },
    [reducedMotion, ensureLoaded]
  );

  /**
   * Plays the full 1.2s `--ease-parallax` drag choreography from `fromProgress -> 1`
   * so clicking/tapping the grip (or pressing Enter/Space) visibly drives the doors,
   * 140px bottom-centre scribe arms, and warm light seam 1:1 before the 1.8s dwell.
   */
  const playOpenAnimation = useCallback(
    (fromProgress: number, source: 'drag' | 'button' = 'drag') => {
      if (doorOpened || isAutoOpening) return;
      if (reducedMotion || fromProgress >= 0.96) {
        finishOpeningAndDwell(source);
        return;
      }

      setIsDragging(false);
      setIsAutoOpening(true);
      ensureLoaded();

      const startP = clamp(fromProgress, 0, 1);
      const durationMs = Math.max(420, Math.round(1200 * (1 - startP)));
      const startTime = performance.now();

      const step = (now: number) => {
        const rawT = clamp((now - startTime) / durationMs, 0, 1);
        const eased = cubicBezierParallax(rawT);
        const nextP = startP + (1 - startP) * eased;
        setProgress(nextP);

        if (rawT < 1) {
          autoOpenRafRef.current = requestAnimationFrame(step);
        } else {
          autoOpenRafRef.current = null;
          finishOpeningAndDwell(source);
        }
      };

      autoOpenRafRef.current = requestAnimationFrame(step);
    },
    [doorOpened, isAutoOpening, reducedMotion, finishOpeningAndDwell, ensureLoaded]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (reducedMotion || doorOpened || isAutoOpening || e.button > 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);

    const width = containerRef.current?.clientWidth || window.innerWidth || 800;
    const now = performance.now();

    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startProgress: progress,
      startTime: now,
      lastX: e.clientX,
      lastTime: now,
      velocityPxPerMs: 0,
      maxMovedPx: 0,
      direction: 0,
      halfWidth: Math.max(width / 2, 160),
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (drag.pointerId !== e.pointerId || doorOpened || isAutoOpening) return;

    const now = performance.now();
    const rawDx = e.clientX - drag.startX;
    drag.maxMovedPx = Math.max(drag.maxMovedPx, Math.abs(rawDx));

    if (drag.direction === 0 && Math.abs(rawDx) >= 4) {
      drag.direction = rawDx >= 0 ? 1 : -1;
    }

    const effectiveDx = drag.direction === 0 ? 0 : rawDx * drag.direction;
    const nextProgress = clamp(drag.startProgress + effectiveDx / drag.halfWidth, 0, 1);

    const dt = Math.max(now - drag.lastTime, 4);
    const stepDx = (e.clientX - drag.lastX) * (drag.direction || 1);
    const instantVx = stepDx / dt;
    drag.velocityPxPerMs = drag.velocityPxPerMs * 0.4 + instantVx * 0.6;
    drag.lastX = e.clientX;
    drag.lastTime = now;

    setProgress(nextProgress);
  };

  const finishDrag = (e: React.PointerEvent<HTMLElement>, canceled: boolean) => {
    const drag = dragRef.current;
    if (drag.pointerId !== e.pointerId) return;

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    drag.pointerId = null;
    setIsDragging(false);

    if (doorOpened || isAutoOpening) return;

    const elapsed = performance.now() - drag.startTime;
    // Fix 4: click/tap (<6px movement and <300ms) plays the exact 1.2s drag choreography
    const isClick = !canceled && drag.maxMovedPx < 6 && elapsed < 300;
    if (isClick) {
      playOpenAnimation(progress, 'drag');
      return;
    }

    const rawDx = e.clientX - drag.startX;
    const effectiveDx = drag.direction === 0 ? 0 : rawDx * drag.direction;
    const finalProgress = clamp(drag.startProgress + effectiveDx / drag.halfWidth, 0, 1);
    const velocity = drag.velocityPxPerMs;

    if (finalProgress >= 0.65 || velocity > 0.5) {
      playOpenAnimation(finalProgress, 'drag');
    } else if (finalProgress < 0.35) {
      setProgress(0);
    } else if (finalProgress >= 0.5) {
      playOpenAnimation(finalProgress, 'drag');
    } else {
      setProgress(0);
    }
  };

  const handleGripKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (doorOpened || isAutoOpening) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      setProgress((prev) => {
        const next = clamp(Math.round((prev + 0.15) * 100) / 100, 0, 1);
        if (next >= 1) {
          finishOpeningAndDwell('drag');
        }
        return next;
      });
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      setProgress((prev) => clamp(Math.round((prev - 0.15) * 100) / 100, 0, 1));
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      playOpenAnimation(progress, 'drag');
    }
  };

  const museumCountsSummary = useMemo(() => {
    if (objects.length === 0) {
      return 'Museum Rietberg · Cleveland Museum of Art · Birmingham Museum of Art · MCHAP Santiago · Sin registro';
    }
    const r = objects.filter((o) => o.museum.id === 'rietberg').length;
    const c = objects.filter((o) => o.museum.id === 'cleveland').length;
    const b = objects.filter((o) => o.museum.id === 'birmingham').length;
    const m = objects.filter((o) => o.museum.id === 'mchap').length;
    const parts = [`Museum Rietberg (${r})`, `Cleveland (${c})`];
    if (b > 0) parts.push(`Birmingham (${b})`);
    if (m > 0) parts.push(`MCHAP Santiago (${m})`);
    return `${parts.join(' · ')} · Sin registro`;
  }, [objects]);

  const activeMuseumCount = useMemo(
    () => new Set(objects.map((o) => o.museum.id)).size || 4,
    [objects]
  );

  const progressPct = Math.round(progress * 100);
  const subtitleHidden = progress > 0.1;

  const liveHint = isAutoOpening
    ? 'Abriendo la sala…'
    : !isDragging && progress === 0
      ? 'Arrastra o haz clic para abrir'
      : progress <= 0.3
        ? 'Sigue arrastrando…'
        : progress <= 0.65
          ? 'Ya se ve la sala…'
          : '¡Suelta para abrir!';

  // During manual drag OR 1.2s RAF click-open, follow progress 1:1 with zero CSS lag
  const panelTransitionClass =
    isDragging || isAutoOpening
      ? ''
      : doorOpened
        ? 'door-panel-sheet'
        : 'door-panel-spring';
  const doorShiftPct = progress * 100;

  // Scribe arm reach driven 1:1 by progress (hands rest on door leaves and push outward)
  const leftHandX = Math.round(48 - progress * 34);
  const rightHandX = Math.round(92 + progress * 34);

  return (
    <div
      ref={containerRef}
      data-testid="door-stage"
      data-door-progress={progressPct}
      data-door-opened={doorOpened ? 'true' : 'false'}
      data-door-auto-opening={isAutoOpening ? 'true' : 'false'}
      data-routes-revealed={routesRevealed ? 'true' : 'false'}
      className="relative h-dvh w-full overflow-hidden bg-[#141413] text-[var(--color-ink)] select-none"
    >
      {/* DESTINATION BEHIND THE DOORS: Crisp 1280w/960w full-bleed Maya limestone panel */}
      <div
        aria-hidden={!doorOpened}
        className="absolute inset-0 z-0 overflow-hidden bg-[#141413]"
      >
        <img
          src={heroImageSpec.src}
          srcSet={heroImageSpec.srcSet}
          sizes={heroImageSpec.sizes}
          fetchPriority="high"
          onError={(e) => {
            if (heroImageSpec.fallbackSrc && e.currentTarget.src !== heroImageSpec.fallbackSrc) {
              e.currentTarget.src = heroImageSpec.fallbackSrc;
              e.currentTarget.removeAttribute('srcset');
            }
          }}
          alt={doorOpened ? `${FEATURED_HERO_STATIC.title_es} — ${FEATURED_HERO_STATIC.museum.name}` : ''}
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center"
          style={{
            filter: `brightness(${0.58 + progress * 0.34})`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#141413]/94 via-[#141413]/46 to-[#141413]/36" />

        {/* Home Question & Dwell Route Covers — stays visible until visitor clicks */}
        <div
          data-testid="door-question-stage"
          className="absolute inset-0 z-10 flex h-full w-full flex-col items-center justify-center overflow-y-auto px-4 py-20 text-center text-[#f7f6f2] sm:px-6"
          style={{
            opacity: clamp(0.18 + progress * 1.25, 0.18, 1),
            background:
              'radial-gradient(ellipse 74% 58% at 50% 48%, rgba(16, 15, 14, 0.78) 0%, rgba(16, 15, 14, 0.42) 64%, transparent 100%)',
          }}
        >
          <p className="font-mono-label text-[#f7f6f2]/88">
            [ SALA PRINCIPAL · {FEATURED_HERO_STATIC.museum.name} ]
          </p>
          {doorOpened ? (
            <h1 className="mt-3 max-w-3xl font-display text-3xl font-medium italic leading-[1.0] tracking-[-0.035em] text-[#f7f6f2] drop-shadow-[0_4px_24px_rgba(0,0,0,0.55)] sm:text-5xl lg:text-6xl">
              ¿Qué quieres descubrir hoy?
            </h1>
          ) : (
            <h2 className="mt-3 max-w-3xl font-display text-3xl font-medium italic leading-[1.0] tracking-[-0.035em] text-[#f7f6f2] drop-shadow-[0_4px_24px_rgba(0,0,0,0.55)] sm:text-5xl lg:text-6xl">
              ¿Qué quieres descubrir hoy?
            </h2>
          )}
          <p className="mt-3 max-w-md font-mono text-[11px] text-[#f7f6f2]/82">
            {FEATURED_HERO_STATIC.title_es} · {FEATURED_HERO_STATIC.culture} ·{' '}
            {FEATURED_HERO_STATIC.date_label}
          </p>

          {/* 3 Route Covers rising beneath the question after 1.8s dwell -> open RouteSheet */}
          {doorOpened && (
            <div
              data-testid="door-route-covers"
              className="mt-7 w-full max-w-4xl space-y-5"
            >
              <div className="grid gap-3 text-left sm:grid-cols-3">
                {EXPEDITION_ROUTES.map((route, idx) => (
                  <button
                    key={route.id}
                    type="button"
                    data-testid={`door-route-${route.id}`}
                    onClick={() => setActiveRouteSheet(route)}
                    style={{
                      opacity: routesRevealed ? 1 : 0,
                      transform: routesRevealed ? 'translateY(0)' : 'translateY(22px)',
                      transitionDelay: reducedMotion ? '0ms' : `${idx * 120}ms`,
                    }}
                    className="door-route-rise group relative overflow-hidden rounded-[10px] border border-white/22 bg-[#141413]/84 p-3.5 text-left backdrop-blur-md hover:border-[#f07465] focus-visible:ring-2 focus-visible:ring-[#f07465] cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={route.fallbackImage}
                        alt=""
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          if (route.fallbackFull && e.currentTarget.src !== route.fallbackFull) {
                            e.currentTarget.src = route.fallbackFull;
                          }
                        }}
                        className="h-14 w-14 shrink-0 rounded-[6px] object-cover border border-white/15"
                      />
                      <div className="min-w-0">
                        <p className="font-mono text-[10px] tracking-[0.12em] text-[#f07465]">
                          {route.doorLabel}
                        </p>
                        <p className="font-display text-lg font-medium text-[#f7f6f2] truncate">
                          {route.title}
                        </p>
                        <p className="text-[11px] text-[#d4d1c9] line-clamp-1">
                          {route.subtitle}
                        </p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              <div
                style={{
                  opacity: routesRevealed ? 1 : 0,
                  transform: routesRevealed ? 'translateY(0)' : 'translateY(14px)',
                  transitionDelay: reducedMotion ? '0ms' : '380ms',
                }}
                className="door-route-rise flex flex-wrap items-center justify-center gap-3 pt-1"
              >
                <button
                  type="button"
                  data-testid="door-enter-expedition-btn"
                  onClick={() => navigateWithSheet('/home', 'button')}
                  className="btn-journey-accent inline-flex h-12 items-center gap-2.5 rounded-[8px] px-7 text-sm font-medium shadow-[var(--shadow-overlay)] cursor-pointer"
                >
                  <span>Entrar a la expedición</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* FIX 4: 140px Maya Scribe standing at bottom-centre behind the grip, arms extending 1:1 */}
      {!reducedMotion && !doorOpened && (
        <div
          aria-hidden="true"
          data-testid="door-push-figure"
          className="pointer-events-none absolute bottom-12 left-1/2 z-25 -translate-x-1/2 text-[#f7f6f2]"
          style={{
            opacity: progress < 0.02 ? 0.34 : clamp(0.45 + Math.sin(progress * Math.PI) * 0.55, 0.2, 0.96),
          }}
        >
          <svg
            width="140"
            height="140"
            viewBox="0 0 140 140"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="drop-shadow-[0_4px_14px_rgba(20,20,19,0.55)]"
          >
            {/* Ground shadow */}
            <ellipse cx="70" cy="130" rx="28" ry="5" fill="#141413" opacity="0.35" stroke="none" />
            {/* Plumed Maya headdress & profile head */}
            <path d="M56 34 C59 19, 81 19, 84 34" />
            <path d="M62 23 C66 13, 76 13, 81 19" stroke="#f07465" strokeWidth="2.2" />
            <circle cx="70" cy="41" r="9.5" fill="rgba(20,20,19,0.45)" />
            {/* Tunic & torso */}
            <path d="M60 54 L80 54 L83 92 L57 92 Z" fill="rgba(20,20,19,0.35)" />
            <path d="M64 64 H76 M63 74 H77" strokeOpacity="0.65" />
            {/* Arms visibly extending left and right 1:1 with door opening progress */}
            <path d={`M60 60 L${leftHandX} 56`} strokeWidth="2.6" />
            <circle cx={leftHandX} cy="56" r="3" fill="#f7f6f2" />
            <path d={`M80 60 L${rightHandX} 56`} strokeWidth="2.6" />
            <circle cx={rightHandX} cy="56" r="3" fill="#f7f6f2" />
            {/* Braced stance */}
            <path d="M63 92 L54 126" strokeWidth="2.4" />
            <path d="M77 92 L86 126" strokeWidth="2.4" />
          </svg>
        </div>
      )}

      {/* FIX 4: Warm 12px paper-coloured light gap seam — ZERO permanent vertical red line */}
      {!reducedMotion && !doorOpened && (
        <DoorExpeditionThread
          progress={progress}
          className="pointer-events-none absolute inset-y-0 left-1/2 z-25 h-full -translate-x-1/2"
        />
      )}

      {/* TOP BAR: Archival mark + instant Saltar link */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-40 flex items-center justify-between px-5 py-5 sm:px-10">
        <span className="font-mono-label text-[11px] text-[#141413]/95 bg-[#f7f6f2]/94 backdrop-blur-[2px] px-2.5 py-1 rounded-[6px] border border-[#dbd7cc]">
          [ ARCHIVO PRECOLOMBINO ABIERTO ]
        </span>
        <Link
          to="/home"
          data-testid="door-skip-link"
          onClick={(e) => {
            e.preventDefault();
            navigateWithSheet('/home', 'skip');
          }}
          className="pointer-events-auto pressable inline-flex h-10 items-center gap-1.5 rounded-[8px] border border-[#bdb8aa] bg-[#ffffff]/96 px-4 text-sm font-medium text-[#141413] shadow-xs hover:border-[#141413] cursor-pointer"
        >
          <span>Saltar</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </header>

      {/* FULL-SCREEN ARCHITECTURAL DOUBLE DOORS — RICH ARTWORK VISIBILITY + AA TITLE */}
      <div
        aria-hidden={doorOpened}
        className="pointer-events-none absolute inset-0 z-20 flex overflow-hidden"
      >
        {/* LEFT DOOR PANEL */}
        <div
          data-testid="door-left"
          className={`relative h-full w-1/2 overflow-hidden bg-[#1e1d1b] shadow-[inset_-14px_0_28px_rgba(20,20,19,0.28)] ${panelTransitionClass}`}
          style={{
            transform: `translateX(${-doorShiftPct}%)`,
            willChange: 'transform',
          }}
        >
          <img
            data-testid="door-panel-art-left"
            src={leftPanelSpec.src}
            srcSet={leftPanelSpec.srcSet}
            sizes="(max-width: 640px) 50vw, 960px"
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover object-center"
            style={{ filter: 'grayscale(45%) brightness(0.72) contrast(1.04)' }}
          />
          {/* Fix 4: reduced wash (0.55) so Valdivia ceramic texture reads clearly */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(135deg, rgba(247,246,242,0.55) 0%, rgba(237,233,223,0.44) 55%, rgba(20,20,19,0.34) 100%)',
            }}
          />
          <div className="absolute inset-y-16 left-5 right-3 rounded-[8px] border border-[#f7f6f2]/30 sm:inset-y-20 sm:left-10 sm:right-5" />

          <span className="absolute bottom-14 left-6 hidden font-mono text-[10px] tracking-[0.12em] text-[#141413] bg-[#f7f6f2]/92 px-2.5 py-1 rounded border border-[#dbd7cc] sm:inline-block">
            {LEFT_PANEL_ARTWORK.title}
          </span>

          {/* Split-seam typography with AA-verified paper scrim halo behind AMATOHTLI */}
          <div className="absolute inset-y-0 left-0 flex w-screen flex-col items-center justify-center px-6 text-center">
            <p
              data-testid="door-subtitle-left"
              className="door-text-fade font-mono-label text-[#141413] bg-[#f7f6f2]/92 px-3 py-1 rounded-[4px] border border-[#dbd7cc]"
              style={{ opacity: subtitleHidden ? 0 : 1 }}
            >
              [ SALA DE ENTRADA · ACCESO LIBRE ]
            </p>
            {doorOpened ? (
              <span className="mt-4 rounded-[10px] bg-[#f7f6f2]/84 px-5 py-1 font-display text-5xl font-medium tracking-[-0.04em] text-[#141413] backdrop-blur-[2px] sm:text-7xl lg:text-8xl">
                AMATOHTLI
              </span>
            ) : (
              <h1 className="mt-4 rounded-[10px] bg-[#f7f6f2]/84 px-5 py-1 font-display text-5xl font-medium tracking-[-0.04em] text-[#141413] backdrop-blur-[2px] sm:text-7xl lg:text-8xl">
                AMATOHTLI
              </h1>
            )}
            <p
              data-testid="door-promise-left"
              className="door-text-fade mx-auto mt-4 max-w-xl rounded-[6px] bg-[#f7f6f2]/92 px-4 py-1.5 text-base leading-relaxed text-[#141413] border border-[#dbd7cc]/70 sm:text-xl"
              style={{
                opacity: subtitleHidden ? 0 : 1,
                transform: subtitleHidden ? 'translateY(6px)' : 'translateY(0)',
              }}
            >
              {objects.length > 0
                ? `${objects.length} piezas verificadas en ${activeMuseumCount} museos del mundo. Una sola exploración.`
                : 'Obras precolombinas verificadas en museos del mundo. Una sola exploración.'}
            </p>
            <div className="h-32 sm:h-36" aria-hidden="true" />
          </div>
        </div>

        {/* RIGHT DOOR PANEL */}
        <div
          data-testid="door-right"
          className={`relative h-full w-1/2 overflow-hidden bg-[#1e1d1b] shadow-[inset_14px_0_28px_rgba(20,20,19,0.28)] ${panelTransitionClass}`}
          style={{
            transform: `translateX(${doorShiftPct}%)`,
            willChange: 'transform',
          }}
        >
          <img
            data-testid="door-panel-art-right"
            src={rightPanelSpec.src}
            srcSet={rightPanelSpec.srcSet}
            sizes="(max-width: 640px) 50vw, 960px"
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover object-center"
            style={{ filter: 'grayscale(45%) brightness(0.72) contrast(1.04)' }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(225deg, rgba(247,246,242,0.55) 0%, rgba(237,233,223,0.44) 55%, rgba(20,20,19,0.34) 100%)',
            }}
          />
          <div className="absolute inset-y-16 left-3 right-5 rounded-[8px] border border-[#f7f6f2]/30 sm:inset-y-20 sm:left-5 sm:right-10" />

          <span className="absolute bottom-14 right-6 hidden font-mono text-[10px] tracking-[0.12em] text-[#141413] bg-[#f7f6f2]/92 px-2.5 py-1 rounded border border-[#dbd7cc] sm:inline-block">
            {RIGHT_PANEL_ARTWORK.title}
          </span>

          <div
            aria-hidden="true"
            className="absolute inset-y-0 right-0 flex w-screen flex-col items-center justify-center px-6 text-center"
          >
            <p
              className="door-text-fade font-mono-label text-[#141413] bg-[#f7f6f2]/92 px-3 py-1 rounded-[4px] border border-[#dbd7cc]"
              style={{ opacity: subtitleHidden ? 0 : 1 }}
            >
              [ SALA DE ENTRADA · ACCESO LIBRE ]
            </p>
            <span className="mt-4 rounded-[10px] bg-[#f7f6f2]/84 px-5 py-1 font-display text-5xl font-medium tracking-[-0.04em] text-[#141413] backdrop-blur-[2px] sm:text-7xl lg:text-8xl">
              AMATOHTLI
            </span>
            <p
              className="door-text-fade mx-auto mt-4 max-w-xl rounded-[6px] bg-[#f7f6f2]/92 px-4 py-1.5 text-base leading-relaxed text-[#141413] border border-[#dbd7cc]/70 sm:text-xl"
              style={{
                opacity: subtitleHidden ? 0 : 1,
                transform: subtitleHidden ? 'translateY(6px)' : 'translateY(0)',
              }}
            >
              {objects.length > 0
                ? `${objects.length} piezas verificadas en ${activeMuseumCount} museos del mundo. Una sola exploración.`
                : 'Obras precolombinas verificadas en museos del mundo. Una sola exploración.'}
            </p>
            <div className="h-32 sm:h-36" aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* INTERACTIVE CONTROLS: Pointer Events circular grip (drag OR click) OR Reduced-Motion button */}
      {!doorOpened &&
        (reducedMotion ? (
          <div className="absolute inset-x-0 bottom-[22%] z-30 flex flex-col items-center justify-center px-6">
            <button
              type="button"
              data-testid="door-reduced-open-btn"
              onClick={() => finishOpeningAndDwell('button')}
              className="btn-journey-accent inline-flex h-13 items-center gap-2.5 rounded-[10px] px-7 text-base font-medium shadow-[var(--shadow-overlay)] cursor-pointer"
            >
              <span>Entrar a Amatohtli</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <>
            <div
              aria-hidden="true"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={(e) => finishDrag(e, false)}
              onPointerCancel={(e) => finishDrag(e, true)}
              style={{ touchAction: 'none' }}
              className="absolute inset-y-24 left-1/2 z-25 w-20 -translate-x-1/2 cursor-grab active:cursor-grabbing"
            />

            {/* Tactile 68px circular door grip — vermilion ring reserved ONLY here on closed Door */}
            <div
              className={`absolute top-[64%] z-30 flex flex-col items-center ${panelTransitionClass}`}
              style={{
                left: `calc(50% + ${progress * 50}%)`,
                transform: 'translate(-50%, -50%)',
              }}
            >
              <div
                data-testid="door-grip"
                role="slider"
                tabIndex={0}
                aria-label="Arrastra o haz clic para abrir la puerta del museo"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progressPct}
                aria-valuetext={`${progressPct}% abierto`}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={(e) => finishDrag(e, false)}
                onPointerCancel={(e) => finishDrag(e, true)}
                onKeyDown={handleGripKeyDown}
                style={{ touchAction: 'none' }}
                className={`group flex h-[68px] w-[68px] items-center justify-center rounded-full border-2 border-[#f7f6f2] bg-[#b52f21] text-white shadow-[0_12px_32px_rgba(20,20,19,0.42),0_0_0_5px_rgba(247,246,242,0.92)] outline-none focus-visible:ring-4 focus-visible:ring-[#f07465] ${
                  isDragging ? 'scale-105 cursor-grabbing bg-[#962418]' : 'cursor-pointer hover:scale-105 hover:bg-[#962418]'
                } transition-[transform,background-color] duration-150`}
              >
                <GripVertical className="h-7 w-7 text-[#f7f6f2]" aria-hidden="true" />
              </div>

              <p
                data-testid="door-hint"
                aria-live="polite"
                className="mt-3.5 whitespace-nowrap rounded-[6px] border border-[#bdb8aa] bg-[#ffffff]/96 px-3 py-1 font-mono text-[11px] font-medium tracking-wide text-[#141413] shadow-sm"
              >
                {liveHint}
              </p>
            </div>
          </>
        ))}

      {/* Subtle archival footer */}
      <footer className="pointer-events-none absolute inset-x-0 bottom-4 z-30 px-6 text-center font-mono text-[11px] text-[#59564f]">
        <span className="rounded-[6px] bg-[#f7f6f2]/92 px-3 py-1 backdrop-blur-[2px] border border-[#dbd7cc]">
          {museumCountsSummary}
        </span>
      </footer>

      {/* Shared instant Route Sheet when clicking any of the 3 rising Door route covers */}
      <RouteSheet
        route={activeRouteSheet}
        objects={objects}
        onClose={() => setActiveRouteSheet(null)}
        onOpenObject={(objectId) => {
          setActiveRouteSheet(null);
          navigateWithSheet(`/object/${encodeURIComponent(objectId)}`, 'route-card');
        }}
        onOpenCollection={(collectionUrl) => {
          setActiveRouteSheet(null);
          navigateWithSheet(collectionUrl, 'route-card');
        }}
      />
    </div>
  );
}
