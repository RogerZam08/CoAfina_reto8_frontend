import type { CSSProperties, ReactNode } from 'react';

/**
 * Figurillas del desfile (T-035 → T-042). Cada una parte de un tipo real de figurilla
 * latinoamericana, sin plumas ni tocados de guerra:
 * - valdivia: Valdivia, Ecuador (rietberg-2025-614 / 616), melena incisa y ojos de ranura.
 * - olmeca: «cara de niño» olmeca (tipo; sin pieza en el catálogo).
 * - chupicuaro: Chupícuaro, Guanajuato (rietberg-2025-497), turbante, orejera, pintura roja.
 * - maya: mujer noble del panel cleveland-1962-32 con la vasija trípode rietberg-2025-458.
 * - chancay: cuchimilco Chancay (tipo), brazos en alto.
 * - perro: perro de Colima (tipo).
 *
 * El trazo de grosor variable se dibuja con geometría, no con filtros SVG: los miembros son
 * cápsulas que se afinan hacia la punta con el relleno desplazado dentro del contorno, y cada
 * forma rellena lleva debajo una copia en obsidiana corrida 0,7 u, así el borde engorda abajo
 * a la derecha como una línea de pincel.
 */
export type FigurineKind = 'valdivia' | 'olmeca' | 'chupicuaro' | 'maya' | 'chancay' | 'perro';

export const FIGURINE_KINDS: readonly FigurineKind[] = ['valdivia', 'olmeca', 'chupicuaro', 'perro', 'maya', 'chancay'];

export const FIGURINE_LABELS: Record<FigurineKind, string> = {
  valdivia: 'valdivia',
  olmeca: 'olmeca',
  chupicuaro: 'chupícuaro',
  maya: 'maya',
  chancay: 'chancay',
  perro: 'perro de Colima',
};

/** Ciclo de una figura adulta (s), centro del rango medido 0,96–1,59 s (T-035). */
export const ADULT_CYCLE_S = 1.25;
/** Avance del pie por ciclo en unidades del viewBox humano (84×96): v = 60 u / ciclo. */
export const HUMAN_STRIDE_U = 60;
const DOG_STRIDE_U = 2 * 11.8 * Math.sin(Math.PI / 6) * 2;

type Side = 'near' | 'far';
type Kind = 'ink' | 'line' | 'line-v' | 'solid' | 'paper' | 'inc';
type Shape = readonly [Kind, string];

const circle = (cx: number, cy: number, r: number) =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

function Shapes({ shapes }: { shapes: readonly Shape[] }) {
  return (
    <>
      {shapes.map(([kind, d], i) =>
        kind === 'ink' ? (
          <g key={i}>
            <path className="pz-shade" d={d} />
            <path className="pz-ink" d={d} />
          </g>
        ) : (
          <path key={i} className={`pz-${kind}`} d={d} />
        )
      )}
    </>
  );
}

/** Cápsula afinada: r0 arriba (articulación), r1 abajo; el relleno va corrido para que el contorno no tenga grosor fijo. */
function capsule(len: number, r0: number, r1: number, bow = 0.6) {
  return `M${-r0} 0Q${-r0 - bow} ${len / 2} ${-r1} ${len}A${r1} ${r1} 0 0 0 ${r1} ${len}Q${r0 + bow * 0.4} ${len / 2} ${r0} 0A${r0} ${r0} 0 0 0 ${-r0} 0Z`;
}

function Seg({ len, r0, r1, side }: { len: number; r0: number; r1: number; side: Side }) {
  return (
    <>
      <path className="pz-limb-o" d={capsule(len, r0, r1)} />
      <path className={`pz-limb-i ${side}`} d={capsule(len - 0.6, r0 - 1.55, r1 - 1.35, 0.3)} transform="translate(-0.45 0.2)" />
    </>
  );
}

const FOOT = 'M-3.6 3.1H8.4Q8.6-.6 4-1.6L-1.6-1.6Q-3.8-.8-3.6 3.1Z';

function Leg({ side }: { side: Side }) {
  return (
    <g transform="translate(40 59)">
      <g className={`j th ${side}`}>
        <Seg len={15} r0={5.6} r1={4.5} side={side} />
        <g transform="translate(0 15)">
          <g className={`j kn ${side}`}>
            <Seg len={15} r0={4.5} r1={3.6} side={side} />
            <g transform="translate(0 15)">
              <g className={`j an ${side}`}>
                <path className="pz-shade" d={FOOT} />
                <path className={side === 'far' ? 'pz-ink far' : 'pz-ink'} d={FOOT} />
              </g>
            </g>
          </g>
        </g>
      </g>
    </g>
  );
}

function Hand({ side, y }: { side: Side; y: number }) {
  return <path className={side === 'far' ? 'pz-ink far' : 'pz-ink'} d={circle(0, y, 2.4)} />;
}

function Arm({ side, sx = 43, sy = 38 }: { side: Side; sx?: number; sy?: number }) {
  return (
    <g transform={`translate(${sx} ${sy})`}>
      <g className={`j sh ${side}`}>
        <Seg len={11} r0={4} r1={3.3} side={side} />
        <g transform="translate(0 11)">
          <g className={`j el ${side}`}>
            <Seg len={9.5} r0={3.3} r1={2.8} side={side} />
            <Hand side={side} y={11} />
          </g>
        </g>
      </g>
    </g>
  );
}

function HeldArm({ side, a, b, sx = 43, sy = 38, len1 = 11, len2 = 10 }: {
  side: Side; a: number; b: number; sx?: number; sy?: number; len1?: number; len2?: number;
}) {
  return (
    <g transform={`translate(${sx} ${sy}) rotate(${a})`}>
      <g className={`j hold ${side}`}>
        <Seg len={len1} r0={4} r1={3.3} side={side} />
        <g transform={`translate(0 ${len1}) rotate(${b})`}>
          <Seg len={len2} r0={3.3} r1={2.8} side={side} />
          <Hand side={side} y={len2 + 1.2} />
        </g>
      </g>
    </g>
  );
}

interface HumanSpec {
  clay: string;
  far: string;
  scale?: number;
  /** La falda larga tapa los muslos: las dos piernas van detrás del torso. */
  legsBehind?: boolean;
  torso: readonly Shape[];
  head: readonly Shape[];
  armNear: ReactNode;
  armFar: ReactNode;
  front?: ReactNode;
}

const CAST: Record<Exclude<FigurineKind, 'perro'>, HumanSpec> = {
  valdivia: {
    clay: '#EDE7DA', far: '#D2CBBC',
    torso: [
      ['ink', 'M35 38Q31 48 31 56Q30 62 34 63Q41 66 47 62Q51 59 50 52Q49.5 44 48 38Q42 34.5 35 38Z'],
      ['line', 'M47.5 44Q51 46 48.5 49'],
      ['line', 'M33 57Q40 60 49 57'],
    ],
    head: [
      ['solid', 'M29 13Q30 4.5 41 4Q52 3.5 54.5 10L55 34Q55 44.5 50.5 45.5L45.5 45.5L45 37L37 39Q30 40 29 33Z'],
      ['ink', 'M44.5 13Q50 11 54.6 12.6L55 31.5Q50.5 34.2 45 31.5Z'],
      ['line', 'M47 19.5H53M47 22.5H53M48 27H53.4'],
      ['inc', 'M32.5 10V35M35.5 8.4V37.2M38.5 7.4V38M41.5 7V36M44.5 7.2V10.5M47.5 6.8V10M50.5 7.2V10.2'],
    ],
    armNear: <HeldArm side="near" a={-35} b={-95} />,
    armFar: <HeldArm side="far" a={-25} b={-100} />,
  },
  chupicuaro: {
    clay: '#F07465', far: '#D35A4C',
    torso: [
      ['ink', 'M34 37Q32 50 32.5 61Q40 66.5 48.5 61Q50.5 49 49.5 37Q42 33 34 37Z'],
      ['line-v', 'M35 44L39 48L43 44L47 48M35 52L39 56L43 52L47 56'],
    ],
    head: [
      ['ink', 'M33 14Q33 8 43 8Q53 8 54 14L55.5 26Q55 33 49 34.5L39 35Q33 34 33 27Z'],
      ['ink', 'M32 15Q43 9 55 14L55 18Q43 14 32.5 19.5Z'],
      ['line', 'M37 14V18M41 12.6V16.6M45 12.3V16M49 12.8V16.2'],
      ['ink', 'M47 21.5Q50.5 19.6 53.5 21.5Q50.5 24 47 21.5Z'],
      ['line', 'M47.6 21.6H53'],
      ['ink', circle(40, 25.5, 3.6)],
      ['solid', circle(40, 25.5, 1.1)],
      ['line', 'M55.5 24Q57.6 26.5 55.3 28M50 30.5Q52 31 54 30.2'],
    ],
    armNear: <Arm side="near" />,
    armFar: <Arm side="far" />,
  },
  olmeca: {
    clay: '#FBFAF6', far: '#DCD8CD', scale: 0.84,
    torso: [
      ['ink', 'M33 38Q29 50 31 60Q40 68 50 61Q54 50 50 38Q42 33.5 33 38Z'],
      ['line', 'M45 52Q48 55 45.5 58'],
    ],
    head: [
      ['ink', 'M29 22Q29 7 42 6L44 9L46 6Q57 7 57 21Q57 33 49 36Q41 38 34 35Q29 31 29 22Z'],
      ['line', 'M47.5 19Q51 17.4 54.5 19.2Q51 21.6 47.5 19'],
      ['line', 'M47 16.6Q51 15 55 16.8'],
      ['ink', 'M50 28.6Q53.5 26.6 56.4 28.8Q55 31.6 52 31.6Q50.5 30.8 50 28.6Z'],
      ['line', 'M50.4 29.2Q53.4 28.6 56 29.4'],
      ['line', 'M56.6 22.5Q58.6 24.6 56.4 26.3'],
    ],
    armNear: <Arm side="near" />,
    armFar: <Arm side="far" />,
  },
  maya: {
    clay: '#F7F6F2', far: '#DCD8CD', legsBehind: true,
    torso: [
      ['ink', 'M34 37Q31 52 29 72L52 72Q50 52 50 37Q42 33 34 37Z'],
      ['line-v', 'M29.6 68.5H51.6'],
      ['line', 'M32 64L35 61L38 64L41 61L44 64L47 61L50 64'],
    ],
    head: [
      ['ink', 'M33 25Q31 12 38 7Q44 5 50 10L55 17Q57 19 55.6 21L57.4 24L55.4 25Q56 29 53 30L52 33.5L39 35Q34 32 33 25Z'],
      ['ink', 'M33 13Q29 13 28.5 18Q28.6 23 33.5 22.5Z'],
      ['line-v', 'M32 11.5Q38 9 43 8'],
      ['line', 'M48.5 18Q51 16.8 53 18.2'],
      ['line', 'M51.5 27.2Q53.4 27.8 55 27'],
    ],
    armNear: <HeldArm side="near" a={-62} b={-40} />,
    armFar: <HeldArm side="far" a={-70} b={-35} />,
    front: (
      <g transform="translate(55 42)">
        <Shapes shapes={[
          ['ink', 'M0 0H12L11 9Q6 11 1 9Z'],
          ['line-v', 'M.6 3.4H11.4'],
          ['ink', 'M1.8 9.4L1.2 12.4H3.4L3.6 10M5 10.4L5 13H7L7 10.4M8.6 10L8.8 12.4H11L10.4 9.4'],
        ]} />
      </g>
    ),
  },
  chancay: {
    clay: '#F3EBDD', far: '#D8CDBA',
    torso: [
      ['ink', 'M34 36L33 61Q41 65 49 61L49 36Z'],
      ['line', 'M36 46H46M36 50H46'],
    ],
    head: [
      ['ink', 'M34 6H53L54 32Q48 35.5 41 35L35 33Z'],
      ['solid', 'M34.5 15H53.4L53.6 21H34.8Z'],
      ['paper', 'M44.5 16.8H48.5V19H44.5ZM49.6 16.8H52.6V19H49.6Z'],
      ['line-v', 'M46 23V30M50 23V30'],
      ['line', 'M53.8 24L56 26L54 27.4'],
    ],
    armNear: <HeldArm side="near" a={-150} b={-18} />,
    armFar: <HeldArm side="far" a={-160} b={-14} />,
  },
};

function HumanSvg({ spec }: { spec: HumanSpec }) {
  return (
    <svg viewBox="0 0 84 96" aria-hidden="true" focusable="false">
      <g className="j hipg">
        {spec.armFar}
        <Leg side="far" />
        {spec.legsBehind && <Leg side="near" />}
        <g className="j lean">
          <Shapes shapes={spec.torso} />
          <g className="j hd"><Shapes shapes={spec.head} /></g>
        </g>
        {!spec.legsBehind && <Leg side="near" />}
        <g className="j lean">
          {spec.armNear}
          {spec.front}
        </g>
      </g>
    </svg>
  );
}

function DogLeg({ x, side, phase }: { x: number; side: Side; phase: Side }) {
  const paw = 'M-2.6 12.6Q-2.6 9.6.6 9.6Q4 9.6 4.2 12.6Z';
  return (
    <g transform={`translate(${x} 25)`}>
      <g className={`j dl ${phase}`}>
        <Seg len={11} r0={3.4} r1={2.6} side={side} />
        <path className="pz-shade" d={paw} />
        <path className={side === 'far' ? 'pz-ink far' : 'pz-ink'} d={paw} />
      </g>
    </g>
  );
}

const DOG_BODY = 'M14 22Q14 11 30 10.5Q45 10 50 16Q53 22 49 27.5Q40 32 26 31Q14 30 14 22Z';
const DOG_HEAD = 'M45 14Q46 6 52 6Q57 6 59.5 10.5L62 12Q62.5 14.5 59.5 15Q55 18.5 50 18Z';
const DOG_EAR = 'M50 7.2L49.4.8L54.6 5.6Z';

function DogSvg() {
  return (
    <svg viewBox="0 0 64 40" aria-hidden="true" focusable="false">
      <g className="j db">
        <DogLeg x={20} side="far" phase="far" />
        <DogLeg x={45} side="far" phase="near" />
        <g className="j dt">
          <path className="pz-tail-o" d="M15 17Q8 13 10 5" />
          <path className="pz-tail-i" d="M15 17Q8 13 10 5" />
        </g>
        <path className="pz-shade" d={DOG_BODY} />
        <path className="pz-dog" d={DOG_BODY} />
        <path className="pz-dog-sheen" d="M22 14.5Q32 12 42 14" />
        <path className="pz-shade" d={DOG_HEAD} />
        <path className="pz-dog" d={DOG_HEAD} />
        <path className="pz-dog" d={DOG_EAR} />
        <path className="pz-solid" d={circle(55.2, 9.6, 0.9)} />
        <DogLeg x={24} side="near" phase="near" />
        <DogLeg x={42} side="near" phase="far" />
      </g>
    </svg>
  );
}

/** Proporciones de cada figurilla respecto al alto de una figura adulta. */
export function figurineBox(kind: FigurineKind, adultHeight: number) {
  if (kind === 'perro') {
    const h = adultHeight * 0.46;
    return { width: (h * 64) / 40, height: h, unit: h / 40, sink: (1.4 / 40) * h };
  }
  const h = adultHeight * (CAST[kind].scale ?? 1);
  return { width: (h * 84) / 96, height: h, unit: h / 96, sink: (4 / 96) * h };
}

/** Ciclo (s) para que el pie de apoyo no patine a la velocidad v (px/s). */
export function figurineCycleS(kind: FigurineKind, adultHeight: number, speedPxS: number) {
  const { unit } = figurineBox(kind, adultHeight);
  return ((kind === 'perro' ? DOG_STRIDE_U : HUMAN_STRIDE_U) * unit) / speedPxS;
}

/** Velocidad del desfile (px/s) para una figura adulta de alto h que camina con ADULT_CYCLE_S. */
export function processionSpeed(adultHeight: number) {
  return (HUMAN_STRIDE_U * (adultHeight / 96)) / ADULT_CYCLE_S;
}

export interface FigurineProps {
  kind: FigurineKind;
  /** Alto de una figura adulta en px; el niño olmeca y el perro salen más bajos. */
  adultHeight: number;
  cycleS: number;
  /** Desfase del paso (s), para que las figuras no vayan al unísono. */
  phaseS?: number;
  facing?: 'right' | 'left';
  className?: string;
  style?: CSSProperties;
}

export function Figurine({ kind, adultHeight, cycleS, phaseS = 0, facing = 'right', className = '', style }: FigurineProps) {
  const box = figurineBox(kind, adultHeight);
  const spec = kind === 'perro' ? null : CAST[kind];
  const vars = {
    width: `${box.width}px`,
    height: `${box.height}px`,
    marginBottom: `${-box.sink}px`,
    '--sink': `${box.sink}px`,
    '--cyc': `${cycleS.toFixed(3)}s`,
    '--d0': `${(-phaseS).toFixed(2)}s`,
    ...(spec ? { '--clay': spec.clay, '--clay-far': spec.far } : null),
    ...style,
  } as CSSProperties;
  return (
    <span className={`pz-fig${facing === 'left' ? ' is-left' : ''} ${className}`} style={vars} data-figurine={kind}>
      {spec ? <HumanSvg spec={spec} /> : <DogSvg />}
    </span>
  );
}
