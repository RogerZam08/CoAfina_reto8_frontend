import { useLayoutEffect, useRef, useState, type CSSProperties, type Ref } from 'react';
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

  const cast: readonly FigurineKind[] = arrived
    ? arrived.walkers.map((w) => w.kind)
    : minSpacing > 0 && width > 0
      ? fullCast.slice(0, Math.max(3, Math.min(fullCast.length, Math.floor(width / minSpacing))))
      : fullCast;
  const v = processionSpeed(adultHeight);
  const wMax = adultHeight * 0.6;
  const x0 = -wMax;
  const x1 = width + wMax * 0.2;
  const T = width > 0 ? (x1 - x0) / v : 0;

  const setRefs = (node: HTMLDivElement | null) => {
    ref.current = node;
    if (typeof laneRef === 'function') laneRef(node);
    else if (laneRef) (laneRef as { current: HTMLDivElement | null }).current = node;
  };

  return (
    <div ref={setRefs} className={`pz-lane ${className}`} style={style} data-paused={paused || userPaused} data-user-paused={userPaused ? 'true' : undefined} data-arrived={arrived ? 'true' : undefined} data-span={(x1 - x0).toFixed(1)} aria-hidden="true">
      {width > 0 &&
        cast.map((kind, i) => {
          const box = figurineBox(kind, adultHeight);
          const cycleS = figurineCycleS(kind, adultHeight, v);
          const snap = arrived?.walkers[i];
          // Con traspaso: misma posición y misma fase del paso que tenía en la portada. La que ya salió
          // por la derecha vuelve a entrar por la izquierda tras recorrer lo que le faltaba en el carril
          // de origen; mientras espera, se queda fuera de pantalla (fill-mode backwards).
          let delayS = -(i / cast.length) * T;
          if (snap && arrived) {
            let tx = snap.centerX - box.width / 2;
            if (tx > x1) tx -= arrived.span;
            delayS = tx < x0 ? (x0 - tx) / v : -((tx - x0) / (x1 - x0)) * T;
          }
          const phaseS = snap ? snap.stepFrac * cycleS : i * 0.37;
          const vars = {
            '--x0': `${x0}px`,
            '--x1': `${x1}px`,
            '--T': `${T.toFixed(2)}s`,
            '--td': `${delayS.toFixed(3)}s`,
            '--xr': `${((i + 0.5) * width) / cast.length - box.width / 2}px`,
          } as CSSProperties;
          return (
            <div key={`${kind}-${i}`} className="pz-walker" style={vars}>
              <Figurine kind={kind} adultHeight={adultHeight} cycleS={cycleS} phaseS={phaseS} travelPxS={v} loading="eager" />
            </div>
          );
        })}
    </div>
  );
}
