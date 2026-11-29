import type { FigurineKind } from './Figurine';

/**
 * Traspaso del desfile entre la portada y la franja del Inicio (T-051).
 * Al desmontarse, el carril de la portada anota dónde está cada figura (centro en px desde el borde
 * izquierdo del carril) y en qué punto de su paso va. El carril de la franja lo lee al montarse y
 * arranca cada figura en ese mismo sitio y en esa misma fase: son las mismas figuras, en el mismo orden.
 */
export interface WalkerSnapshot {
  kind: FigurineKind;
  centerX: number;
  /** Fracción del ciclo de paso (0–1) en el instante del traspaso. */
  stepFrac: number;
}

interface Handoff {
  at: number;
  /** Recorrido completo del carril de origen (px), con sus márgenes fuera de pantalla. */
  span: number;
  walkers: WalkerSnapshot[];
}

export interface ArrivedProcession {
  span: number;
  walkers: WalkerSnapshot[];
}

let pending: Handoff | null = null;

/** Lee las figuras del carril tal y como se ven ahora (con la banda ya en vuelo o aterrizada). */
export function captureHandoff(lane: HTMLElement): void {
  const laneLeft = lane.getBoundingClientRect().left;
  const walkers: WalkerSnapshot[] = [];
  for (const el of Array.from(lane.querySelectorAll<HTMLElement>('.pz-walker'))) {
    const fig = el.querySelector<HTMLElement>('.pz-fig');
    const kind = fig?.dataset.figurine as FigurineKind | undefined;
    if (!fig || !kind) continue;
    const r = el.getBoundingClientRect();
    const joint = fig.querySelector<SVGElement>('.j:not(.far)');
    const progress = joint?.getAnimations?.()[0]?.effect?.getComputedTiming().progress;
    walkers.push({ kind, centerX: r.left - laneLeft + r.width / 2, stepFrac: typeof progress === 'number' ? progress : 0 });
  }
  const span = Number(lane.dataset.span) || lane.clientWidth;
  pending = walkers.length > 0 ? { at: performance.now(), span, walkers } : null;
}

/**
 * Entrega el traspaso solo si es reciente (la franja monta en el mismo commit que desmonta la portada).
 * No se borra al leerlo: en desarrollo, StrictMode monta la franja dos veces y ambas deben verlo.
 */
export function takeHandoff(maxAgeMs = 2500): ArrivedProcession | null {
  const h = pending;
  if (!h || performance.now() - h.at > maxAgeMs) return null;
  return { span: h.span, walkers: h.walkers };
}

/**
 * Durante el vuelo cada figura se encoge; para que el pie de apoyo no patine, su avance se frena en
 * la misma proporción que su escala. Lee la escala real de cada figura en cada fotograma.
 */
export function matchTravelToScale(lane: HTMLElement, durationMs: number): () => void {
  let raf = 0;
  const t0 = performance.now();
  const tick = () => {
    for (const el of Array.from(lane.querySelectorAll<HTMLElement>('.pz-walker'))) {
      const fig = el.querySelector<HTMLElement>('.pz-fig');
      if (!fig) continue;
      const m = getComputedStyle(fig).transform;
      const s = m && m !== 'none' ? new DOMMatrixReadOnly(m).a : 1;
      for (const a of el.getAnimations()) if (a.playbackRate !== s) a.playbackRate = s;
    }
    if (performance.now() - t0 < durationMs) raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}
