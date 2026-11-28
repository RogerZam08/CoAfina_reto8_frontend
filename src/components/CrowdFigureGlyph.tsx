import type { CrowdFigureState, CrowdMotif } from '../../lib/guardian-game';

const STATE_PALETTE: Record<
  CrowdFigureState,
  { fill: string; stroke: string; detail: string; badge: string; labelEs: string }
> = {
  yellow: {
    fill: '#eab308',
    stroke: '#141413',
    detail: '#713f12',
    badge: '#854d0e',
    labelEs: 'Dato incompleto',
  },
  blue: {
    fill: '#2563eb',
    stroke: '#f7f6f2',
    detail: '#dbeafe',
    badge: '#1d4ed8',
    labelEs: 'Sellada',
  },
  red: {
    fill: '#b52f21',
    stroke: '#f7f6f2',
    detail: '#fde8e4',
    badge: '#991b1b',
    labelEs: 'En duda',
  },
};

export function getCrowdStateLabel(state: CrowdFigureState): string {
  return STATE_PALETTE[state].labelEs;
}

/**
 * Pure-SVG pre-Columbian figure silhouettes (v6 — 1.6x larger default, 3 unmistakable motifs):
 *  - `valdivia`: stepped coiffure + rounded ceramic figurine + carved eyes + incised waist
 *  - `maya`: tall scribe + arched plumed headdress + glyph staff in hand
 *  - `chancay`: geometric woven textile figure with outstretched stepped arms & diamond torso motif
 * Zero WebGL / Three.js / Lottie.
 */
export function CrowdFigureGlyph({
  motif,
  state,
  size = 38,
  className = '',
}: {
  motif: CrowdMotif;
  state: CrowdFigureState;
  size?: number;
  className?: string;
}) {
  const colors = STATE_PALETTE[state];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      aria-hidden="true"
      className={className}
    >
      {/* Ground anchor shadow */}
      <ellipse cx="18" cy="33" rx="9.5" ry="2.4" fill="#141413" opacity="0.26" />

      {motif === 'valdivia' && (
        <g>
          {/* Valdivia ceramic figurine: stepped iconic bob coiffure + curved shoulders + tapered legs */}
          <path
            d="M11 9.5 C11 4.2, 25 4.2, 25 9.5 L25.6 14.5 L22.2 15.6 L24 24.5 L20.5 31.2 L18 27.6 L15.5 31.2 L12 24.5 L13.8 15.6 L10.4 14.5 Z"
            fill={colors.fill}
            stroke={colors.stroke}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          {/* Carved eyes & hair groove */}
          <path
            d="M13.5 7.4 Q18 5.6 22.5 7.4"
            fill="none"
            stroke={colors.detail}
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <circle cx="15.7" cy="10.8" r="1.1" fill={colors.stroke} />
          <circle cx="20.3" cy="10.8" r="1.1" fill={colors.stroke} />
          {/* Incised waist band */}
          <line
            x1="13.8"
            y1="20.5"
            x2="22.2"
            y2="20.5"
            stroke={colors.detail}
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </g>
      )}

      {motif === 'maya' && (
        <g>
          {/* Maya scribe: arched plumed headdress + profile tunic + glyph staff */}
          <path
            d="M10.5 10.5 Q18 2.2 25.5 10.5 L22.4 13.5 L24 22.5 L21.2 24 L22 31.2 L18.6 31.2 L18 25.5 L17.4 31.2 L14 31.2 L14.8 24 L12 22.5 L13.6 13.5 Z"
            fill={colors.fill}
            stroke={colors.stroke}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          {/* Plumed crown bar */}
          <line
            x1="13.2"
            y1="9.8"
            x2="22.8"
            y2="9.8"
            stroke={colors.detail}
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <circle cx="18" cy="7.1" r="1.15" fill={colors.detail} />
          {/* Scribe glyph staff held on right */}
          <line
            x1="28.2"
            y1="10.5"
            x2="28.2"
            y2="30.5"
            stroke={colors.stroke}
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          <rect
            x="25.8"
            y="8.2"
            width="4.8"
            height="4.8"
            rx="1"
            fill={colors.fill}
            stroke={colors.stroke}
            strokeWidth="1.4"
          />
        </g>
      )}

      {motif === 'chancay' && (
        <g>
          {/* Chancay woven textile figure: stepped headdress, wide geometric arms & diamond weave */}
          <path
            d="M13 5 H23 V10.8 H29.5 V16 H23.2 V25 H25 V31.2 H19.5 V26.8 H16.5 V31.2 H11 V25 H12.8 V16 H6.5 V10.8 H13 Z"
            fill={colors.fill}
            stroke={colors.stroke}
            strokeWidth="1.9"
            strokeLinejoin="miter"
          />
          {/* Woven central diamond motif */}
          <polygon
            points="18,14 21.5,18.2 18,22.4 14.5,18.2"
            fill="none"
            stroke={colors.detail}
            strokeWidth="1.4"
          />
          <circle cx="16" cy="8.2" r="0.95" fill={colors.stroke} />
          <circle cx="20" cy="8.2" r="0.95" fill={colors.stroke} />
        </g>
      )}
    </svg>
  );
}
