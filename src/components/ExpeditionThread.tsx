import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { DoorExpeditionThread } from './DoorExpeditionThread';

export type ExpeditionThreadVariant = 'door' | 'ribbon' | 'journey' | 'footer';

export interface ExpeditionThreadProps {
  variant: ExpeditionThreadVariant;
  /** 0..1 progress used for door seam light gap */
  progress?: number;
  /** Optional active chapter index (0..3) for journey variant */
  activeStep?: number;
  className?: string;
}

const RIBBON_SEGMENTS = [
  'AMATOHTLI · RIETBERG · CLEVELAND · BIRMINGHAM',
  'AMATOHTLI · RIETBERG · CLEVELAND · BIRMINGHAM',
  'AMATOHTLI · RIETBERG · CLEVELAND · BIRMINGHAM',
] as const;

export { DoorExpeditionThread };

/**
 * THE ONE-THREAD MOTIF (`ExpeditionThread.tsx`, v6 Fix 4 + Fix 9).
 *
 *  1. `door`    — Warm 12px paper-coloured light gap (delegates to DoorExpeditionThread; zero red line)
 *  2. `ribbon`  — Continuously moving 12s linear marquee ribbon ("AMATOHTLI · RIETBERG · CLEVELAND")
 *                 that pauses on hover/focus with full legible words (never cut mid-word)
 *  3. `journey` — Linear scroll-drawn path connecting 4 chapters (Origen -> Viaje -> Museo -> Hoy)
 *  4. `footer`  — Crisp 2px dark ink thread line (40% opacity) behind the AMATOHTLI wordmark
 *                 (replaces v5's 26px pink wave completely)
 */
export function ExpeditionThread({
  variant,
  progress = 0,
  activeStep = 0,
  className = '',
}: ExpeditionThreadProps) {
  const prefersReduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 75%', 'end 70%'],
  });
  // Strictly monotonic linear draw (zero overshoot)
  const linearDraw = useTransform(scrollYProgress, [0, 1], [0.05, 1]);

  if (variant === 'door') {
    return <DoorExpeditionThread progress={progress} className={className} />;
  }

  if (variant === 'ribbon') {
    return (
      <div
        ref={containerRef}
        data-testid="expedition-thread-ribbon"
        tabIndex={0}
        role="region"
        aria-label="Cinta de expedición: Amatohtli, Rietberg, Cleveland"
        className={`ribbon-marquee-wrap relative w-full overflow-hidden py-3 select-none focus-visible:outline-2 focus-visible:outline-[#f07465] ${className}`}
      >
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, x: -48 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{
            duration: prefersReduced ? 0.2 : 0.75,
            ease: [0.33, 0, 0, 1],
          }}
          className="relative w-full -rotate-[0.65deg] bg-[#B52F21] py-2.5 shadow-sm"
        >
          <div className="ribbon-marquee-track flex items-center font-mono text-[12px] font-semibold tracking-[0.22em] text-[#F7F6F2] whitespace-nowrap">
            {[...RIBBON_SEGMENTS, ...RIBBON_SEGMENTS].map((segment, idx) => (
              <span key={idx} className="inline-flex items-center px-5">
                <span>{segment}</span>
                <span aria-hidden="true" className="ml-5 opacity-70">
                  ·
                </span>
              </span>
            ))}
          </div>
        </motion.div>
      </div>
    );
  }

  if (variant === 'journey') {
    const stepStops = [12, 37, 63, 88];
    return (
      <div
        ref={containerRef}
        data-testid="expedition-thread-journey"
        aria-hidden="true"
        className={`relative w-full ${className}`}
      >
        {/* Desktop horizontal hand-drawn expedition thread */}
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
          <motion.path
            d="M 24 30 C 180 8, 340 48, 520 26 C 720 4, 920 48, 1176 24"
            fill="none"
            stroke="#B52F21"
            strokeWidth="3"
            strokeLinecap="round"
            style={prefersReduced ? undefined : { pathLength: linearDraw }}
          />
          {stepStops.map((pct, i) => {
            const cx = (pct / 100) * 1200;
            const cy = i % 2 === 0 ? 25 : 31;
            const reached = i <= activeStep;
            return (
              <g key={pct}>
                <circle
                  cx={cx}
                  cy={cy}
                  r={reached ? 6 : 4.5}
                  fill={reached ? '#B52F21' : '#F7F6F2'}
                  stroke="#B52F21"
                  strokeWidth="2"
                />
              </g>
            );
          })}
        </svg>

        {/* Mobile alternative compact thread SVG */}
        <svg
          viewBox="0 0 360 36"
          className="block md:hidden h-8 w-full"
          preserveAspectRatio="none"
        >
          <path
            d="M 10 18 Q 95 4, 180 18 T 350 18"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.18"
            strokeWidth="2"
            strokeDasharray="3 5"
          />
          <motion.path
            d="M 10 18 Q 95 4, 180 18 T 350 18"
            fill="none"
            stroke="#B52F21"
            strokeWidth="2.5"
            strokeLinecap="round"
            style={prefersReduced ? undefined : { pathLength: linearDraw }}
          />
        </svg>
      </div>
    );
  }

  // variant === 'footer' (v6 Fix 9): crisp 2px dark ink thread line at top of footer — zero pink wave, never cuts across text
  return (
    <div
      ref={containerRef}
      data-testid="expedition-thread-footer"
      aria-hidden="true"
      className={`pointer-events-none relative w-full overflow-hidden ${className}`}
    >
      <svg
        data-testid="footer-thread-svg"
        data-stroke-width="2"
        viewBox="0 0 1200 12"
        preserveAspectRatio="none"
        className="block h-[12px] w-full"
      >
        <line
          data-testid="footer-thread-line"
          x1="0"
          y1="6"
          x2="1200"
          y2="6"
          stroke="var(--color-ink)"
          strokeOpacity="0.4"
          strokeWidth="2"
        />
      </svg>
    </div>
  );
}
