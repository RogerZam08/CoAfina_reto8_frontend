import { motion, useReducedMotion } from 'motion/react';
import { useLanguage } from '../context/LanguageContext';
import { translateCity } from '../../lib/i18n-data';
import { atlasCopy, fmt } from '../../lib/copy-atlas';
import { ATLAS_REGIONS, ATLAS_VIEWBOX, ATLAS_VIEWBOX_COMPACT, atlasArc, projectLatLon, regionTotal, type AtlasCounts, type AtlasMuseum, type AtlasRegionId, type ReferencePoints } from '../../lib/atlas';
import { AMERICAS_LAND_PATHS } from '../routes/map-data';
import '../routes/atlas.css';

const EASE_OSMO = [0.625, 0.05, 0, 1] as const;
/** Rótulos de las regiones en la carta: [dx, dy, anclaje]. */
const LABEL_OFFSET: Record<AtlasRegionId, [number, number, 'start' | 'end' | 'middle']> = {
  mesoamerica: [-16, -14, 'end'],
  caribe: [14, -12, 'start'],
  andes: [-16, 6, 'end'],
  amazonia: [16, 6, 'start'],
  'sin-registro': [0, 38, 'middle'],
};

const GRATICULE_LON = [-110, -100, -90, -80, -70, -60, -50, -40];
const GRATICULE_LAT = [20, 10, 0, -10, -20, -30, -40, -50];
const TROPICS: [number, string][] = [
  [23.44, 'Trópico de Cáncer'],
  [0, 'Ecuador'],
  [-23.44, 'Trópico de Capricornio'],
];

const TROPIC_EN: Record<string, string> = {
  'Trópico de Cáncer': 'Tropic of Cancer',
  Ecuador: 'Equator',
  'Trópico de Capricornio': 'Tropic of Capricorn',
};

interface AtlasDrawingProps {
  region: AtlasRegionId;
  museum?: string | null;
  counts: AtlasCounts;
  refs: ReferencePoints;
  museums: AtlasMuseum[];
  compact: boolean;
  initialLoad: boolean;
  chooseRegion?: (region: AtlasRegionId) => void;
}

export function AtlasDrawing({ region, museum, counts, refs, museums, compact, initialLoad, chooseRegion }: AtlasDrawingProps) {
  const { lang } = useLanguage();
  const t = atlasCopy[lang];
  const reduce = useReducedMotion();
  const regionName = t.regions[region];
  const total = regionTotal(counts, region, museum);
  const regionConf = ATLAS_REGIONS.find((r) => r.id === region)!;
  const receiving = museums.filter((m) => (counts[region][m.id] ?? 0) > 0 && (!museum || museum === m.id));
  const seatsText = receiving.map((m) => translateCity(m.city, lang)).join(', ');
  const vb = compact ? ATLAS_VIEWBOX_COMPACT : ATLAS_VIEWBOX;
  const offSeats = museums.filter((m) => m.offScale);
  const boxBottom = (offSeats.at(-1)?.seat[1] ?? 112) + 22;

  return (
    <figure className="atlas-drawing">
      <figcaption className="atlas-caption">
        <span>{t.fig}</span>
        <span className="atlas-legend" aria-hidden="true">
          <span className="atlas-legend-dot" /> {t.legendPoint}
          <span className="atlas-legend-seat" /> {t.legendSeat}
        </span>
      </figcaption>
      <svg
        className="atlas-svg"
        viewBox={`${vb.x} ${vb.y} ${vb.width} ${vb.height}`}
        role="img"
        aria-label={t.chartLabel(regionName, total, seatsText)}
        data-region={region}
      >
        <defs>
          <pattern id="atlas-hatch" width="5" height="5" patternUnits="userSpaceOnUse">
            <rect width="5" height="5" className="atlas-land-fill" />
            <path d="m0 5 5-5" className="atlas-land-hatch" />
          </pattern>
          <clipPath id="atlas-frame">
            <rect x={vb.x} y={vb.y} width={640} height={vb.height} />
          </clipPath>
        </defs>

        <g className="atlas-graticule" clipPath="url(#atlas-frame)">
          {GRATICULE_LON.map((lon) => {
            const [x] = projectLatLon(0, lon);
            return <line key={lon} x1={x} x2={x} y1={vb.y} y2={vb.y + vb.height} />;
          })}
          {GRATICULE_LAT.map((lat) => {
            const [, y] = projectLatLon(lat, 0);
            return <line key={lat} x1={vb.x} x2={700} y1={y} y2={y} />;
          })}
          {TROPICS.map(([lat]) => {
            const [, y] = projectLatLon(lat, 0);
            return <line key={lat} className="atlas-tropic-line" x1={vb.x} x2={680} y1={y} y2={y} />;
          })}
        </g>

        <g className="atlas-land" fill="url(#atlas-hatch)">
          {AMERICAS_LAND_PATHS.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>

        <g className="atlas-tropic">
          {TROPICS.filter(([lat]) => !compact || lat === 0).map(([lat, label]) => {
            const [, y] = projectLatLon(lat, 0);
            return (
              <text key={label} x={688} y={y - 6} textAnchor="end">
                {lang === 'en' ? TROPIC_EN[label] : label}
              </text>
            );
          })}
        </g>

        {compact ? (
          <g className="atlas-divider">
            <rect x={478} y={66} width={272} height={boxBottom - 66} className="atlas-box" />
            <text x={494} y={90}>
              {t.offScale.toUpperCase()}
            </text>
          </g>
        ) : (
          <g className="atlas-divider">
            <line x1={700} x2={700} y1={vb.y + 16} y2={vb.y + vb.height - 16} />
            <text x={716} y={vb.y + 30}>
              {t.offScale.toUpperCase()}
            </text>
          </g>
        )}

        {!initialLoad && (
          <g className="atlas-arcs" key={`${region}-${museum ?? 'all'}`}>
            {receiving.map((m, i) => {
              const n = counts[region][m.id] ?? 0;
              const to: [number, number] = m.offScale ? [m.seat[0] - 10, m.seat[1]] : m.seat;
              return (
                <motion.path
                  key={m.id}
                  d={atlasArc(regionConf.anchor, to)}
                  className={region === 'sin-registro' ? 'atlas-arc is-uncertain' : 'atlas-arc'}
                  strokeWidth={1 + Math.min(2.4, Math.sqrt(n) * 0.13)}
                  // pathLength usa stroke-dasharray: el arco incierto (punteado) entra por opacidad.
                  initial={reduce ? false : region === 'sin-registro' ? { opacity: 0 } : { pathLength: 0 }}
                  animate={region === 'sin-registro' ? { opacity: 1 } : { pathLength: 1 }}
                  transition={{ duration: 0.9, ease: EASE_OSMO, delay: 0.08 * i }}
                />
              );
            })}
          </g>
        )}

        <g className="atlas-points" key={`p-${region}-${museum ?? 'all'}`}>
          {refs.points.map(([x, y], i) => (
            <circle
              key={`${x},${y}`}
              cx={x}
              cy={y}
              r={2.6}
              style={{ animationDelay: reduce ? undefined : `${Math.min(i, 30) * 14}ms` }}
            />
          ))}
        </g>

        {ATLAS_REGIONS.map((r) => {
          const active = r.id === region;
          const [x, y] = r.anchor;
          const [dx, dy, anchor] = LABEL_OFFSET[r.id];
          const n = regionTotal(counts, r.id);
          const label = t.regions[r.id];
          return (
            <g
              key={r.id}
              className={`atlas-region${active ? ' is-active' : ''}${r.id === 'sin-registro' ? ' is-unrecorded' : ''}`}
              onClick={chooseRegion && (() => chooseRegion(r.id))}
            >
              <circle cx={x} cy={y} r={22} className="atlas-hit" />
              {active && <circle cx={x} cy={y} r={14} className="atlas-ring" />}
              <circle cx={x} cy={y} r={active ? 7 : 4.5} className="atlas-anchor" />
              {r.id === 'sin-registro' ? (
                <text x={x + dx} y={y + dy} textAnchor={anchor} className="atlas-label">
                  {label.split(' ').slice(0, 1).join(' ')}
                  <tspan x={x + dx} dy="1.1em">
                    {label.split(' ').slice(1).join(' ')}
                  </tspan>
                </text>
              ) : (
                <text x={x + dx} y={y + dy} textAnchor={anchor} className="atlas-label">
                  {label}
                </text>
              )}
              {!initialLoad && (
                <text
                  x={x + dx}
                  y={y + dy + (r.id === 'sin-registro' ? (compact ? 62 : 38) : compact ? 26 : 18)}
                  textAnchor={anchor}
                  className="atlas-num"
                >
                  {fmt(n, lang)}
                </text>
              )}
            </g>
          );
        })}

        {museums.map((m) => {
          const n = counts[region][m.id] ?? 0;
          const on = receiving.includes(m);
          const [x, y] = m.seat;
          const textX = m.offScale ? x + 16 : x - 14;
          const anchor = m.offScale ? 'start' : 'end';
          return (
            <g key={m.id} className={`atlas-seat${on ? ' is-on' : ''}`}>
              <rect x={x - (compact ? 8 : 5.5)} y={y - (compact ? 8 : 5.5)} width={compact ? 16 : 11} height={compact ? 16 : 11} />
              {compact ? (
                <text x={textX} y={y + 8} textAnchor={anchor} className="atlas-label">
                  {translateCity(m.city.split(',')[0], lang)}
                  {!initialLoad && (
                    <tspan className="atlas-num" dx="10">
                      {fmt(n, lang)}
                    </tspan>
                  )}
                </text>
              ) : (
                <>
                  <text x={textX} y={y + 5} textAnchor={anchor} className="atlas-label">
                    {translateCity(m.city, lang)}
                  </text>
                  <text x={textX} y={y + 23} textAnchor={anchor} className="atlas-num">
                    {initialLoad ? '' : t.ofTotal(n, m.total).toUpperCase()}
                  </text>
                </>
              )}
            </g>
          );
        })}
      </svg>
      <p className="atlas-caption atlas-foot">{t.chartFoot}</p>
    </figure>
  );
}
