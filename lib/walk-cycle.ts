/**
 * T-015 — Ciclo de caminata de la multitud (cinemática pura, sin DOM).
 *
 * Esqueleto en unidades del viewBox 84×96 de los caminantes, mirando a la derecha (+x).
 * Rotaciones en grados con el signo de SVG (positivo = horario): un muslo con rotación
 * negativa va hacia delante; una rodilla positiva flexiona (el pie se va hacia atrás).
 *
 * Valores de referencia (docs/scraping/RESUMEN-para-P1.md):
 *  - huyml: paso 480 ms, apoyo 50 % / vuelo 50 %, pie 0–49,5°, torso 0–2,6° por paso.
 *  - two26: ciclo 1589 ms, pie sube 13–15 % de la altura, cabeza rebota ~4 % dos veces por ciclo.
 *  - dontlookup: ciclo 0,98–1,54 s, piernas ±34°, brazos ±26°, rebote ≈3 % de la altura.
 *
 * El apoyo se resuelve con IK de dos huesos sobre un punto de contacto que retrocede a
 * velocidad constante (pie clavado); el vuelo, con cinemática directa interpolada.
 * `src/styles/crowd-walk.css` se genera con `buildCrowdWalkCss()` (ver scripts/gen-crowd-walk-css.ts).
 */

export const WALK_VIEWBOX = { width: 84, height: 96 } as const;
export const GROUND_Y = 92;
export const HIP_REST = { x: 40, y: 59 } as const;
export const THIGH_LEN = 15;
export const SHIN_LEN = 15;
/** Altura del tobillo sobre la suela con el pie plano. */
export const ANKLE_HEIGHT = 3;
/** Talón y punta de la suela en coordenadas locales del pie (origen = tobillo). */
export const FOOT_HEEL = { x: -3.2, y: 3 } as const;
export const FOOT_TOE = { x: 8, y: 3 } as const;
/** Alto de la figura de la suela a la coronilla (y ≈ 7 → 92). */
export const FIGURE_HEIGHT_U = 85;
/** Recorrido del pie en apoyo (zancada relativa al cuerpo), en unidades del viewBox. */
export const STRIDE_U = 30;
/** Fracción del ciclo con el pie en el suelo (huyml: 50 %). */
export const STANCE_FRACTION = 0.5;
const STANCE_HALF = STRIDE_U / 2;

/** Periodo por defecto: 1200 ms = 100 pasos/min, centro del rango medido 960–1589 ms. */
export const DEFAULT_CYCLE_MS = 1200;
export const MIN_CYCLE_MS = 960;
export const MAX_CYCLE_MS = 1600;

/** Zancada en px de una figura de `sizePx` de ancho (viewBox de 84 u). */
export function strideLengthPx(sizePx: number): number {
  return (STRIDE_U * sizePx) / WALK_VIEWBOX.width;
}

/** Anti-deslizamiento: velocidad = zancada / duración del apoyo. */
export function walkSpeedPxPerSec(sizePx: number, cycleMs: number): number {
  return strideLengthPx(sizePx) / ((cycleMs * STANCE_FRACTION) / 1000);
}

/** Inverso: periodo que hace que una figura de `sizePx` no patine a `speedPxPerSec`. */
export function cycleMsForSpeed(sizePx: number, speedPxPerSec: number): number {
  return (strideLengthPx(sizePx) / speedPxPerSec / STANCE_FRACTION) * 1000;
}

export interface WalkPose {
  /** Desplazamiento vertical de la cadera respecto a HIP_REST (negativo = arriba). */
  hipDy: number;
  thigh: number;
  knee: number;
  ankle: number;
  shoulder: number;
  elbow: number;
  lean: number;
  head: number;
}

type Vec = { x: number; y: number };

const DEG = 180 / Math.PI;
const rad = (d: number) => d / DEG;
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const wrap = (p: number) => ((p % 1) + 1) % 1;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOut = (t: number) => (1 - Math.cos(Math.PI * clamp01(t))) / 2;
const easeOut = (t: number) => Math.sin((Math.PI / 2) * clamp01(t));
const easeIn = (t: number) => 1 - Math.cos((Math.PI / 2) * clamp01(t));

function rotate(v: Vec, deg: number): Vec {
  const a = rad(deg);
  return { x: v.x * Math.cos(a) - v.y * Math.sin(a), y: v.x * Math.sin(a) + v.y * Math.cos(a) };
}

/** Dirección de un hueso que cuelga hacia abajo rotado `deg` (convención SVG). */
function boneDir(deg: number): Vec {
  return rotate({ x: 0, y: 1 }, deg);
}

/** Tobillo con el pie plano durante el apoyo: retrocede a velocidad constante (pie clavado). */
function ankleFlatX(p: number): number {
  return HIP_REST.x + STANCE_HALF - (STRIDE_U * p) / STANCE_FRACTION;
}

/**
 * Rebote de la cadera: más alta en media postura (pierna de apoyo vertical) y más baja en el
 * contacto, dos veces por ciclo. HIP_HIGH_Y deja la rodilla de apoyo a ~13° en media postura;
 * HIP_BOB sale de la pierna casi recta (29,85 u) con el talón a media zancada por delante.
 */
const HIP_HIGH_Y = 59.2;
const HIP_BOB = 3.0;
function hipY(p: number): number {
  return HIP_HIGH_Y + (HIP_BOB * (1 + Math.cos(4 * Math.PI * wrap(p)))) / 2;
}

const HEEL_PHASE = 0.07;
const TOE_PHASE_START = 0.38;
const HEEL_STRIKE_DEG = -12;
const TOE_OFF_DEG = 26;

/** Pie en apoyo: ángulo del pie en el mundo y tobillo, con el punto de contacto clavado. */
function stanceFoot(p: number): { ankle: Vec; footDeg: number } {
  const flatX = ankleFlatX(p);
  if (p < HEEL_PHASE) {
    const footDeg = lerp(HEEL_STRIKE_DEG, 0, easeOut(p / HEEL_PHASE));
    const heel = { x: flatX + FOOT_HEEL.x, y: GROUND_Y };
    const off = rotate(FOOT_HEEL, footDeg);
    return { ankle: { x: heel.x - off.x, y: heel.y - off.y }, footDeg };
  }
  if (p < TOE_PHASE_START) {
    return { ankle: { x: flatX, y: GROUND_Y - ANKLE_HEIGHT }, footDeg: 0 };
  }
  const footDeg = lerp(0, TOE_OFF_DEG, easeIn((p - TOE_PHASE_START) / (STANCE_FRACTION - TOE_PHASE_START)));
  const toe = { x: flatX + FOOT_TOE.x, y: GROUND_Y };
  const off = rotate(FOOT_TOE, footDeg);
  return { ankle: { x: toe.x - off.x, y: toe.y - off.y }, footDeg };
}

/** IK de dos huesos con la rodilla hacia delante. */
function solveLeg(hip: Vec, ankle: Vec): { thigh: number; knee: number } {
  const dx = ankle.x - hip.x;
  const dy = ankle.y - hip.y;
  const d = Math.min(Math.hypot(dx, dy), THIGH_LEN + SHIN_LEN - 1e-3);
  const gamma = Math.atan2(-dx, dy) * DEG;
  const delta = Math.acos((THIGH_LEN ** 2 + d ** 2 - SHIN_LEN ** 2) / (2 * THIGH_LEN * d)) * DEG;
  const interior = Math.acos((THIGH_LEN ** 2 + SHIN_LEN ** 2 - d ** 2) / (2 * THIGH_LEN * SHIN_LEN)) * DEG;
  return { thigh: gamma - delta, knee: 180 - interior };
}

function legAt(p: number, hip: Vec): { thigh: number; knee: number; ankle: number } {
  if (p < STANCE_FRACTION) {
    const { ankle, footDeg } = stanceFoot(p);
    const { thigh, knee } = solveLeg(hip, ankle);
    return { thigh, knee, ankle: footDeg - thigh - knee };
  }
  // Vuelo: el tobillo sigue un arco del despegue al contacto (sube antes, detrás del cuerpo).
  const s = (p - STANCE_FRACTION) / (1 - STANCE_FRACTION);
  const off = stanceFoot(STANCE_FRACTION - 1e-9);
  const on = stanceFoot(0);
  // Joroba s·(1−s)³ normalizada (máx 0,1055 en s = 1/4): sube con el pie atrás y baja pronto.
  const lift = (SWING_ANKLE_LIFT / 0.10546875) * s * (1 - s) ** 3;
  const ankle = {
    x: lerp(off.ankle.x, on.ankle.x, easeInOut(Math.pow(s, SWING_X_DELAY))),
    y: lerp(off.ankle.y, on.ankle.y, s) - lift,
  };
  const { thigh, knee } = solveLeg(hip, ankle);
  const footDeg =
    s < SWING_FOOT_FLAT
      ? lerp(off.footDeg, 0, easeOut(s / SWING_FOOT_FLAT))
      : lerp(0, on.footDeg, easeInOut((s - SWING_FOOT_FLAT) / (1 - SWING_FOOT_FLAT)));
  return { thigh, knee, ankle: footDeg - thigh - knee };
}

/** Elevación del tobillo en vuelo (u); la suela sube ≈ 14 % del alto (two26: 13–15 %). */
const SWING_ANKLE_LIFT = 9.2;
/** >1 retrasa el avance del tobillo: primero sube detrás del cuerpo, luego barre hacia delante. */
const SWING_X_DELAY = 1.1;
const SWING_FOOT_FLAT = 0.35;

export const ARM_SWING_DEG = 24;
const ARM_LAG = 0.04;

/** Pose del lado cercano en la fase `p` (0 = contacto del talón cercano). */
export function poseAt(phase: number): WalkPose {
  const p = wrap(phase);
  const hip = { x: HIP_REST.x, y: hipY(p) };
  const leg = legAt(p, hip);
  const arm = Math.cos(2 * Math.PI * (p - ARM_LAG));
  const forward = (1 - Math.cos(2 * Math.PI * (p - 0.5 - 0.06))) / 2;
  return {
    hipDy: hip.y - HIP_REST.y,
    thigh: leg.thigh,
    knee: leg.knee,
    ankle: leg.ankle,
    shoulder: ARM_SWING_DEG * arm,
    elbow: -(8 + 22 * forward),
    lean: -(3 + (2.6 * (1 - Math.cos(4 * Math.PI * (p - 0.15)))) / 2),
    head: 1.5 * Math.cos(4 * Math.PI * (p - 0.2)) * 0.5,
  };
}

/** Pose de reposo para `prefers-reduced-motion` y los glifos estáticos. */
export const REST_POSE: Readonly<WalkPose> = {
  hipDy: 0,
  thigh: -5,
  knee: 4,
  ankle: 1,
  shoulder: -4,
  elbow: -24,
  lean: -2,
  head: 0,
};
/** Lado lejano en reposo (pie un poco atrás). */
export const REST_POSE_FAR: Readonly<WalkPose> = { ...REST_POSE, thigh: 4, knee: 3, ankle: -7, shoulder: 9, elbow: -10 };

/** Tobillo y suela en el mundo para una pose (para medir la elevación del pie). */
export function footWorld(pose: Pick<WalkPose, 'hipDy' | 'thigh' | 'knee' | 'ankle'>): {
  ankle: Vec;
  heel: Vec;
  toe: Vec;
} {
  const hip = { x: HIP_REST.x, y: HIP_REST.y + pose.hipDy };
  const t = boneDir(pose.thigh);
  const k = { x: hip.x + THIGH_LEN * t.x, y: hip.y + THIGH_LEN * t.y };
  const s = boneDir(pose.thigh + pose.knee);
  const ankle = { x: k.x + SHIN_LEN * s.x, y: k.y + SHIN_LEN * s.y };
  const footDeg = pose.thigh + pose.knee + pose.ankle;
  const heel = rotate(FOOT_HEEL, footDeg);
  const toe = rotate(FOOT_TOE, footDeg);
  return {
    ankle,
    heel: { x: ankle.x + heel.x, y: ankle.y + heel.y },
    toe: { x: ankle.x + toe.x, y: ankle.y + toe.y },
  };
}

export interface CycleMetrics {
  samples: number;
  rangeDeg: Record<'thigh' | 'knee' | 'ankle' | 'shoulder' | 'elbow' | 'lean' | 'head', [number, number]>;
  /** Elevación máxima de la suela, en fracción del alto de la figura. */
  footLiftRatio: number;
  /** Rebote de la cadera (pico a pico), en fracción del alto de la figura. */
  bobRatio: number;
  /** Mínimos locales de la cadera por ciclo (debe ser 2). */
  bobsPerCycle: number;
  /** Máximo desplazamiento del punto de contacto respecto a la recta ideal (u). */
  stanceSlipU: number;
  /** Penetración máxima de la suela bajo el suelo (u). */
  groundPenetrationU: number;
}

export function measureCycle(samples = 480): CycleMetrics {
  const keys = ['thigh', 'knee', 'ankle', 'shoulder', 'elbow', 'lean', 'head'] as const;
  const rangeDeg = Object.fromEntries(keys.map((k) => [k, [Infinity, -Infinity]])) as CycleMetrics['rangeDeg'];
  let lowestSole = -Infinity;
  let highestSole = Infinity;
  let maxSwingLift = 0;
  let minHip = Infinity;
  let maxHip = -Infinity;
  let slip = 0;
  let penetration = 0;
  const hips: number[] = [];
  for (let i = 0; i < samples; i++) {
    const p = i / samples;
    const pose = poseAt(p);
    for (const k of keys) {
      rangeDeg[k][0] = Math.min(rangeDeg[k][0], pose[k]);
      rangeDeg[k][1] = Math.max(rangeDeg[k][1], pose[k]);
    }
    const f = footWorld(pose);
    const sole = Math.max(f.heel.y, f.toe.y);
    lowestSole = Math.max(lowestSole, sole);
    highestSole = Math.min(highestSole, sole);
    maxSwingLift = Math.max(maxSwingLift, GROUND_Y - sole);
    penetration = Math.max(penetration, sole - GROUND_Y);
    const hy = HIP_REST.y + pose.hipDy;
    hips.push(hy);
    minHip = Math.min(minHip, hy);
    maxHip = Math.max(maxHip, hy);
    if (p >= HEEL_PHASE && p < TOE_PHASE_START) {
      const ideal = ankleFlatX(p);
      slip = Math.max(slip, Math.abs(f.ankle.x - ideal), Math.abs(f.ankle.y - (GROUND_Y - ANKLE_HEIGHT)));
    }
  }
  let bobs = 0;
  for (let i = 0; i < samples; i++) {
    const prev = hips[(i - 1 + samples) % samples];
    const next = hips[(i + 1) % samples];
    if (hips[i] > prev && hips[i] >= next) bobs++;
  }
  return {
    samples,
    rangeDeg,
    footLiftRatio: maxSwingLift / FIGURE_HEIGHT_U,
    bobRatio: (maxHip - minHip) / FIGURE_HEIGHT_U,
    bobsPerCycle: bobs,
    stanceSlipU: slip,
    groundPenetrationU: penetration,
  };
}

/** Número de poses (keyframes) por ciclo en el CSS generado. */
export const CSS_KEYFRAMES = 24;

const fmt = (n: number) => {
  const r = Math.round(n * 100) / 100;
  return Object.is(r, -0) ? '0' : String(r);
};

export function buildCrowdWalkCss(frames = CSS_KEYFRAMES): string {
  const poses = Array.from({ length: frames + 1 }, (_, i) => poseAt(i / frames));
  const pct = (i: number) => `${fmt((i / frames) * 100)}%`;
  const rot = (name: string, key: keyof WalkPose) =>
    `@keyframes ${name} {\n${poses.map((p, i) => `  ${pct(i)} { transform: rotate(${fmt(p[key])}deg); }`).join('\n')}\n}`;
  const bob = `@keyframes cw-bob {\n${poses
    .map((p, i) => `  ${pct(i)} { transform: translateY(${fmt(p.hipDy)}px); }`)
    .join('\n')}\n}`;
  const m = measureCycle();
  const range = (k: keyof CycleMetrics['rangeDeg']) => `${fmt(m.rangeDeg[k][0])}° … ${fmt(m.rangeDeg[k][1])}°`;
  return `/* GENERADO por scripts/gen-crowd-walk-css.ts desde lib/walk-cycle.ts — no editar a mano.
   T-015: ${frames} poses por ciclo, interpoladas en línea recta. Periodo y fase por figura con
   --cw-t (duración) y --cw-d (retraso negativo). Lado lejano = misma curva desfasada medio ciclo.
   Rangos: muslo ${range('thigh')} · rodilla ${range('knee')} · tobillo ${range('ankle')}
           hombro ${range('shoulder')} · codo ${range('elbow')} · torso ${range('lean')}
   Pie sube ${fmt(m.footLiftRatio * 100)} % del alto · rebote ${fmt(m.bobRatio * 100)} % ×${m.bobsPerCycle} por ciclo. */

${bob}

${rot('cw-thigh', 'thigh')}

${rot('cw-knee', 'knee')}

${rot('cw-ankle', 'ankle')}

${rot('cw-shoulder', 'shoulder')}

${rot('cw-elbow', 'elbow')}

${rot('cw-lean', 'lean')}

${rot('cw-head', 'head')}

.cw-fig [class*='cw-j-'] {
  transform-box: view-box;
  transform-origin: 0 0;
}

@media (prefers-reduced-motion: no-preference) {
  .cw-walk [class*='cw-j-'] {
    animation-duration: var(--cw-t, ${DEFAULT_CYCLE_MS}ms);
    animation-delay: var(--cw-d, 0ms);
    animation-timing-function: linear;
    animation-iteration-count: infinite;
  }
  .cw-walk .cw-far {
    animation-delay: calc(var(--cw-d, 0ms) - var(--cw-t, ${DEFAULT_CYCLE_MS}ms) / 2);
  }
  .cw-walk .cw-j-bob { animation-name: cw-bob; }
  .cw-walk .cw-j-thigh { animation-name: cw-thigh; }
  .cw-walk .cw-j-knee { animation-name: cw-knee; }
  .cw-walk .cw-j-ankle { animation-name: cw-ankle; }
  .cw-walk .cw-j-shoulder { animation-name: cw-shoulder; }
  .cw-walk .cw-j-elbow { animation-name: cw-elbow; }
  .cw-walk .cw-j-lean { animation-name: cw-lean; }
  .cw-walk .cw-j-head { animation-name: cw-head; }
}
`;
}
