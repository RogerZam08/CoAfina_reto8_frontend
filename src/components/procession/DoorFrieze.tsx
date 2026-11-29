import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { FIGURINE_SOURCES, figurineBox, figurineSrc, type FigurineKind } from './Figurine';

export interface DoorFriezeProps {
  cast: readonly FigurineKind[];
  /** Alto de una figura adulta en px. */
  adultHeight: number;
  /** Pausa pedida por la persona (T-061): detiene la respiración y la reacción al puntero. */
  paused?: boolean;
  /** Etiqueta corta (solo cultura) en pantallas estrechas. */
  compact?: boolean;
}

/** Escalón de llegada (ms): entran de una en una, la última del friso primero (artifact T-079, opción b). */
const ARRIVE_STEP_MS = 300;
/** Separación desigual del friso, en fracción del ancho: que no parezca una fila de reloj. */
const SLOT_NUDGE = [0, -0.008, 0.01, -0.006, 0.008, -0.004];
/** Espera máxima a las fotos antes de empezar la llegada (ms). */
const READY_CAP_MS = 450;

/**
 * T-086 · Friso de la portada, «Llegan y se quedan» (opción b del artifact de T-079, elegida por Kepler).
 * Las piezas llegan desde la derecha con cuatro pasos cortos, se asientan en su sitio como en una vitrina y
 * muestran su ficha (cultura e inventario). Quietas, respiran y se desplazan un poco con el puntero según su
 * profundidad. Al entrar al archivo siguen andando hacia la derecha (door.css, `data-leaving`).
 */
export function DoorFrieze({ cast, adultHeight, paused = false, compact = false }: DoorFriezeProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // La llegada espera a que las fotos estén decodificadas (o 450 ms como mucho): ninguna aparece a medio camino.
  useEffect(() => {
    if (width === 0 || ready) return;
    const imgs = Array.from(ref.current?.querySelectorAll('img') ?? []);
    const cap = window.setTimeout(() => setReady(true), READY_CAP_MS);
    Promise.all(imgs.map((img) => img.decode().catch(() => undefined))).then(() => setReady(true));
    return () => window.clearTimeout(cap);
  }, [width, ready]);

  // Parallax con el puntero: una variable CSS suavizada en el carril; sin renders de React.
  useEffect(() => {
    const el = ref.current;
    if (!el || paused) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) return;
    let target = 0;
    let value = Number(el.style.getPropertyValue('--px')) || 0;
    let raf = 0;
    const step = () => {
      value += (target - value) * 0.08;
      el.style.setProperty('--px', value.toFixed(4));
      raf = Math.abs(target - value) > 0.001 ? requestAnimationFrame(step) : 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(step);
    };
    const onMove = (e: PointerEvent) => {
      target = (e.clientX / window.innerWidth - 0.5) * 2;
      kick();
    };
    const onLeave = () => {
      target = 0;
      kick();
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      cancelAnimationFrame(raf);
    };
  }, [paused]);

  const n = cast.length;
  const [a, b] = compact ? [0.1, 0.9] : [0.08, 0.92];

  return (
    <div ref={ref} className="fz-lane" data-ready={ready ? 'true' : undefined} data-paused={paused ? 'true' : undefined} aria-hidden="true">
      {width > 0 &&
        cast.map((kind, i) => {
          // Dos planos (como en T-072): las figuras pares van un poco detrás y se mueven la mitad con el puntero.
          const far = n >= 4 && i % 2 === 1;
          const depth = far ? 0.9 : 1;
          const box = figurineBox(kind, adultHeight * depth);
          const { culture, inventory, ratio } = FIGURINE_SOURCES[kind];
          const cx = (a + ((b - a) * (i + 0.5)) / n + SLOT_NUDGE[i % SLOT_NUDGE.length]) * width;
          const vars = {
            width: `${box.width.toFixed(1)}px`,
            height: `${box.height.toFixed(1)}px`,
            '--x': `${(cx - box.width / 2).toFixed(1)}px`,
            '--pk': far ? '5px' : '10px',
            '--from': `${(width - (cx - box.width / 2) + 20).toFixed(1)}px`,
            '--arrive-d': `${(n - 1 - i) * ARRIVE_STEP_MS}ms`,
            '--out': `${(width * 0.5).toFixed(1)}px`,
            '--leave-d': `${(n - 1 - i) * 40}ms`,
            '--breath': `${(4.8 + i * 0.26).toFixed(2)}s`,
            '--breath-d': `${(-i * 0.7).toFixed(1)}s`,
          } as CSSProperties;
          return (
            <div key={kind} className={`fz-fig${far ? ' is-far' : ''}`} style={vars} data-figurine={kind}>
              <span className="fz-shadow" />
              <div className="fz-clip">
                <div className="fz-body">
                  <div className="fz-breath">
                    <img
                      src={figurineSrc(kind, 160)}
                      srcSet={`${figurineSrc(kind, 160)} ${Math.round(160 * ratio)}w, ${figurineSrc(kind, 480)} ${Math.round(480 * ratio)}w`}
                      sizes={`${Math.ceil(box.width)}px`}
                      width={Math.round(box.width)}
                      height={Math.round(box.height)}
                      alt=""
                      decoding="async"
                      draggable={false}
                    />
                  </div>
                </div>
              </div>
              <span className="fz-lbl">{compact ? culture : `${culture} · ${inventory}`}</span>
            </div>
          );
        })}
    </div>
  );
}
