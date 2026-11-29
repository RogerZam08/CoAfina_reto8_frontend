import { useEffect, useId, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { DoorExpeditionThread } from './DoorExpeditionThread';
import { useLanguage } from '../context/LanguageContext';
import { expeditionCopy } from '../../lib/copy-expedition';

export type ExpeditionThreadVariant = 'door' | 'ribbon' | 'journey' | 'footer';

export interface ExpeditionThreadProps {
  variant: ExpeditionThreadVariant;
  /** 0..1 progress used for door seam light gap */
  progress?: number;
  /** External monotonic 0..1 scroll progress for the journey variant */
  journeyProgress?: number;
  /** Active chapter index (0..3) for journey variant */
  activeStep?: number;
  /** T-059: destino del viaje (museo y ciudad, datos del registro) para el remate final */
  arrival?: JourneyArrival;
  className?: string;
}

export interface JourneyArrival {
  museum: string;
  place: string;
}

/**
 * T-059: la llegada se dispara al entrar en el capítulo 04 (progreso ≥ 0,75), cuando la
 * onda aún está en pantalla (al 100 % la sección ya queda bajo la cabecera). En ese
 * momento el trazo termina solo (420 ms) y estampa el sello: acento final, ventana corta.
 */
export const JOURNEY_ARRIVAL_THRESHOLD = 0.75;
const ARRIVAL_STROKE_MS = 420;


// Los cuatro museos del catálogo. El bucle de la cinta avanza exactamente un segmento (medido en el
// navegador), así que la vuelta no da saltos aunque cambie el texto.
const WAVE_SEGMENT = 'AMATOHTLI · RIETBERG · CLEVELAND · MUSEO CHILENO · BIRMINGHAM · ';
const WAVE_TEXT = WAVE_SEGMENT.repeat(5);

function buildSineWavePath(undulatePx: number): string {
  // 4 smooth sine arches across 1600px viewBox, base amplitude 14px +/- 4px undulation
  const baseY = 44;
  const amp = 14 + undulatePx;
  const high = (baseY - amp).toFixed(2);
  const low = (baseY + amp).toFixed(2);
  return `M -240 ${baseY} Q -140 ${high}, -40 ${baseY} T 160 ${baseY} T 360 ${baseY} T 560 ${baseY} T 760 ${baseY} T 960 ${baseY} T 1160 ${baseY} T 1360 ${baseY} T 1560 ${baseY} T 1760 ${baseY} T 1960 ${baseY}`;
}

/**
 * Pure helper computing whether the wave ribbon should be paused (tested in lib/v8-logic.test.ts).
 * Three invisible pause conditions (Fix 2 — zero visible pause button):
 *  (a) hover or keyboard focus on the ribbon region
 *  (b) prefers-reduced-motion
 *  (c) off-screen via IntersectionObserver
 */
export function computeRibbonPausedState(params: {
  prefersReduced: boolean;
  hoveredOrFocused: boolean;
  isOnScreen: boolean;
}): boolean {
  return Boolean(params.prefersReduced || params.hoveredOrFocused || !params.isOnScreen);
}

export { DoorExpeditionThread };

/**
 * THE ONE-THREAD MOTIF (`ExpeditionThread.tsx`, v8 Fix 2 + Fix 8).
 *
 *  1. `door`     — Warm 12px paper-coloured light gap (zero red line)
 *  2. `ribbon`   — Animated SVG sine-wave vermilion band (14px amplitude) with <textPath>
 *                  scrolling smoothly (18s linear) + ±4px wave undulation (6s cycle).
 *                  ZERO visible pause button — pauses invisibly on hover/focus, reduced-motion,
 *                  and off-screen via IntersectionObserver.
 *  3. `journey`  — Linear scroll-drawn path connecting 4 chapters (Origen -> Viaje -> Museo -> Hoy).
 *  (T-017: la variante `timeline` —hilo vertical de la Línea de tiempo— se borró por decisión
 *   de Kepler, handover §7.3: allí queda solo la barra fija horizontal.)
 *  4. `footer`   — Faint archival thread hairline under the living footer crowd.
 */
export function ExpeditionThread({
  variant,
  progress = 0,
  journeyProgress,
  activeStep = 0,
  arrival,
  className = '',
}: ExpeditionThreadProps) {
  const prefersReduced = useReducedMotion();
  const { lang } = useLanguage();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const wavePathId = useId();

  // Fix 2: Invisible pause conditions only (hover/focus, reduced-motion, off-screen IntersectionObserver)
  const [hoverOrFocusPaused, setHoverOrFocusPaused] = useState(false);
  const [isOnScreen, setIsOnScreen] = useState(true);
  const isRibbonPaused = computeRibbonPausedState({
    prefersReduced: Boolean(prefersReduced),
    hoveredOrFocused: hoverOrFocusPaused,
    isOnScreen,
  });

  const waveBandRef = useRef<SVGPathElement | null>(null);
  const waveTextPathRef = useRef<SVGPathElement | null>(null);
  const textPathElRef = useRef<SVGTextPathElement | null>(null);
  const animClockRef = useRef({ marqueeMs: 0, undulateMs: 0, lastTs: 0 });

  useEffect(() => {
    if (variant !== 'ribbon' || typeof IntersectionObserver === 'undefined') return;
    const node = containerRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setIsOnScreen(entry.isIntersecting);
      },
      { threshold: 0.01 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [variant]);

  useEffect(() => {
    if (variant !== 'ribbon') return;
    if (isRibbonPaused) {
      animClockRef.current.lastTs = 0;
      return;
    }

    let rafId = 0;
    // Velocidad de siempre (28 % del trazo cada 18 s); el bucle dura lo que tarda en pasar un segmento.
    const SPEED_PCT_PER_MS = 28 / 18000;
    const UNDULATE_MS = 6000;
    let loopPct = 0;
    const measureLoop = () => {
      const textEl = textPathElRef.current;
      const pathEl = waveTextPathRef.current;
      try {
        const seg = textEl?.getSubStringLength(0, WAVE_SEGMENT.length) ?? 0;
        const total = pathEl?.getTotalLength() ?? 0;
        if (seg > 0 && total > 0) loopPct = (seg / total) * 100;
      } catch {
        /* sin medidas: se usa la estimación de abajo */
      }
      if (!(loopPct > 0)) loopPct = 28 * (WAVE_SEGMENT.length / 35);
    };

    const tick = (now: number) => {
      const clock = animClockRef.current;
      const dt = clock.lastTs > 0 ? Math.min(64, now - clock.lastTs) : 16;
      clock.lastTs = now;

      if (!loopPct) measureLoop();
      const loopMs = loopPct / SPEED_PCT_PER_MS;
      clock.marqueeMs = (clock.marqueeMs + dt) % loopMs;
      clock.undulateMs = (clock.undulateMs + dt) % UNDULATE_MS;

      const offsetPct = -(clock.marqueeMs * SPEED_PCT_PER_MS);
      const undulate = Math.sin((clock.undulateMs / UNDULATE_MS) * Math.PI * 2) * 4;
      const d = buildSineWavePath(undulate);

      if (waveBandRef.current) waveBandRef.current.setAttribute('d', d);
      if (waveTextPathRef.current) waveTextPathRef.current.setAttribute('d', d);
      if (textPathElRef.current) {
        textPathElRef.current.setAttribute('startOffset', `${offsetPct.toFixed(3)}%`);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [variant, isRibbonPaused]);

  if (variant === 'door') {
    return <DoorExpeditionThread progress={progress} className={className} />;
  }

  if (variant === 'ribbon') {
    const initialPath = buildSineWavePath(0);

    return (
      <div
        ref={containerRef}
        tabIndex={0}
        data-testid="expedition-thread-ribbon"
        data-ribbon-shape="sine-wave"
        data-wave-amplitude="14"
        data-marquee-duration="18s"
        data-undulate-duration="6s"
        data-paused={isRibbonPaused ? 'true' : 'false'}
        data-on-screen={isOnScreen ? 'true' : 'false'}
        role="region"
        aria-label={expeditionCopy(lang).thread.ribbonAria}
        onMouseEnter={() => setHoverOrFocusPaused(true)}
        onMouseLeave={() => setHoverOrFocusPaused(false)}
        onFocus={() => setHoverOrFocusPaused(true)}
        onBlur={() => setHoverOrFocusPaused(false)}
        className={`relative w-full overflow-hidden py-2 select-none focus-visible:outline-2 focus-visible:outline-[#f07465] ${className}`}
      >
        <svg
          data-testid="ribbon-wave-svg"
          viewBox="0 0 1600 88"
          preserveAspectRatio="none"
          className="block h-[76px] w-full sm:h-[88px]"
          aria-hidden="true"
        >
          <defs>
            <path id={wavePathId} ref={waveTextPathRef} d={initialPath} fill="none" />
          </defs>
          <path
            d={initialPath}
            fill="none"
            stroke="rgba(20,20,19,0.16)"
            strokeWidth="38"
            strokeLinecap="round"
            transform="translate(0, 3)"
          />
          <path
            ref={waveBandRef}
            data-testid="ribbon-wave-band"
            d={initialPath}
            fill="none"
            stroke="#B52F21"
            strokeWidth="34"
            strokeLinecap="round"
          />
          <text
            fill="#F7F6F2"
            fontSize="13.5"
            fontWeight="600"
            letterSpacing="3.2"
            dy="4.5"
            style={{ fontFamily: 'IBM Plex Mono, monospace' }}
          >
            <textPath
              ref={textPathElRef}
              data-testid="ribbon-text-path"
              href={`#${wavePathId}`}
              startOffset="0%"
            >
              {WAVE_TEXT}
            </textPath>
          </text>
        </svg>
      </div>
    );
  }

  if (variant === 'journey') {
    return (
      <JourneyExpeditionThread
        journeyProgress={journeyProgress}
        activeStep={activeStep}
        arrival={arrival}
        className={className}
        prefersReduced={Boolean(prefersReduced)}
      />
    );
  }

  // variant === 'footer': faint archival thread line beneath the living crowd strip
  return (
    <div
      ref={containerRef}
      data-testid="expedition-thread-footer"
      aria-hidden="true"
      className={`pointer-events-none relative w-full overflow-hidden ${className}`}
    >
      <svg
        data-testid="footer-thread-svg"
        data-stroke-width="1.5"
        viewBox="0 0 1200 8"
        preserveAspectRatio="none"
        className="block h-[8px] w-full"
      >
        <line
          data-testid="footer-thread-line"
          x1="0"
          y1="4"
          x2="1200"
          y2="4"
          stroke="var(--color-ink)"
          strokeOpacity="0.24"
          strokeWidth="1.5"
        />
      </svg>
    </div>
  );
}

function JourneyExpeditionThread({
  journeyProgress,
  activeStep,
  arrival,
  className,
  prefersReduced,
}: {
  journeyProgress?: number;
  activeStep: number;
  arrival?: JourneyArrival;
  className: string;
  prefersReduced: boolean;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stepStops = [12, 37, 63, 88];
  const hasExternalProgress = typeof journeyProgress === 'number';
  const clampedExternal = hasExternalProgress
    ? Math.min(1, Math.max(0.02, journeyProgress))
    : undefined;
  const arrived =
    prefersReduced || (clampedExternal !== undefined && clampedExternal >= JOURNEY_ARRIVAL_THRESHOLD);

  return (
    <div
      ref={containerRef}
      data-testid="expedition-thread-journey"
      data-journey-step={activeStep}
      data-journey-progress={
        clampedExternal !== undefined ? clampedExternal.toFixed(3) : 'auto'
      }
      aria-hidden="true"
      className={`relative w-full ${className}`}
    >
      <svg
        viewBox="0 0 1200 56"
        className="hidden md:block h-12 w-full"
        preserveAspectRatio="none"
      >
        <path
          d="M 24 30 C 180 8, 340 48, 520 26 C 720 4, 920 48, 1176 24"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.18"
          strokeWidth="2"
          strokeDasharray="4 6"
        />
        {hasExternalProgress ? (
          <path
            data-testid="detail-journey-path"
            d="M 24 30 C 180 8, 340 48, 520 26 C 720 4, 920 48, 1176 24"
            fill="none"
            stroke="#B52F21"
            strokeWidth="3"
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray="1"
            strokeDashoffset={
              prefersReduced || (arrival && arrived)
                ? 0
                : Number((1 - clampedExternal!).toFixed(4))
            }
            style={
              arrival && arrived && !prefersReduced
                ? { transition: `stroke-dashoffset ${ARRIVAL_STROKE_MS}ms var(--ease-magic)` }
                : undefined
            }
          />
        ) : (
          <JourneyAutoScrollPath containerRef={containerRef} prefersReduced={prefersReduced} />
        )}
        {stepStops.map((pct, i) => {
          const cx = (pct / 100) * 1200;
          const cy = i % 2 === 0 ? 25 : 31;
          const reached = i <= activeStep;
          return (
            <g key={pct} data-node-reached={reached ? 'true' : 'false'}>
              <circle
                cx={cx}
                cy={cy}
                r={reached ? 6.5 : 4.5}
                fill={reached ? '#B52F21' : '#F7F6F2'}
                stroke="#B52F21"
                strokeWidth="2"
              />
            </g>
          );
        })}
      </svg>

      {arrival && (
        <JourneyArrivalSeal
          arrival={arrival}
          arrived={arrived}
          prefersReduced={prefersReduced}
          layout="desktop"
        />
      )}

      <div className="flex md:hidden items-center gap-3 py-1">
        <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--color-border)]">
          <div
            className="h-full rounded-full bg-[#B52F21]"
            style={{
              width: `${Math.round((prefersReduced ? 1 : (clampedExternal ?? 0.25)) * 100)}%`,
            }}
          />
        </div>
        <span className="font-mono text-[10px] font-semibold text-[var(--color-accent)] tabular-nums">
          0{activeStep + 1} / 04
        </span>
      </div>
    </div>
  );
}

/**
 * T-059: remate de llegada. El trazo termina en un sello bermellón (anillo + punto)
 * con el museo y su ciudad. Secuencia (~0,85 s): el trazo termina (0–420 ms), el anillo
 * se estampa (300–640 ms) y el rótulo se descubre (420–840 ms). Con movimiento reducido
 * todo aparece quieto desde el principio.
 * Escritorio: anclado al extremo del trazo (x = 1176/1200, y = 24/56 del SVG).
 * Móvil: la barra está arriba de las tarjetas, fuera de vista al llegar; el remate va
 * al pie de la sección (lo pinta `JourneyArrivalFoot`, desde ObjectDetailPage).
 */
function JourneyArrivalSeal({
  arrival,
  arrived,
  prefersReduced,
  layout,
}: {
  arrival: JourneyArrival;
  arrived: boolean;
  prefersReduced: boolean;
  layout: 'desktop' | 'mobile';
}) {
  const duration = prefersReduced ? 0 : 0.42;
  const ease = [0.33, 0, 0, 1] as const; // --ease-magic
  const ring = (
    <motion.span
      aria-hidden="true"
      initial={false}
      animate={arrived ? { scale: 1, opacity: 1 } : { scale: 1.9, opacity: 0 }}
      transition={{ duration: prefersReduced ? 0 : 0.34, ease, delay: arrived && !prefersReduced ? 0.3 : 0 }}
      className="relative inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-2 border-[#B52F21] bg-[var(--color-canvas)]"
    >
      <span className="h-[7px] w-[7px] rounded-full bg-[#B52F21]" />
    </motion.span>
  );
  const label = (
    <motion.span
      initial={false}
      animate={
        arrived
          ? { opacity: 1, clipPath: 'inset(0% 0% 0% 0%)' }
          : { opacity: 0, clipPath: 'inset(0% 0% 0% 100%)' }
      }
      transition={{ duration, ease, delay: arrived && !prefersReduced ? 0.42 : 0 }}
      className="inline-block max-w-full font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#B52F21] [text-wrap:balance]"
    >
      {arrival.museum} · {arrival.place}
    </motion.span>
  );

  if (layout === 'desktop') {
    return (
      <div
        data-testid="journey-arrival-seal"
        data-arrived={arrived ? 'true' : 'false'}
        className="pointer-events-none absolute inset-0 hidden md:block"
      >
        <span
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${(1176 / 1200) * 100}%`, top: `${(24 / 56) * 100}%` }}
        >
          {ring}
        </span>
        <span
          className="absolute top-0 whitespace-nowrap leading-[14px]"
          style={{ right: `calc(${(24 / 1200) * 100}% + 14px)` }}
        >
          {label}
        </span>
      </div>
    );
  }

  return (
    <div
      data-testid="journey-arrival-seal-mobile"
      data-arrived={arrived ? 'true' : 'false'}
      className="space-y-1.5 md:hidden"
    >
      <div className="flex items-center">
        <motion.span
          aria-hidden="true"
          initial={false}
          animate={{ scaleX: arrived ? 1 : 0 }}
          transition={{ duration, ease }}
          className="h-[3px] flex-1 origin-left rounded-full bg-[#B52F21]"
        />
        {ring}
      </div>
      <p className="text-right leading-snug">{label}</p>
    </div>
  );
}

/** T-059: pie de la sección del viaje en móvil (el trazo termina en el sello). */
export function JourneyArrivalFoot({
  arrival,
  journeyProgress,
}: {
  arrival: JourneyArrival;
  journeyProgress: number;
}) {
  const prefersReduced = Boolean(useReducedMotion());
  const arrived = prefersReduced || journeyProgress >= JOURNEY_ARRIVAL_THRESHOLD;
  return (
    <JourneyArrivalSeal
      arrival={arrival}
      arrived={arrived}
      prefersReduced={prefersReduced}
      layout="mobile"
    />
  );
}

function JourneyAutoScrollPath({
  containerRef,
  prefersReduced,
}: {
  containerRef: React.RefObject<HTMLDivElement | null>;
  prefersReduced: boolean;
}) {
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 85%', 'end 50%'],
  });
  const fallbackDraw = useTransform(scrollYProgress, [0, 1], [0.05, 1]);

  return (
    <motion.path
      data-testid="detail-journey-path"
      d="M 24 30 C 180 8, 340 48, 520 26 C 720 4, 920 48, 1176 24"
      fill="none"
      stroke="#B52F21"
      strokeWidth="3"
      strokeLinecap="round"
      style={prefersReduced ? undefined : { pathLength: fallbackDraw }}
    />
  );
}
