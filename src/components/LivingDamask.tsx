import { useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import {
  WalkingGoldOrfebreGlyph,
  WalkingMayaScribeGlyph,
  WalkingValdiviaGlyph,
} from './CrowdFigureGlyph';
import { walkSpeedPxPerSec } from '../../lib/walk-cycle';

export interface DamaskWalkerConfig {
  id: string;
  kind: 'valdivia' | 'maya' | 'gold';
  /**
   * 'mid': banda media (26 %..66 %), pasa por detrás de las hojas de la puerta.
   * 'floor': suelo bajo las hojas, visible de lado a lado también en móvil.
   */
  lane: 'mid' | 'floor';
  /** Carril vertical en % del alto de la sala (solo 'mid'). */
  topPct: number;
  /** Ancho de la figura en px (72..96; la principal, 96). */
  size: number;
  /** Periodo del ciclo de caminata (960–1600 ms). La velocidad de cruce sale de aquí. */
  cycleMs: number;
  direction: 'ltr' | 'rtl';
  /** Punto del recorrido (0..1) en el que está al cargar, para repartirlas por la sala. */
  startProgress: number;
  /** Posición horizontal fija (%) con prefers-reduced-motion. */
  staticXPct: number;
  /** Desfase del paso para que no pisen todas a la vez. */
  phaseDelayMs: number;
}

/**
 * T-015: 6 caminantes (72–96 px) que cruzan la sala de un lado a otro y salen por el opuesto.
 * Ya no van y vuelven de espaldas: cada uno avanza a zancada / apoyo (lib/walk-cycle.ts), así
 * que el pie de apoyo queda clavado mientras el cuerpo pasa por encima.
 */
export const DOOR_DAMASK_WALKERS: readonly DamaskWalkerConfig[] = [
  { id: 'walker-1', lane: 'mid', kind: 'maya', topPct: 33, size: 96, cycleMs: 1280, direction: 'ltr', startProgress: 0.12, staticXPct: 6, phaseDelayMs: 0 },
  { id: 'walker-2', lane: 'mid', kind: 'valdivia', topPct: 28, size: 84, cycleMs: 1200, direction: 'rtl', startProgress: 0.08, staticXPct: 93, phaseDelayMs: 260 },
  { id: 'walker-3', lane: 'mid', kind: 'gold', topPct: 58, size: 80, cycleMs: 1160, direction: 'ltr', startProgress: 0.86, staticXPct: 8, phaseDelayMs: 480 },
  { id: 'walker-4', lane: 'mid', kind: 'maya', topPct: 60, size: 76, cycleMs: 1120, direction: 'rtl', startProgress: 0.9, staticXPct: 92, phaseDelayMs: 140 },
  { id: 'walker-5', lane: 'floor', kind: 'valdivia', topPct: 0, size: 72, cycleMs: 1240, direction: 'ltr', startProgress: 0.1, staticXPct: 22, phaseDelayMs: 360 },
  { id: 'walker-6', lane: 'floor', kind: 'gold', topPct: 0, size: 72, cycleMs: 1100, direction: 'ltr', startProgress: 0.44, staticXPct: 50, phaseDelayMs: 190 },
  { id: 'walker-7', lane: 'floor', kind: 'maya', topPct: 0, size: 72, cycleMs: 1180, direction: 'ltr', startProgress: 0.77, staticXPct: 78, phaseDelayMs: 610 },
] as const;

/** En móvil el suelo bajo la puerta mide ~70 px: las figuras del suelo bajan a 48 px. */
export function floorWalkerSize(walker: Pick<DamaskWalkerConfig, 'size'>, roomWidthPx: number): number {
  return roomWidthPx < 640 ? Math.round((walker.size * 2) / 3) : walker.size;
}
/** Pies justo encima del pie de foto de la puerta (medido: 860 px a 1440×900, 787 px a 390×844). */
const FLOOR_BOTTOM_PX = { narrow: 60, wide: 46 } as const;

/** Margen fuera de pantalla para entrar y salir sin cortes. */
const CROSS_MARGIN_PX = 24;

/** Recorrido de borde a borde: de -(size + margen) a ancho + margen. */
export function crossingDistancePx(sizePx: number, roomWidthPx: number): number {
  return roomWidthPx + sizePx + 2 * CROSS_MARGIN_PX;
}

/** Duración de un cruce completo sin deslizamiento para un ancho de sala dado. */
export function computeCrossingSec(walker: Pick<DamaskWalkerConfig, 'size' | 'cycleMs'>, roomWidthPx: number): number {
  return crossingDistancePx(walker.size, roomWidthPx) / walkSpeedPxPerSec(walker.size, walker.cycleMs);
}

export const DAMASK_PATTERN_OPACITY = 0.23;
export const DAMASK_TILE_SIZE = 240; // 240x240px tile (~56px crafted glyphs)

interface PointerTracker {
  x: number;
  y: number;
  active: boolean;
  resting: boolean;
}

/**
 * v9 Fix 1 — LIVING DAMASK BACKGROUND & 5 CRAFTED MIDDLE-BAND WALKERS
 *  - Repeating 240x240px custom SVG damask at room opacity (4 redrawn ~56px cultural glyphs
 *    with 2.5px strokes + low-opacity paper/ochre fills — zero stock images).
 *  - 6 caminantes articulados (72–96 px, T-015) que cruzan la banda media; la duración del
 *    cruce sale del ancho de la sala y de zancada / apoyo, sin deslizamiento.
 *  - Reacción al puntero: la cabeza gira ±15° hacia el cursor.
 *  - prefers-reduced-motion: damasco quieto y figuras de pie en pose de reposo.
 */
export function LivingDamask({
  className = '',
  reducedMotion,
}: {
  className?: string;
  reducedMotion?: boolean;
}) {
  const systemReduced = useReducedMotion();
  const prefersReduced = reducedMotion ?? Boolean(systemReduced);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const walkerRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const restTimerRef = useRef<number | null>(null);

  const [pointer, setPointer] = useState<PointerTracker>({
    x: 720,
    y: 450,
    active: false,
    resting: false,
  });
  const [roomWidth, setRoomWidth] = useState(() => (typeof window === 'undefined' ? 1440 : window.innerWidth));
  const [walkerReactions, setWalkerReactions] = useState<
    Record<string, { headDeg: number; driftX: number; driftY: number }>
  >({});

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([entry]) => {
      const w = Math.round(entry.contentRect.width);
      if (w > 0) setRoomWidth(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (prefersReduced) return;

    const handleMove = (e: PointerEvent) => {
      setPointer({ x: e.clientX, y: e.clientY, active: true, resting: false });
      if (restTimerRef.current !== null) {
        window.clearTimeout(restTimerRef.current);
      }
      restTimerRef.current = window.setTimeout(() => {
        setPointer((prev) => (prev.active ? { ...prev, resting: true } : prev));
      }, 320);
    };

    const handleLeave = () => {
      if (restTimerRef.current !== null) {
        window.clearTimeout(restTimerRef.current);
        restTimerRef.current = null;
      }
      setPointer((prev) => ({ ...prev, active: false, resting: false }));
      setWalkerReactions({});
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerleave', handleLeave);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerleave', handleLeave);
      if (restTimerRef.current !== null) {
        window.clearTimeout(restTimerRef.current);
      }
    };
  }, [prefersReduced]);

  useEffect(() => {
    if (prefersReduced || !pointer.active) return;

    const centers: Record<string, { cx: number; cy: number }> = {};

    for (const w of DOOR_DAMASK_WALKERS) {
      const el = walkerRefs.current[w.id];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      centers[w.id] = { cx, cy };
    }

    const next: Record<string, { headDeg: number; driftX: number; driftY: number }> = {};
    for (const w of DOOR_DAMASK_WALKERS) {
      const c = centers[w.id];
      if (!c) continue;
      const dx = pointer.x - c.cx;
      const dy = pointer.y - c.cy;
      const rawDeg = (Math.atan2(dy, Math.abs(dx) + 80) * 180) / Math.PI;
      const headDeg = Number(Math.max(-15, Math.min(15, rawDeg * 0.55)).toFixed(1));

      // T-015: sin deriva hacia el cursor (era un deslizamiento); solo giran la cabeza.
      next[w.id] = { headDeg, driftX: 0, driftY: 0 };
    }
    setWalkerReactions(next);
  }, [pointer, prefersReduced]);

  const patternSvg = useMemo(
    () => (
      <svg
        aria-hidden="true"
        data-testid="living-damask-svg"
        data-pattern-opacity={String(DAMASK_PATTERN_OPACITY)}
        data-tile-size={String(DAMASK_TILE_SIZE)}
        className="h-full w-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* 240x240px custom pre-Columbian damask tile: 4 redrawn ~56px crafted ornaments */}
          <pattern
            id="amatohtli-living-damask"
            width={DAMASK_TILE_SIZE}
            height={DAMASK_TILE_SIZE}
            patternUnits="userSpaceOnUse"
          >
            {/* Subtle woven hairline lattice */}
            <path
              d="M0 120 L120 0 L240 120 L120 240 Z"
              fill="none"
              stroke="#F7F6F2"
              strokeWidth="0.9"
              strokeOpacity="0.24"
            />
            <circle cx="120" cy="120" r="3" fill="#B52F21" fillOpacity="0.55" />

            {/* Glyph 1 (top-left, ~56px): Valdivia sculpted bust */}
            <g transform="translate(32, 30)">
              <path
                d="M11 24 C11 10, 18 5, 28 5 C38 5, 45 10, 45 24 L45 31 L38 31 L38 17 C38 13, 18 13, 18 17 L18 31 L11 31 Z"
                fill="#F7F6F2"
                fillOpacity="0.22"
                stroke="#F7F6F2"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <rect
                x="18"
                y="14"
                width="20"
                height="16"
                rx="4.5"
                fill="#F7F6F2"
                fillOpacity="0.14"
                stroke="#F7F6F2"
                strokeWidth="2.4"
              />
              <line x1="22" y1="21" x2="26" y2="21" stroke="#F7F6F2" strokeWidth="2.2" strokeLinecap="round" />
              <line x1="30" y1="21" x2="34" y2="21" stroke="#F7F6F2" strokeWidth="2.2" strokeLinecap="round" />
              <path
                d="M19 32 L37 32 L40 53 L16 53 Z"
                fill="#F7F6F2"
                fillOpacity="0.18"
                stroke="#F7F6F2"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <line x1="18" y1="42" x2="38" y2="42" stroke="#B52F21" strokeWidth="3.2" strokeOpacity="0.85" />
            </g>

            {/* Glyph 2 (top-right, ~56px): Maya glyph block cartouche */}
            <g transform="translate(152, 32)">
              <rect
                x="4"
                y="4"
                width="48"
                height="48"
                rx="11"
                fill="#F7F6F2"
                fillOpacity="0.16"
                stroke="#F7F6F2"
                strokeWidth="2.6"
              />
              <path
                d="M14 17 H42 V28 H25 V39 H42"
                fill="none"
                stroke="#F7F6F2"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="18" cy="37" r="4" fill="#B52F21" fillOpacity="0.78" stroke="#F7F6F2" strokeWidth="1.8" />
              <rect x="34" y="13" width="8" height="5" rx="1.5" fill="#D9A441" fillOpacity="0.65" />
            </g>

            {/* Glyph 3 (bottom-left, ~56px): Chancay stepped textile diamond */}
            <g transform="translate(32, 152)">
              <polygon
                points="28,3 53,28 28,53 3,28"
                fill="#F7F6F2"
                fillOpacity="0.15"
                stroke="#F7F6F2"
                strokeWidth="2.6"
                strokeLinejoin="round"
              />
              <polygon
                points="28,13 43,28 28,43 13,28"
                fill="#B52F21"
                fillOpacity="0.28"
                stroke="#F7F6F2"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <polygon
                points="28,21 35,28 28,35 21,28"
                fill="#D9A441"
                fillOpacity="0.52"
                stroke="#F7F6F2"
                strokeWidth="1.6"
              />
            </g>

            {/* Glyph 4 (bottom-right, ~56px): Nasca hammered gold frontal ornament */}
            <g transform="translate(150, 154)">
              <path
                d="M4 33 C11 12, 47 12, 54 33 L46 40 C40 25, 18 25, 12 40 Z"
                fill="#D9A441"
                fillOpacity="0.28"
                stroke="#F7F6F2"
                strokeWidth="2.6"
                strokeLinejoin="round"
              />
              <circle cx="29" cy="19" r="5" fill="#B52F21" fillOpacity="0.65" stroke="#F7F6F2" strokeWidth="2" />
              <path
                d="M15 44 Q29 36 43 44"
                fill="none"
                stroke="#F7F6F2"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#amatohtli-living-damask)" />
      </svg>
    ),
    []
  );

  return (
    <div
      ref={rootRef}
      data-testid="door-living-damask"
      data-walker-count={DOOR_DAMASK_WALKERS.length}
      data-pattern-opacity={String(DAMASK_PATTERN_OPACITY)}
      data-tile-size={String(DAMASK_TILE_SIZE)}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${className}`}
    >
      {/* Layer 1: Repeating 240x240px damask ornament at room opacity drifting slowly */}
      <div
        className={
          prefersReduced
            ? 'absolute -inset-[240px]'
            : 'damask-drift-layer absolute -inset-[240px]'
        }
        style={{ opacity: DAMASK_PATTERN_OPACITY }}
      >
        {patternSvg}
      </div>

      {/* Capa 2: 4 caminantes en la banda media + 3 por el suelo bajo las hojas de la puerta */}
      <div className="absolute inset-0">
        <div
          data-testid="door-floor-line"
          className="absolute inset-x-0 h-px bg-[#F7F6F2]/[0.14]"
          style={{ bottom: (roomWidth < 640 ? FLOOR_BOTTOM_PX.narrow : FLOOR_BOTTOM_PX.wide) + 3 }}
        />
        {DOOR_DAMASK_WALKERS.map((w) => {
          const reaction = walkerReactions[w.id] ?? { headDeg: 0, driftX: 0, driftY: 0 };
          const size = w.lane === 'floor' ? floorWalkerSize(w, roomWidth) : w.size;
          const crossSec = computeCrossingSec({ size, cycleMs: w.cycleMs }, roomWidth);
          const offscreen = size + CROSS_MARGIN_PX;
          const laneTop: React.CSSProperties =
            w.lane === 'floor'
              ? { bottom: roomWidth < 640 ? FLOOR_BOTTOM_PX.narrow : FLOOR_BOTTOM_PX.wide }
              : { top: `${w.topPct}%` };
          const fromX = w.direction === 'ltr' ? -offscreen : roomWidth + CROSS_MARGIN_PX;
          const toX = w.direction === 'ltr' ? roomWidth + CROSS_MARGIN_PX : -offscreen;
          const crossStyle: React.CSSProperties & Record<`--${string}`, string> = {
            position: 'absolute',
            ...laneTop,
            left: 0,
            '--cross-from': `${fromX}px`,
            '--cross-to': `${toX}px`,
            animation: `walker-cross ${crossSec.toFixed(2)}s linear ${(-w.startProgress * crossSec).toFixed(2)}s infinite`,
            willChange: 'transform',
          };

          return (
            <div
              key={w.id}
              ref={(el) => {
                walkerRefs.current[w.id] = el;
              }}
              data-testid="door-damask-walker"
              data-walker-id={w.id}
              data-walker-kind={w.kind}
              data-walker-size={size}
              data-walker-lane={w.lane}
              data-walker-cycle-ms={w.cycleMs}
              data-walker-cross-sec={crossSec.toFixed(2)}
              data-head-deg={reaction.headDeg}
              style={
                prefersReduced
                  ? {
                      position: 'absolute',
                      ...laneTop,
                      left: `${w.staticXPct}%`,
                      transform: w.lane === 'floor' ? 'translateX(-50%)' : 'translate(-50%, -50%)',
                    }
                  : crossStyle
              }
            >
              <div
                style={{
                  transform: `translate3d(${reaction.driftX}px, ${reaction.driftY}px, 0)`,
                  transition: 'transform 600ms var(--ease-osmo)',
                  opacity: 0.94,
                }}
              >
                {w.kind === 'valdivia' ? (
                  <WalkingValdiviaGlyph
                    size={size}
                    headTurnDeg={reaction.headDeg}
                    facing={w.direction === 'ltr' ? 'right' : 'left'}
                    animateWalk={!prefersReduced}
                    cycleMs={w.cycleMs}
                    phaseDelayMs={w.phaseDelayMs}
                    onDark
                  />
                ) : w.kind === 'maya' ? (
                  <WalkingMayaScribeGlyph
                    size={size}
                    headTurnDeg={reaction.headDeg}
                    facing={w.direction === 'ltr' ? 'right' : 'left'}
                    animateWalk={!prefersReduced}
                    cycleMs={w.cycleMs}
                    phaseDelayMs={w.phaseDelayMs}
                    onDark
                  />
                ) : (
                  <WalkingGoldOrfebreGlyph
                    size={size}
                    headTurnDeg={reaction.headDeg}
                    facing={w.direction === 'ltr' ? 'right' : 'left'}
                    animateWalk={!prefersReduced}
                    cycleMs={w.cycleMs}
                    phaseDelayMs={w.phaseDelayMs}
                    onDark
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
