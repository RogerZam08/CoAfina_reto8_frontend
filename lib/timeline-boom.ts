/**
 * T-017 — Coreografía de la Línea de tiempo con los valores medidos de Two26.
 * Fuente de cada cifra: `docs/scraping/two26/informe.md` (§0, §5.2, §5.3, §8).
 * Solo se usan en `src/routes/TimelinePage.tsx`; no son curvas del sistema
 * (`src/index.css`) hasta que Kepler las apruebe (informe two26 §8).
 */

import type { AppLang } from './i18n';
import { TIMELINE_COPY } from './copy-timeline';

export type CubicBezier = readonly [number, number, number, number];

/**
 * GSAP `back.out(s)` es exactamente `cubic-bezier(1/3, (s+3)/3, 2/3, 1)`
 * (informe two26 §8; se comprueba en `lib/timeline-boom.test.ts`).
 */
export function backOutBezier(overshoot: number): CubicBezier {
  return [1 / 3, (overshoot + 3) / 3, 2 / 3, 1] as const;
}

/** GSAP `back.out(s)` como función: 1 + (t−1)²·((s+1)(t−1) + s). */
export function backOut(overshoot: number) {
  return (t: number): number => {
    const p = t - 1;
    return p * p * ((overshoot + 1) * p + overshoot) + 1;
  };
}

/** Valor y de un cubic-bezier cuyo x es lineal (x1 = 1/3, x2 = 2/3 ⇒ x(u) = u). */
export function bezierYAtLinearX(curve: CubicBezier, t: number): number {
  const [, y1, , y2] = curve;
  const u = 1 - t;
  return 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t;
}

/** Boom de la ruta de servicios: dibujito + globo, `back.out(3.5)` (§5.3). */
export const BOOM_EASE = backOutBezier(3.5); // ≈ [0.333, 2.167, 0.667, 1]
/** Líneas del H1 de Two26: `back.out(1.4)`, 0,85 s con timeScale 0,75 → 1,13 s reales (§5.2). */
export const LINE_EASE = backOutBezier(1.4); // ≈ [0.333, 1.467, 0.667, 1]
/** Pastillas del héroe de Two26: `back.out(2.5)`, 0,55 s, `scale 0.4→1`, `y 20→0` (§5.2). */
export const PILL_EASE = backOutBezier(2.5); // ≈ [0.333, 1.833, 0.667, 1]
/** Trazos SVG del héroe de Two26: `drawSVG → 100%`, 0,9 s, `power2.out` = (.333, 1, .667, 1) (§5.2). */
export const STROKE_EASE: CubicBezier = [1 / 3, 1, 2 / 3, 1] as const;

export const BOOM_TIMING = {
  /** Letras del logo de Two26: `back.out(3)` en 0,6 s, stagger 0,1 s (§5.2). */
  boomS: 0.6,
  /** El globo sale 35 px de scroll después del dibujito (0,02 u de 0,14 u = 14 % del boom ≈ 0,1 s). */
  bubbleLagS: 0.1,
  /** Stagger de las líneas del H1 de Two26 (§5.2). */
  lineStaggerS: 0.12,
  lineS: 1.13,
  pillS: 0.55,
  strokeS: 0.9,
} as const;

/**
 * Inclinación final del globo: Two26 la deja a −5° en una píldora de 248×72 px (§5.3).
 * Aquí la burbuja tiene 2–3 líneas: −5° solo desde 1024 px (≤ 448 px de ancho);
 * por debajo, −2° (la inclinación que ya tenía v9) para no torcer un bloque a todo el ancho.
 */
export function bubbleTiltDeg(viewportWidth: number): number {
  return viewportWidth >= 1024 ? -5 : -2;
}

/**
 * El disparo de Two26 es `start: "top 70%"` (§5.3): el elemento entra cuando su borde
 * superior cruza el 70 % del alto de la ventana. En `IntersectionObserver` eso es un
 * margen inferior de −30 %.
 */
export const TRIGGER_TOP_70_MARGIN = '0px 0px -30% 0px';

/**
 * Pintado del texto que solo avanza: una vez pintado, subir no lo des-pinta.
 * `prev` y `next` en %, el resultado en [floor, 100].
 */
export function latchPaint(prev: number, next: number, floor = 18): number {
  const clamped = Math.min(100, Math.max(floor, next));
  return Math.max(prev, clamped);
}

/**
 * Deriva con el scroll (más movimiento al bajar). `scrub: 1.2` de Two26 (§5.3) ≈ un muelle
 * sobreamortiguado que tarda ≈1,2 s en alcanzar el 98 %: k = 55, c = 20, m = 1
 * (ωn = 7,42 rad/s, ζ = 1,35, polo lento 3,29 s⁻¹ → 4τ ≈ 1,22 s).
 */
export const SCRUB_SPRING = { stiffness: 55, damping: 20, mass: 1 } as const;
export const BUBBLE_DRIFT_PX = 20;

/** Tiempo (s) para que un muelle sobreamortiguado llegue al 98 % (4 constantes de tiempo del polo lento). */
export function overdampedSettleS(spring: { stiffness: number; damping: number; mass: number }): number {
  const wn = Math.sqrt(spring.stiffness / spring.mass);
  const zeta = spring.damping / (2 * Math.sqrt(spring.stiffness * spring.mass));
  if (zeta <= 1) return 4 / (zeta * wn);
  const slowPole = wn * (zeta - Math.sqrt(zeta * zeta - 1));
  return 4 / slowPole;
}

/** Texto que anuncia la barra única (`role="progressbar"`). */
export function timelineProgressLabel(
  pct: number,
  chapterIdx: number,
  chapterCount: number,
  chapterLabel: string,
  lang: AppLang = 'es'
): string {
  const safePct = Math.round(Math.min(100, Math.max(0, pct)));
  return TIMELINE_COPY[lang].progress(safePct, chapterIdx + 1, chapterCount, chapterLabel);
}
