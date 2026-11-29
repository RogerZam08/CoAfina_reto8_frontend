import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type Ref } from 'react';
import {
  Figurine,
  figurineBox,
  figurineCycleS,
  processionSpeed,
  type FigurineKind,
} from './Figurine';
import { captureHandoff, takeHandoff, type ArrivedProcession } from './handoff';

export interface ProcessionProps {
  cast: readonly FigurineKind[];
  /** Alto de una figura adulta en px. */
  adultHeight: number;
  /** Espacio mínimo por figura (px); en pantallas estrechas salen menos figuras. */
  minSpacing?: number;
  /**
   * Traspaso entre carriles (T-051): `capture` anota al desmontarse dónde va cada figura;
   * `adopt` arranca con las figuras anotadas, en su sitio y en su paso.
   */
  handoff?: 'capture' | 'adopt';
  laneRef?: Ref<HTMLDivElement>;
  /** Pausa pedida por la persona (T-061): detiene avance y articulaciones, como fuera de pantalla. */
  userPaused?: boolean;
  className?: string;
  style?: CSSProperties;
}

/**
 * Carril con figurillas que cruzan de izquierda a derecha sin patinar: todas avanzan a la misma
 * velocidad y cada una ajusta su ciclo a su tamaño (las bajas dan pasos más cortos y rápidos).
 * Se pausa fuera de pantalla para no gastar fotogramas.
 */
export function Procession({
  cast: fullCast,
  adultHeight,
  minSpacing = 0,
  handoff,
  laneRef,
  userPaused = false,
  className = '',
  style,
}: ProcessionProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);
  const [paused, setPaused] = useState(false);
  const [arrived, setArrived] = useState<ArrivedProcession | null>(null);

  // Medida antes de pintar: la franja nunca se ve vacía en el fotograma del aterrizaje.
  // El traspaso se lee aquí y no al renderizar: la portada lo anota al desmontarse, en este mismo
  // commit, y su limpieza corre antes que los efectos de diseño del Inicio.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (handoff === 'adopt') setArrived(takeHandoff());
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    ro.observe(el);
    const io = new IntersectionObserver(([entry]) => setPaused(!entry.isIntersecting), { rootMargin: '120px' });
    io.observe(el.parentElement ?? el);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  useLayoutEffect(() => {
    if (handoff !== 'capture') return;
    const el = ref.current;
    // La limpieza corre antes de quitar el nodo: las figuras aún están en pantalla.
    return () => {
      if (el) captureHandoff(el);
    };
  }, [handoff]);

  // Pausa natural (T-072): de vez en cuando una figura se queda quieta un paso entero, siempre recién
  // apoyada (nunca en el aire). Van por turnos para que todas se retrasen lo mismo y el grupo no se amontone.
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    let timer = 0;
    let raf = 0;
    let turn = 0;
    const schedule = () => {
      timer = window.setTimeout(pick, 6500 + Math.random() * 4000);
    };
    const pick = () => {
      const lane = ref.current;
      const walkers = lane ? Array.from(lane.querySelectorAll<HTMLElement>('.pz-walker')) : [];
      if (!lane || walkers.length === 0 || lane.dataset.paused === 'true') return schedule();
      const el = walkers[turn++ % walkers.length];
      const rock = el.querySelector<HTMLElement>('.pz-rock');
      const t0 = performance.now();
      const wait = () => {
        const timing = rock?.getAnimations?.()[0]?.effect?.getComputedTiming();
        const u = typeof timing?.progress === 'number' ? timing.progress : -1;
        const s = (u * 2) % 1;
        if (u >= 0 && s > 0.14 && s < 0.26) {
          const cyc = Number(timing?.duration) || 1300;
          el.dataset.rest = 'true';
          timer = window.setTimeout(() => {
            delete el.dataset.rest;
            schedule();
          }, cyc * 0.9);
          return;
        }
        if (performance.now() - t0 > 2000) return schedule();
        raf = requestAnimationFrame(wait);
      };
      raf = requestAnimationFrame(wait);
    };
    schedule();
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, []);

  const cast: readonly FigurineKind[] = arrived
    ? arrived.walkers.map((w) => w.kind)
    : minSpacing > 0 && width > 0
      ? fullCast.slice(0, Math.max(3, Math.min(fullCast.length, Math.floor(width / minSpacing))))
      : fullCast;
  const v = processionSpeed(adultHeight);
  const wMax = adultHeight * 0.6;
  const x0 = -wMax;
  const x1 = width + wMax * 0.2;
  /** Separación desigual en el carril (fracción del recorrido), para que el grupo no vaya en fila de reloj. */
  const JITTER = [0, 0.035, -0.04, 0.025, -0.03, 0.045, -0.02];

  const setRefs = (node: HTMLDivElement | null) => {
    ref.current = node;
    if (typeof laneRef === 'function') laneRef(node);
    else if (laneRef) (laneRef as { current: HTMLDivElement | null }).current = node;
  };

  return (
    <div ref={setRefs} className={`pz-lane ${className}`} style={style} data-paused={paused || userPaused} data-user-paused={userPaused ? 'true' : undefined} data-arrived={arrived ? 'true' : undefined} data-span={(x1 - x0).toFixed(1)} aria-hidden="true">
      {width > 0 &&
        cast.map((kind, i) => {
          // Dos carriles (T-072): las figuras pares van detrás, más pequeñas, un poco más arriba y más
          // lentas (paralaje). El paso se ajusta a su tamaño, así que tampoco patinan.
          const far = cast.length >= 4 && i % 2 === 1;
          const depth = far ? 0.82 : 1;
          const ah = adultHeight * depth;
          const vi = v * depth;
          const Ti = width > 0 ? (x1 - x0) / vi : 0;
          const box = figurineBox(kind, ah);
          const cycleS = figurineCycleS(kind, ah, vi);
          const snap = arrived?.walkers[i];
          // Con traspaso: misma posición y misma fase del paso que tenía en la portada. La que ya salió
          // por la derecha vuelve a entrar por la izquierda tras recorrer lo que le faltaba en el carril
          // de origen; mientras espera, se queda fuera de pantalla (fill-mode backwards).
          let delayS = -((i / cast.length + JITTER[i % JITTER.length] + 1) % 1) * Ti;
          if (snap && arrived) {
            let tx = snap.centerX - box.width / 2;
            if (tx > x1) tx -= arrived.span;
            delayS = tx < x0 ? (x0 - tx) / vi : -((tx - x0) / (x1 - x0)) * Ti;
          }
          const phaseS = snap ? snap.stepFrac * cycleS : i * 0.37;
          const vars = {
            '--x0': `${x0}px`,
            '--x1': `${x1}px`,
            '--T': `${Ti.toFixed(2)}s`,
            bottom: far ? `${(adultHeight * 0.05).toFixed(1)}px` : undefined,
            '--td': `${delayS.toFixed(3)}s`,
            '--xr': `${((i + 0.5) * width) / cast.length - box.width / 2}px`,
          } as CSSProperties;
          return (
            <div key={`${kind}-${i}`} className={`pz-walker${far ? ' is-far' : ''}`} style={vars}>
              <Figurine kind={kind} adultHeight={ah} cycleS={cycleS} phaseS={phaseS} travelPxS={vi} far={far} loading="eager" />
            </div>
          );
        })}
    </div>
  );
}
