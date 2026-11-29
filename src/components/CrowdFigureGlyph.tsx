import type { CrowdFigureState, CrowdMotif } from '../../lib/guardian-game';
import type { AppLang } from '../../lib/i18n';
import { TIMELINE_COPY } from '../../lib/copy-timeline';
import {
  DEFAULT_CYCLE_MS,
  GROUND_Y,
  HIP_REST,
  REST_POSE,
  REST_POSE_FAR,
  SHIN_LEN,
  THIGH_LEN,
  WALK_VIEWBOX,
  type WalkPose,
} from '../../lib/walk-cycle';

export interface CrowdFigureGlyphProps {
  motif: CrowdMotif;
  state: CrowdFigureState;
  size?: number;
  className?: string;
}

const STATE_PALETTE: Record<
  CrowdFigureState,
  { fill: string; stroke: string; detail: string; accent: string }
> = {
  yellow: {
    fill: '#EAB308',
    stroke: '#141413',
    detail: '#141413',
    accent: '#FEF3C7',
  },
  blue: {
    fill: '#2563EB',
    stroke: '#F7F6F2',
    detail: '#F7F6F2',
    accent: '#93C5FD',
  },
  red: {
    fill: '#B52F21',
    stroke: '#F7F6F2',
    detail: '#F7F6F2',
    accent: '#FCA5A5',
  },
};

export function getCrowdStateLabel(state: CrowdFigureState, lang: AppLang = 'es'): string {
  return TIMELINE_COPY[lang].crowdState[state];
}

/* ============================================================================
   T-015: FIGURA ARTICULADA DE LA MULTITUD
   Un solo esqueleto (cadera → rodilla → tobillo, hombro → codo) para los tres trajes.
   Cada articulación es <g transform="translate(pivote)"> + <g class="cw-j-*"> que rota en su
   origen; las curvas salen de lib/walk-cycle.ts y viven en src/styles/crowd-walk.css.
   El estilo inline fija la pose de reposo: con `prefers-reduced-motion` no hay animación y
   la figura se queda de pie.
   ============================================================================ */

const INK = '#141413';
const PAPER = '#F7F6F2';
const FAR_LIMB = '#DCD3C3';
const CLAY = '#D9CBB6';
const VERMILION = '#B52F21';
const OCHRE = '#D9A441';
const HAIR = '#5B4636';

const LIMB_STROKE = 2.3;
const BODY_STROKE = 2.5;
const DETAIL_STROKE = 1.6;

const SHOULDER = { x: 2.5, y: -18 } as const;
const UPPER_ARM_LEN = 10;
const FOREARM_LEN = 9;
const NECK = { x: 4, y: -24 } as const;

type Motif = CrowdMotif;

function rot(deg: number): React.CSSProperties {
  return { transform: `rotate(${Math.round(deg * 100) / 100}deg)` };
}

function Capsule({ length, width, fill }: { length: number; width: number; fill: string }) {
  return (
    <rect
      x={-width / 2}
      y={-width / 2}
      width={width}
      height={length + width}
      rx={width / 2}
      fill={fill}
      stroke={INK}
      strokeWidth={LIMB_STROKE}
    />
  );
}

function Foot({ fill, strap }: { fill: string; strap?: string }) {
  return (
    <>
      <path
        d="M-2.4 -1.8 C-3.8 -0.8 -4.1 3 -2.4 3 L7.2 3 C8.7 3 8.9 1.3 7.7 0.5 C5.9 -0.7 3.6 -1.3 1.6 -2.2 Z"
        fill={fill}
        stroke={INK}
        strokeWidth={LIMB_STROKE}
        strokeLinejoin="round"
      />
      {strap ? <path d="M0.4 -1.4 L1.6 2.4" stroke={strap} strokeWidth={1.5} strokeLinecap="round" /> : null}
    </>
  );
}

function Leg({ far, limb, pose, strap }: { far: boolean; limb: string; pose: WalkPose; strap?: string }) {
  const side = far ? ' cw-far' : '';
  return (
    <g className={`cw-j-thigh${side}`} style={rot(pose.thigh)}>
      <g transform={`translate(0 ${THIGH_LEN})`}>
        <g className={`cw-j-knee${side}`} style={rot(pose.knee)}>
          <g transform={`translate(0 ${SHIN_LEN})`}>
            <g className={`cw-j-ankle${side}`} style={rot(pose.ankle)}>
              <Foot fill={limb} strap={strap} />
            </g>
          </g>
          <Capsule length={SHIN_LEN} width={5.4} fill={limb} />
        </g>
      </g>
      <Capsule length={THIGH_LEN} width={6.4} fill={limb} />
    </g>
  );
}

function Prop({ motif }: { motif: Motif }) {
  if (motif === 'maya') {
    // Códice plegado sujeto en la mano cercana.
    return (
      <g transform="rotate(-8)">
        <rect x={-1.5} y={-1} width={9} height={11} rx={1.2} fill="#EFECE3" stroke={INK} strokeWidth={1.8} />
        <path d="M1 2.6 H5.4" stroke={VERMILION} strokeWidth={1.4} strokeLinecap="round" />
        <path d="M1 5.4 H5.4" stroke={INK} strokeWidth={1.2} strokeLinecap="round" />
        <path d="M1 8 H3.8" stroke={OCHRE} strokeWidth={1.4} strokeLinecap="round" />
      </g>
    );
  }
  if (motif === 'chancay') {
    // Sonaja de oro martillado.
    return (
      <g>
        <path d="M0 0 L5.5 -6.5" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
        <circle cx={6.6} cy={-8} r={3.4} fill={OCHRE} stroke={INK} strokeWidth={1.8} />
      </g>
    );
  }
  return null;
}

function Arm({
  far,
  limb,
  pose,
  motif,
}: {
  far: boolean;
  limb: string;
  pose: WalkPose;
  motif: Motif;
}) {
  const side = far ? ' cw-far' : '';
  return (
    <g transform={`translate(${SHOULDER.x} ${SHOULDER.y})`}>
      <g className={`cw-j-shoulder${side}`} style={rot(pose.shoulder)}>
        <g transform={`translate(0 ${UPPER_ARM_LEN})`}>
          <g className={`cw-j-elbow${side}`} style={rot(pose.elbow)}>
            <Capsule length={FOREARM_LEN} width={4.4} fill={limb} />
            <g transform={`translate(0 ${FOREARM_LEN + 1})`}>
              {!far ? <Prop motif={motif} /> : null}
              <circle r={2.9} fill={limb} stroke={INK} strokeWidth={LIMB_STROKE} />
            </g>
          </g>
        </g>
        <Capsule length={UPPER_ARM_LEN} width={5} fill={limb} />
      </g>
    </g>
  );
}

function Torso({ motif, fill }: { motif: Motif; fill: string }) {
  if (motif === 'maya') {
    return (
      <g>
        <path
          d="M-7.8 -21 C-2 -23.6 5 -23.6 9 -21 L12.6 7.4 L-12.6 7.4 Z"
          fill={fill}
          stroke={INK}
          strokeWidth={BODY_STROKE}
          strokeLinejoin="round"
        />
        <path d="M-10.4 -6 L10.9 -6 L11.5 -1 L-11 -1 Z" fill={VERMILION} stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
        <rect x={3} y={-6.6} width={4.6} height={6.2} rx={0.8} fill={OCHRE} stroke={INK} strokeWidth={1.5} />
        <path d="M-11.4 4.6 H-7.4 V2.6 H-3 V4.6 H1.4 V2.6 H5.8 V4.6 H11.2" stroke={INK} strokeWidth={1.3} fill="none" />
      </g>
    );
  }
  if (motif === 'chancay') {
    return (
      <g>
        <path
          d="M-8.6 -21 C-2 -23.6 6 -23.6 10 -21 L13.2 7 L-13 7 Z"
          fill={fill}
          stroke={INK}
          strokeWidth={BODY_STROKE}
          strokeLinejoin="round"
        />
        <polygon points="1.6,-16 7.4,-8.6 1.6,-1.2 -4.2,-8.6" fill={VERMILION} stroke={INK} strokeWidth={1.7} strokeLinejoin="round" />
        <polygon points="1.6,-11.6 3.8,-8.6 1.6,-5.6 -0.6,-8.6" fill={OCHRE} stroke={INK} strokeWidth={1.2} />
        <path d="M-12.2 3.4 L12.6 3.4" stroke={INK} strokeWidth={1.2} strokeDasharray="2.2 1.6" />
      </g>
    );
  }
  return (
    <g>
      <path
        d="M-7.5 -21 C-2 -23.6 5 -23.6 9 -21 L12 4 C12.4 7 10.6 8.4 7.5 8.4 L-8.5 8.4 C-11.5 8.4 -12.6 7 -12.2 4 Z"
        fill={fill}
        stroke={INK}
        strokeWidth={BODY_STROKE}
        strokeLinejoin="round"
      />
      <path d="M-10.7 -4 L11 -4 L11.6 1 L-11.6 1 Z" fill={VERMILION} stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
      <path d="M-3.6 -21.6 Q2.6 -15 9.2 -20.4" stroke={INK} strokeWidth={1.3} fill="none" strokeLinecap="round" />
      <circle cx={3.4} cy={-16.4} r={2.6} fill={OCHRE} stroke={INK} strokeWidth={1.5} />
    </g>
  );
}

/** Cabeza de perfil mirando a la derecha; origen en el cuello (NECK). */
function Head({ motif, skin }: { motif: Motif; skin: string }) {
  if (motif === 'maya') {
    return (
      <g>
        <path
          d="M-1 -21.6 C-1.6 -31 -10.6 -35 -19 -30 C-20.6 -29 -19.8 -26.8 -18 -27.4 C-12.6 -29.2 -8 -26.6 -6.8 -21 Z"
          fill={VERMILION}
          stroke={INK}
          strokeWidth={BODY_STROKE}
          strokeLinejoin="round"
        />
        <path d="M-3.2 -24.4 C-5.6 -28.8 -10.6 -30.4 -15.6 -29" stroke={PAPER} strokeWidth={1.2} strokeLinecap="round" opacity={0.7} />
        <path
          d="M-1 -22.6 C-6 -23.4 -11.6 -19.8 -12 -13 C-12.2 -8 -9.6 -4 -5.6 -3 L-1.8 -5.6 Z"
          fill={HAIR}
          stroke={INK}
          strokeWidth={BODY_STROKE}
          strokeLinejoin="round"
        />
        <path
          d="M-1 -22.6 L8.2 -17.2 L11.8 -12.8 C12 -12 11.2 -11.4 9.8 -11.4 L9.8 -9.6 C10 -7.6 8.6 -5.6 6.4 -4.8 C3.4 -3.8 -0.4 -4 -2 -6 Z"
          fill={skin}
          stroke={INK}
          strokeWidth={BODY_STROKE}
          strokeLinejoin="round"
        />
        <path
          d="M-11.2 -17 C-7 -22.4 0 -23.4 5.6 -20.6 L4.6 -18.4 C-0.6 -20.6 -6 -19.8 -10.2 -14.6 Z"
          fill={OCHRE}
          stroke={INK}
          strokeWidth={1.8}
          strokeLinejoin="round"
        />
        <circle cx={-5} cy={-10.6} r={2.5} fill={OCHRE} stroke={INK} strokeWidth={1.5} />
        <path d="M4.2 -15.2 L7.8 -14.6" stroke={INK} strokeWidth={DETAIL_STROKE} strokeLinecap="round" />
        <circle cx={6.2} cy={-12.6} r={1.25} fill={INK} />
        <path d="M8.4 -7.8 L10 -8" stroke={INK} strokeWidth={1.4} strokeLinecap="round" />
      </g>
    );
  }
  if (motif === 'chancay') {
    return (
      <g>
        <path
          d="M-3 -22.4 C-8.6 -22.4 -11.4 -18.4 -11.4 -12.6 C-11.4 -7.6 -8.6 -4 -3 -4 Z"
          fill={HAIR}
          stroke={INK}
          strokeWidth={BODY_STROKE}
          strokeLinejoin="round"
        />
        <path
          d="M-3 -22.4 L8.8 -22.4 C10 -22.4 10.6 -21.6 10.6 -20.4 L10.6 -14.8 L12.4 -12.6 L10.6 -11.4 L10.6 -6.4 C10.6 -5 9.6 -4 8.2 -4 L-3 -4 Z"
          fill={skin}
          stroke={INK}
          strokeWidth={BODY_STROKE}
          strokeLinejoin="round"
        />
        <path
          d="M-13.4 -21.2 C-7 -30.4 7 -31.4 15 -24.8 L12 -22 C6 -26.4 -5 -26 -9.6 -19.6 Z"
          fill={OCHRE}
          stroke={INK}
          strokeWidth={1.9}
          strokeLinejoin="round"
        />
        <circle cx={1} cy={-26.4} r={2.1} fill={VERMILION} stroke={INK} strokeWidth={1.3} />
        <path d="M4.6 -16.8 L8.4 -17.4" stroke={INK} strokeWidth={DETAIL_STROKE} strokeLinecap="round" />
        <circle cx={6.6} cy={-15.2} r={1.2} fill={INK} />
        <path d="M3.8 -12.4 L9.4 -12.6" stroke={VERMILION} strokeWidth={1.5} strokeLinecap="round" />
        <path d="M8 -7.4 L10.2 -7.4" stroke={INK} strokeWidth={1.4} strokeLinecap="round" />
        <path d="M11 -10 q1.6 1 0 2.2" stroke={OCHRE} strokeWidth={1.4} strokeLinecap="round" fill="none" />
      </g>
    );
  }
  return (
    <g>
      <path
        d="M7 -23 C2 -29 -10 -29 -13.4 -21 C-15.4 -15 -15 -6 -13 0.4 C-10 1.4 -6 1 -4 -1 L-2 -12 Z"
        fill={CLAY}
        stroke={INK}
        strokeWidth={BODY_STROKE}
        strokeLinejoin="round"
      />
      <path d="M-11 -18 L-11.4 -3" stroke={INK} strokeWidth={1.1} strokeLinecap="round" opacity={0.5} />
      <path d="M-7.6 -21.6 L-8.4 -3.6" stroke={INK} strokeWidth={1.1} strokeLinecap="round" opacity={0.5} />
      <path
        d="M-2 -21 C2 -23 7 -22.6 8.6 -18.6 L9 -15.6 L11.2 -12.6 C11.4 -11.8 10.6 -11.2 9.2 -11 L9.4 -9.4 C9.6 -7.6 8.8 -5.4 6.6 -4.2 C3.6 -2.6 0 -2.6 -2 -4.5 Z"
        fill={skin}
        stroke={INK}
        strokeWidth={BODY_STROKE}
        strokeLinejoin="round"
      />
      <path
        d="M-3 -21.4 C1 -25.6 6 -25 8.8 -20.6 C5 -21.4 1 -21 -2.4 -18 Z"
        fill={CLAY}
        stroke={INK}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      <path d="M-10 -23.6 C-4 -27.6 3 -27 8 -22.4" stroke={VERMILION} strokeWidth={2.2} strokeLinecap="round" fill="none" />
      <path d="M3.6 -15.4 Q5.6 -16.6 7.4 -15.2" stroke={INK} strokeWidth={DETAIL_STROKE} strokeLinecap="round" fill="none" />
      <circle cx={5.6} cy={-14.6} r={1.2} fill={INK} />
      <path d="M7.4 -7.6 L9 -7.8" stroke={INK} strokeWidth={1.4} strokeLinecap="round" />
    </g>
  );
}

interface FigureBodyProps {
  motif: Motif;
  tunic: string;
  near: WalkPose;
  far: WalkPose;
  headTurnDeg?: number;
}

/** Cuerpo completo con la cadera en el origen. */
function FigureBody({ motif, tunic, near, far, headTurnDeg = 0 }: FigureBodyProps) {
  const strap = motif === 'maya' ? VERMILION : undefined;
  return (
    <g className="cw-j-bob" style={{ transform: `translateY(${near.hipDy}px)` }}>
      <g className="cw-j-lean" style={rot(near.lean)}>
        <Arm far limb={FAR_LIMB} pose={far} motif={motif} />
      </g>
      <Leg far limb={FAR_LIMB} pose={far} strap={strap} />
      <Leg far={false} limb={PAPER} pose={near} strap={strap} />
      <g className="cw-j-lean" style={rot(near.lean)}>
        <rect x={1.2} y={-29} width={5.6} height={9} rx={2.2} fill={PAPER} stroke={INK} strokeWidth={LIMB_STROKE} />
        <Torso motif={motif} fill={tunic} />
        <g transform={`translate(${NECK.x} ${NECK.y})`}>
          <g
            style={{
              transform: `rotate(${headTurnDeg}deg)`,
              transition: 'transform 220ms cubic-bezier(0.33, 0, 0, 1)',
            }}
          >
            <g className="cw-j-head" style={rot(near.head)}>
              <Head motif={motif} skin={PAPER} />
            </g>
          </g>
        </g>
        <Arm far={false} limb={PAPER} pose={near} motif={motif} />
      </g>
    </g>
  );
}

export interface WalkingGlyphProps {
  /** Ancho en px; el alto es 1,15 × ancho (viewBox 84×96). */
  size?: number;
  headTurnDeg?: number;
  facing?: 'right' | 'left';
  animateWalk?: boolean;
  /** Periodo del ciclo completo (dos pasos). Usa cycleMsForSpeed() si la figura se traslada. */
  cycleMs?: number;
  /** Desfase dentro del ciclo, en ms, para que figuras vecinas no pisen a la vez. */
  phaseDelayMs?: number;
  /** Color de la túnica. */
  bodyFill?: string;
  /** Sobre obsidiana: halo de papel para que el contorno de tinta se lea. */
  onDark?: boolean;
  className?: string;
}

function WalkingFigure({
  motif,
  glyph,
  size = 84,
  headTurnDeg = 0,
  facing = 'right',
  animateWalk = true,
  cycleMs = DEFAULT_CYCLE_MS,
  phaseDelayMs = 0,
  bodyFill = PAPER,
  onDark = false,
  className = '',
}: WalkingGlyphProps & { motif: Motif; glyph: string }) {
  const style = {
    '--cw-t': `${Math.round(cycleMs)}ms`,
    '--cw-d': `${-Math.round(phaseDelayMs)}ms`,
    transform: facing === 'left' ? 'scaleX(-1)' : undefined,
    filter: onDark ? 'drop-shadow(0 0 1.5px rgba(247,246,242,0.7))' : 'drop-shadow(0 1.5px 2px rgba(20,20,19,0.14))',
    overflow: 'visible',
  } as React.CSSProperties;
  return (
    <svg
      width={size}
      height={Math.round(size * 1.15)}
      viewBox={`0 0 ${WALK_VIEWBOX.width} ${WALK_VIEWBOX.height}`}
      fill="none"
      aria-hidden="true"
      data-glyph={glyph}
      data-cycle-ms={Math.round(cycleMs)}
      style={style}
      className={`cw-fig${animateWalk ? ' cw-walk' : ''} ${className}`}
    >
      <ellipse
        cx={HIP_REST.x + 1}
        cy={GROUND_Y + 0.6}
        rx={15}
        ry={2.4}
        fill={onDark ? 'rgba(247,246,242,0.16)' : 'rgba(20,20,19,0.12)'}
      />
      <g transform={`translate(${HIP_REST.x} ${HIP_REST.y})`}>
        <FigureBody motif={motif} tunic={bodyFill} near={REST_POSE} far={REST_POSE_FAR} headTurnDeg={headTurnDeg} />
      </g>
    </svg>
  );
}

/** Caminante con peinado de casco partido (cerámica Valdivia, costa de Ecuador). */
export function WalkingValdiviaGlyph(props: WalkingGlyphProps) {
  return <WalkingFigure {...props} motif="valdivia" glyph="valdivia-crafted" />;
}

/** Caminante escriba con penacho y códice (área maya). */
export function WalkingMayaScribeGlyph(props: WalkingGlyphProps) {
  return <WalkingFigure {...props} motif="maya" glyph="maya-scribe-crafted" />;
}

/** Caminante con diadema de oro y sonaja (Nasca / Chancay, Perú). */
export function WalkingGoldOrfebreGlyph(props: WalkingGlyphProps) {
  return <WalkingFigure {...props} motif="chancay" glyph="gold-orfebre-crafted" />;
}

/**
 * Pieza fija del mapa y del tablero: la misma figura de pie, con la túnica del color de estado.
 */
export function CrowdFigureGlyph({ motif, state, size = 44, className = '' }: CrowdFigureGlyphProps) {
  const palette = STATE_PALETTE[state];
  return (
    <svg
      width={size}
      height={size}
      viewBox="-6 2 92 92"
      fill="none"
      aria-hidden="true"
      data-glyph={`crowd-${motif}`}
      className={`cw-fig ${className}`}
    >
      <g transform={`translate(${HIP_REST.x} ${HIP_REST.y})`}>
        <FigureBody motif={motif} tunic={palette.fill} near={REST_POSE} far={REST_POSE_FAR} />
      </g>
    </svg>
  );
}

/**
 * Upgraded 64px Two26-inspired Era Chapter Drawings for /timeline (Fix 5).
 * Thick 2.6px strokes + filled paper/vermilion/ochre accents so each chapter icon reads as
 * a bold handcrafted illustration at 64px.
 */
export function EraLineGlyph({
  eraId,
  size = 64,
  className = '',
}: {
  eraId: string;
  size?: number;
  className?: string;
}) {
  const stroke = 'currentColor';
  switch (eraId) {
    case 'formativo-temprano':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
          <path
            d="M14 27 C14 11, 22 7, 32 7 C42 7, 50 11, 50 27 L50 34 L43 34 L43 19 C43 14, 21 14, 21 19 L21 34 L14 34 Z"
            fill="#D9CBB6"
            stroke={stroke}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <rect x="21" y="16" width="22" height="17" rx="5" fill="#F7F6F2" stroke={stroke} strokeWidth="2.6" />
          <line x1="25" y1="23" x2="29.5" y2="23" stroke="#141413" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="34.5" y1="23" x2="39" y2="23" stroke="#141413" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M29 28.5 Q32 30.5 35 28.5" stroke="#141413" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M21 34 L43 34 L46 56 L18 56 Z" fill="#F7F6F2" stroke={stroke} strokeWidth="2.6" strokeLinejoin="round" />
          <rect x="20" y="42" width="24" height="6" fill="#B52F21" stroke={stroke} strokeWidth="2.2" />
        </svg>
      );
    case 'preclasico-tardio':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
          <path
            d="M16 14 L48 14 L52 46 C52 52, 44 56, 32 56 C20 56, 12 52, 12 46 Z"
            fill="#F7F6F2"
            stroke={stroke}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path d="M20 26 L28 24 L25 32 Z" fill="#B52F21" stroke="#141413" strokeWidth="2" />
          <path d="M44 26 L36 24 L39 32 Z" fill="#B52F21" stroke="#141413" strokeWidth="2" />
          <rect x="23" y="38" width="18" height="8" rx="3" fill="#D9A441" stroke="#141413" strokeWidth="2.2" />
          <line x1="28" y1="38" x2="28" y2="46" stroke="#141413" strokeWidth="2" />
          <line x1="36" y1="38" x2="36" y2="46" stroke="#141413" strokeWidth="2" />
        </svg>
      );
    case 'intermedio-temprano':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
          <path
            d="M7 38 C13 18, 51 18, 57 38 L49 44 C43 30, 21 30, 15 44 Z"
            fill="#D9A441"
            stroke={stroke}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="24" r="6" fill="#B52F21" stroke={stroke} strokeWidth="2.4" />
          <circle cx="32" cy="24" r="2.2" fill="#F7F6F2" />
          <path d="M18 48 H46" stroke="#B52F21" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'clasico':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
          <rect x="9" y="9" width="46" height="46" rx="10" fill="#F7F6F2" stroke={stroke} strokeWidth="2.8" />
          <path
            d="M20 22 H44 V32 H30 V42 H44"
            stroke="#141413"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="23" cy="40" r="4.5" fill="#B52F21" stroke="#141413" strokeWidth="2" />
          <rect x="37" y="18" width="9" height="6" rx="1.5" fill="#D9A441" stroke="#141413" strokeWidth="1.8" />
        </svg>
      );
    case 'posclasico-tardio':
    case 'posclasico-horizonte':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
          <polygon points="32,7 57,32 32,57 7,32" fill="#F7F6F2" stroke={stroke} strokeWidth="2.8" strokeLinejoin="round" />
          <polygon points="32,17 47,32 32,47 17,32" fill="#B52F21" stroke="#141413" strokeWidth="2.4" strokeLinejoin="round" />
          <polygon points="32,25 39,32 32,39 25,32" fill="#D9A441" stroke="#141413" strokeWidth="2" />
        </svg>
      );
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
          <circle cx="32" cy="32" r="23" fill="#F7F6F2" stroke={stroke} strokeWidth="2.8" strokeDasharray="6 4" />
          <path
            d="M25 24 C25 19, 39 19, 39 25 C39 30, 32 31, 32 36"
            stroke="#141413"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <circle cx="32" cy="44.5" r="3" fill="#B52F21" />
        </svg>
      );
  }
}
