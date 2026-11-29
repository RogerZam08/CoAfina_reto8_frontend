import type { CSSProperties } from 'react';

/**
 * Figurillas del desfile (T-070). Ya no se dibujan con código: cada figura es la foto de una pieza
 * real del archivo (Museum Rietberg, Zúrich, CC0 1.0), recortada sobre el fondo blanco del estudio
 * (`scripts/t070/cutout.py`). La pieza no se corta en miembros: camina como un juguete de barro (T-072),
 * girando sobre el borde de un pie que queda clavado y ganando terreno solo en el vuelo.
 * Las alturas relativas son de composición, no de escala real (la Valdivia mide 5 cm).
 */
export type FigurineKind = 'valdivia' | 'chupicuaro' | 'chancay' | 'olmeca' | 'nayarit' | 'jalisco' | 'tlatilco';

interface FigurineSource {
  /** Id de la pieza en el catálogo (`/object/:id`). */
  id: string;
  inventory: string;
  culture: string;
  /** Ancho / alto del recorte. */
  ratio: number;
  /** Alto relativo a una figura adulta del desfile. */
  scale: number;
}

export const FIGURINE_SOURCES: Record<FigurineKind, FigurineSource> = {
  valdivia: { id: 'rietberg-2025-614', inventory: '2025.614', culture: 'Valdivia', ratio: 0.5017, scale: 0.86 },
  chupicuaro: { id: 'rietberg-2025-411', inventory: '2025.411', culture: 'Chupícuaro', ratio: 0.4584, scale: 1 },
  chancay: { id: 'rietberg-2025-1294', inventory: '2025.1294', culture: 'Chancay', ratio: 0.5064, scale: 0.96 },
  olmeca: { id: 'rietberg-2025-539', inventory: '2025.539', culture: 'Olmeca', ratio: 0.3716, scale: 0.86 },
  nayarit: { id: 'rietberg-2025-407', inventory: '2025.407', culture: 'Nayarit', ratio: 0.5738, scale: 0.82 },
  jalisco: { id: 'rietberg-2025-377', inventory: '2025.377', culture: 'Jalisco', ratio: 0.5295, scale: 0.88 },
  tlatilco: { id: 'rietberg-2025-546', inventory: '2025.546', culture: 'Tlatilco', ratio: 0.4267, scale: 0.92 },
};

export const FIGURINE_KINDS = Object.keys(FIGURINE_SOURCES) as FigurineKind[];

/** Ciclo de una figura adulta (s): dos balanceos, uno por pie. */
export const ADULT_CYCLE_S = 1.3;
/** Avance por ciclo en altos de figura adulta: la velocidad del desfile es 0,46 altos por ciclo. */
const STRIDE_PER_HEIGHT = 0.6;

/** Caja de cada figurilla respecto al alto de una figura adulta. */
export function figurineBox(kind: FigurineKind, adultHeight: number) {
  const { ratio, scale } = FIGURINE_SOURCES[kind];
  const h = adultHeight * scale;
  return { width: h * ratio, height: h, unit: h / 96, sink: 0 };
}

/** Ciclo (s): las piezas bajas se mecen más rápido, con el mismo avance del carril. */
export function figurineCycleS(kind: FigurineKind, adultHeight: number, speedPxS: number) {
  const { height } = figurineBox(kind, adultHeight);
  // Pasos proporcionales a la raíz del alto (como un péndulo); nunca más lentos que 1,6 s ni más rápidos que 0,8 s.
  const natural = ADULT_CYCLE_S * Math.sqrt(height / Math.max(1, adultHeight));
  void speedPxS;
  return Math.min(1.6, Math.max(0.8, natural));
}

/** Velocidad del desfile (px/s) para una figura adulta de alto h. */
export function processionSpeed(adultHeight: number) {
  return (STRIDE_PER_HEIGHT * adultHeight) / ADULT_CYCLE_S;
}

// En tests (tsx) no hay import.meta.env: la app se sirve desde la raíz.
const BASE = import.meta.env?.BASE_URL ?? '/';
export function figurineSrc(kind: FigurineKind | `rietberg-${string}`, height: 160 | 480) {
  return `${BASE}assets/figurillas/${kind}-${height}.webp`;
}

export interface FigurineProps {
  kind: FigurineKind;
  /** Alto de una figura adulta en px; cada pieza sale a su escala de composición. */
  adultHeight: number;
  cycleS: number;
  /** Desfase del balanceo (s), para que las figuras no vayan al unísono. */
  phaseS?: number;
  /** Velocidad a la que la lleva su carril (px/s): con ella avanza a golpes y el apoyo no patina. */
  travelPxS?: number;
  facing?: 'right' | 'left';
  /** La portada pide sus figuras de inmediato; el resto del sitio las carga al acercarse. */
  loading?: 'eager' | 'lazy';
  /** Segundo carril, más lejos (T-072): menos contraste. */
  far?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function Figurine({
  kind,
  adultHeight,
  cycleS,
  phaseS = 0,
  travelPxS = 0,
  facing = 'right',
  loading = 'lazy',
  far = false,
  className = '',
  style,
}: FigurineProps) {
  const box = figurineBox(kind, adultHeight);
  const { ratio } = FIGURINE_SOURCES[kind];
  const vars = {
    width: `${box.width}px`,
    height: `${box.height}px`,
    '--cyc': `${cycleS.toFixed(3)}s`,
    '--d0': `${(-phaseS).toFixed(2)}s`,
    '--st': `${((travelPxS * cycleS) / 2).toFixed(1)}px`,
    ...style,
  } as CSSProperties;
  const img = (cls?: string) => (
    <img
      className={cls}
      src={figurineSrc(kind, 160)}
      srcSet={`${figurineSrc(kind, 160)} ${Math.round(160 * ratio)}w, ${figurineSrc(kind, 480)} ${Math.round(480 * ratio)}w`}
      sizes={`${Math.ceil(box.width)}px`}
      width={Math.round(box.width)}
      height={Math.round(box.height)}
      alt=""
      loading={loading}
      decoding="async"
      draggable={false}
    />
  );
  // T-072: la misma foto en dos capas (baja y alta) para que la parte alta llegue un instante tarde.
  return (
    <span className={`pz-fig${facing === 'left' ? ' is-left' : ''}${far ? ' is-far' : ''} ${className}`} style={vars} data-figurine={kind}>
      <span className="j pz-surge">
        <span className="j pz-shadow" />
        <span className="j pz-rock">
          <span className="j pz-rock2">
            <span className="j pz-squash">
              {img('pz-lo')}
              <span className="j pz-hi">{img()}</span>
            </span>
          </span>
        </span>
      </span>
    </span>
  );
}
