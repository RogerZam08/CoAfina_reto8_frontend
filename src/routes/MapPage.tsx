import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Link, useNavigationType, useSearchParams } from 'react-router';
import { motion, useReducedMotion } from 'motion/react';
import { useCollection } from '../context/CollectionContext';
import { useLanguage } from '../context/LanguageContext';
import { translateCity, translateEraSuffix } from '../../lib/i18n-data';
import { MUSEUMS, isMuseumId, museumPlaceLabel } from '../../lib/museums';
import { usePassport } from '../components/Passport';
import { AMERICAS_LAND_PATHS } from './map-data';
import {
  ATLAS_REGIONS,
  ATLAS_VIEWBOX,
  ATLAS_VIEWBOX_COMPACT,
  atlasArc,
  atlasCounts,
  atlasIndex,
  atlasMuseums,
  parseAtlasRegion,
  projectLatLon,
  referencePoints,
  regionTotal,
  type AtlasRegionId,
} from '../../lib/atlas';
import type { AppLang } from '../../lib/i18n';
import './atlas.css';

const PAGE = 24;
const LAST_ROW_KEY = 'amatohtli_atlas_last_row';
const EASE_OSMO = [0.625, 0.05, 0, 1] as const;

const COPY = {
  es: {
    kicker: 'Amatohtli / Mapa de la colección',
    title: 'Atlas de procedencias',
    dek: 'De qué región vienen las piezas del archivo y qué museo las conserva hoy.',
    pieces: (n: number) => `${fmt(n, 'es')} ${n === 1 ? 'pieza' : 'piezas'}`,
    museums: (n: number) => `${n} ${n === 1 ? 'museo' : 'museos'}`,
    fig: 'Fig. I · América Latina',
    legendPoint: 'Punto de referencia',
    legendSeat: 'Sede del museo',
    offScale: 'Sedes fuera de escala',
    chartFoot: 'Las líneas unen la región con el museo que hoy conserva sus piezas. No trazan viajes.',
    chartLabel: (region: string, n: number, seats: string) =>
      `Carta de América Latina. ${region}: ${fmt(n, 'es')} ${n === 1 ? 'pieza' : 'piezas'}, hoy en ${seats || 'ningún museo'}.`,
    changeRegion: 'Cambiar región',
    regionKicker: 'Región de origen',
    whereKicker: 'Dónde está hoy',
    ofTotal: (n: number, total: number) => `${fmt(n, 'es')} de ${fmt(total, 'es')}`,
    points: (p: number) => `${p} ${p === 1 ? 'punto de referencia' : 'puntos de referencia'} en la carta`,
    noCoords: (n: number) => `${n} sin punto de referencia: están en el índice.`,
    unrecordedNote:
      'El registro del museo no da región ni coordenadas para estas piezas. No las situamos en la carta, pero están aquí, completas.',
    indexKicker: 'Índice de piezas',
    museumFilter: 'Museo',
    allMuseums: 'Todos los museos',
    museumCardKicker: 'Museo elegido',
    museumCardCount: (n: number, total: number) => `${fmt(n, 'es')} en este índice · ${fmt(total, 'es')} en todo el museo`,
    museumCardLicense: (license: string) => `Licencia: ${license}`,
    museumCardCollection: 'Ver todas sus piezas en Colección',
    museumCardClear: 'Quitar el museo',
    noPlace: 'Lugar sin registrar',
    noDate: 'Fecha sin registrar',
    more: (n: number) => `Mostrar ${Math.min(n, PAGE)} más · quedan ${fmt(n, 'es')}`,
    empty: (region: string, museum: string) => `Ninguna pieza de ${region} en ${museum}.`,
    emptyAction: 'Ver todos los museos',
    loading: 'Cargando el catálogo…',
    syncing: 'Sincronizando el catálogo completo. Las cifras pueden crecer.',
    failed: (n: number) => `No se pudo cargar el catálogo completo. Ves la muestra curada (${n} piezas).`,
    retry: 'Reintentar',
    source:
      'Cartografía: Natural Earth 1:110m, dominio público. Los puntos son referencias regionales del registro, no lugares de hallazgo.',
    regions: {
      mesoamerica: 'Mesoamérica',
      caribe: 'Caribe',
      andes: 'Andes',
      amazonia: 'Amazonía',
      'sin-registro': 'Origen sin registrar',
    },
  },
  en: {
    kicker: 'Amatohtli / Collection map',
    title: 'Atlas of origins',
    dek: 'Which region the archive’s pieces come from, and which museum holds them today.',
    pieces: (n: number) => `${fmt(n, 'en')} ${n === 1 ? 'piece' : 'pieces'}`,
    museums: (n: number) => `${n} ${n === 1 ? 'museum' : 'museums'}`,
    fig: 'Fig. I · Latin America',
    legendPoint: 'Reference point',
    legendSeat: 'Museum seat',
    offScale: 'Seats not to scale',
    chartFoot: 'Lines join a region to the museum that holds its pieces today. They do not trace journeys.',
    chartLabel: (region: string, n: number, seats: string) =>
      `Map of Latin America. ${region}: ${fmt(n, 'en')} ${n === 1 ? 'piece' : 'pieces'}, held today in ${seats || 'no museum'}.`,
    changeRegion: 'Change region',
    regionKicker: 'Region of origin',
    whereKicker: 'Where it is today',
    ofTotal: (n: number, total: number) => `${fmt(n, 'en')} of ${fmt(total, 'en')}`,
    points: (p: number) => `${p} reference ${p === 1 ? 'point' : 'points'} on the map`,
    noCoords: (n: number) => `${n} without a reference point: they are in the index.`,
    unrecordedNote:
      'The museum record gives no region or coordinates for these pieces. We do not place them on the map, but they are all here.',
    indexKicker: 'Index of pieces',
    museumFilter: 'Museum',
    allMuseums: 'All museums',
    museumCardKicker: 'Chosen museum',
    museumCardCount: (n: number, total: number) => `${fmt(n, 'en')} in this index · ${fmt(total, 'en')} in the whole museum`,
    museumCardLicense: (license: string) => `License: ${license}`,
    museumCardCollection: 'See all its pieces in Collection',
    museumCardClear: 'Clear the museum',
    noPlace: 'Place not recorded',
    noDate: 'Date not recorded',
    more: (n: number) => `Show ${Math.min(n, PAGE)} more · ${fmt(n, 'en')} left`,
    empty: (region: string, museum: string) => `No pieces from ${region} at ${museum}.`,
    emptyAction: 'See all museums',
    loading: 'Loading the catalogue…',
    syncing: 'Syncing the full catalogue. Figures may grow.',
    failed: (n: number) => `The full catalogue could not load. You are seeing the curated sample (${n} pieces).`,
    retry: 'Try again',
    source:
      'Cartography: Natural Earth 1:110m, public domain. Points are regional references from the record, not find spots.',
    regions: {
      mesoamerica: 'Mesoamerica',
      caribe: 'Caribbean',
      andes: 'Andes',
      amazonia: 'Amazonia',
      'sin-registro': 'Origin not recorded',
    },
  },
} as const;

function fmt(n: number, lang: AppLang): string {
  return n.toLocaleString(lang === 'en' ? 'en-US' : 'es-MX');
}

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

const NARROW = '(max-width: 700px)';
function subscribeNarrow(cb: () => void) {
  const mq = window.matchMedia(NARROW);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
}
const isNarrow = () => window.matchMedia(NARROW).matches;

export function MapPage() {
  const { objects, loading, syncing, syncFailed, retrySync } = useCollection();
  const { lang } = useLanguage();
  const t = COPY[lang];
  const reduce = useReducedMotion();
  const navigationType = useNavigationType();
  const { recordRegion } = usePassport();
  const [params, setParams] = useSearchParams();

  // Estado local inmediato; la URL se sincroniza aparte para que Atrás conserve la vista.
  const [view, setView] = useState(() => ({
    region: parseAtlasRegion(params.get('region')),
    museo: params.get('museo'),
    n: Number(params.get('n')) || PAGE,
  }));
  const region = view.region;
  const compact = useSyncExternalStore(subscribeNarrow, isNarrow, () => false);
  const museums = useMemo(() => atlasMuseums(objects, compact ? 'compact' : 'wide'), [objects, compact]);
  const museum = museums.some((m) => m.id === view.museo) ? view.museo : null;
  const limit = Math.max(PAGE, Math.min(5000, view.n));

  const counts = useMemo(() => atlasCounts(objects), [objects]);
  const refs = useMemo(() => referencePoints(objects, region, museum), [objects, region, museum]);
  const index = useMemo(() => atlasIndex(objects, region, museum), [objects, region, museum]);
  const regionConf = ATLAS_REGIONS.find((r) => r.id === region)!;
  const regionName = t.regions[region];
  const total = regionTotal(counts, region, museum);
  const receiving = museums.filter((m) => (counts[region][m.id] ?? 0) > 0 && (!museum || museum === m.id));
  const currentMuseum = museums.find((m) => m.id === museum);
  const museumName = currentMuseum?.name ?? '';
  const initialLoad = loading && objects.length === 0;

  const update = (patch: { region?: AtlasRegionId; museo?: string | null; n?: number | null }) => {
    const next = {
      region: patch.region ?? view.region,
      museo: 'museo' in patch ? (patch.museo ?? null) : view.museo,
      n: 'n' in patch ? (patch.n ?? PAGE) : view.n,
    };
    setView(next);
    const query = new URLSearchParams(params);
    query.set('region', next.region);
    if (next.museo) query.set('museo', next.museo);
    else query.delete('museo');
    if (next.n > PAGE) query.set('n', String(next.n));
    else query.delete('n');
    setParams(query, { replace: true, preventScrollReset: true });
  };

  const chooseRegion = (id: AtlasRegionId) => {
    if (id === region) return;
    update({ region: id, n: null });
    const source = ATLAS_REGIONS.find((r) => r.id === id)?.source;
    if (source) recordRegion(source);
  };

  // T-067 · «Dónde está hoy» elige museo: filtra el índice, lo anuncia y lleva el foco al índice.
  const indexTitle = useRef<HTMLHeadingElement>(null);
  const chooseMuseum = (id: string, fromCard = false) => {
    const next = museum === id ? null : id;
    update({ museo: next, n: null });
    // El título del índice es aria-live: anuncia «región · museo · N piezas». Al quitar el museo desde
    // la ficha, el botón desaparece, así que el foco también va al título (no a <body>).
    requestAnimationFrame(() => {
      const title = indexTitle.current;
      if (!title) return;
      if (next) title.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      if (next || fromCard) title.focus({ preventScroll: !next });
    });
  };

  // Atrás desde Detalle: el foco vuelve a la fila que abrió la ficha.
  const restored = useRef(false);
  useEffect(() => {
    if (restored.current || navigationType !== 'POP' || index.length === 0) return;
    restored.current = true;
    let id: string | null = null;
    try {
      id = sessionStorage.getItem(LAST_ROW_KEY);
    } catch {
      return;
    }
    if (!id) return;
    const row = document.querySelector<HTMLElement>(`[data-atlas-row="${CSS.escape(id)}"]`);
    row?.focus({ preventScroll: true });
  }, [navigationType, index.length]);

  const rememberRow = (id: string) => {
    try {
      sessionStorage.setItem(LAST_ROW_KEY, id);
    } catch {
      // Sin almacenamiento solo se pierde la restauración del foco.
    }
  };

  const seatsText = receiving.map((m) => translateCity(m.city, lang)).join(', ');
  const vb = compact ? ATLAS_VIEWBOX_COMPACT : ATLAS_VIEWBOX;
  const offSeats = museums.filter((m) => m.offScale);
  const boxBottom = (offSeats.at(-1)?.seat[1] ?? 112) + 22;

  const regionChoices = (
    <div className="atlas-choices">
      {ATLAS_REGIONS.map((r) => (
        <label key={r.id} className="atlas-choice">
          <input
            type="radio"
            name="atlas-region"
            value={r.id}
            checked={r.id === region}
            onChange={() => chooseRegion(r.id)}
          />
          <span className="atlas-choice-name">{t.regions[r.id]}</span>
          <span className="atlas-choice-num">{initialLoad ? '—' : fmt(regionTotal(counts, r.id), lang)}</span>
        </label>
      ))}
    </div>
  );

  return (
    <div className="atlas">
      <header className="atlas-intro">
        <div>
          <p className="atlas-kicker">{t.kicker}</p>
          <h1 className="atlas-title">{t.title}</h1>
          <p className="atlas-dek">{t.dek}</p>
        </div>
        <p className="atlas-totals" aria-live="polite">
          {initialLoad ? (
            t.loading
          ) : (
            <>
              <span>{t.pieces(objects.length)}</span>
              <span>{t.museums(museums.length)}</span>
            </>
          )}
        </p>
      </header>

      {(syncing || syncFailed || (objects.length === 0 && !loading)) && !initialLoad && (
        <p className="atlas-status" role="status">
          {syncing ? t.syncing : t.failed(objects.length)}
          {!syncing && (
            <button type="button" onClick={retrySync}>
              {t.retry}
            </button>
          )}
        </p>
      )}

      <section className="atlas-plate" aria-labelledby="atlas-region-name">
        {compact && (
          <details className="atlas-picker">
            <summary>{t.changeRegion} · <strong>{regionName}</strong></summary>
            <fieldset className="atlas-regions">
              <legend className="sr-only">{t.regionKicker}</legend>
              {regionChoices}
            </fieldset>
          </details>
        )}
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
                  onClick={() => chooseRegion(r.id)}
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

        <aside className="atlas-aside">
          {compact ? (
            <div>
              <p className="atlas-kicker">{t.regionKicker}</p>
              <h2 id="atlas-region-name" className="atlas-region-name">{regionName}</h2>
            </div>
          ) : (
            <fieldset className="atlas-regions">
              <legend className="atlas-kicker">{t.regionKicker}</legend>
              <h2 id="atlas-region-name" className="atlas-region-name">
                {regionName}
              </h2>
              {regionChoices}
            </fieldset>
          )}

          <div className="atlas-where">
            <p className="atlas-kicker">{t.whereKicker}</p>
            <ul>
              {museums.map((m) => {
                const n = counts[region][m.id] ?? 0;
                const share = total > 0 && (!museum || museum === m.id) ? n / regionTotal(counts, region) : 0;
                return (
                  <li key={m.id} className={n === 0 ? 'is-zero' : undefined}>
                    <button
                      type="button"
                      aria-pressed={museum === m.id}
                      data-atlas-museum={m.id}
                      onClick={() => chooseMuseum(m.id)}
                    >
                      <span className="atlas-where-name">
                        {m.name}
                        <small>{translateCity(m.city, lang)}</small>
                      </span>
                      <b>{initialLoad ? '—' : fmt(n, lang)}</b>
                      <span className="atlas-bar" aria-hidden="true">
                        <span style={{ transform: `scaleX(${share})` }} />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {!initialLoad && (
              <p className="atlas-note">
                {region === 'sin-registro'
                  ? t.unrecordedNote
                  : [
                      t.points(refs.points.length),
                      refs.withoutCoords > 0 ? t.noCoords(refs.withoutCoords) : '',
                    ]
                      .filter(Boolean)
                      .join('. ')}
              </p>
            )}
          </div>
        </aside>
      </section>

      <section className="atlas-index" aria-labelledby="atlas-index-title">
        <div className="atlas-index-head">
          <div>
            <p className="atlas-kicker">{t.indexKicker}</p>
            <h2 id="atlas-index-title" ref={indexTitle} tabIndex={-1} className="atlas-index-title" aria-live="polite">
              {initialLoad ? t.loading : `${regionName}${museum ? ` · ${museumName}` : ''} · ${t.pieces(total)}`}
            </h2>
          </div>
          <label className="atlas-filter">
            <span>{t.museumFilter}</span>
            <select value={museum ?? ''} onChange={(e) => update({ museo: e.target.value || null, n: null })}>
              <option value="">
                {t.allMuseums} ({fmt(regionTotal(counts, region), lang)})
              </option>
              {museums.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({fmt(counts[region][m.id] ?? 0, lang)})
                </option>
              ))}
            </select>
          </label>
        </div>

        {museum && !initialLoad && (
          <div className="atlas-museum-card" data-testid="atlas-museum-card">
            <div>
              <p className="atlas-kicker">{t.museumCardKicker}</p>
              <p className="atlas-museum-name">{museumName}</p>
              <p className="atlas-museum-meta">
                {isMuseumId(museum) ? museumPlaceLabel(museum, 'place', lang) : ''}
                {isMuseumId(museum) ? ` · ${t.museumCardLicense(MUSEUMS[museum].license)}` : ''}
              </p>
              <p className="atlas-museum-meta">
                {t.museumCardCount(total, currentMuseum?.total ?? total)}
              </p>
            </div>
            <div className="atlas-museum-actions">
              <Link to={`/collection?museum=${encodeURIComponent(museum)}`}>{t.museumCardCollection}</Link>
              <button type="button" onClick={() => chooseMuseum(museum, true)}>
                {t.museumCardClear}
              </button>
            </div>
          </div>
        )}

        {initialLoad ? (
          <ol className="atlas-rows is-loading" aria-hidden="true">
            {Array.from({ length: 6 }, (_, i) => (
              <li key={i}>
                <span />
              </li>
            ))}
          </ol>
        ) : index.length === 0 ? (
          <div className="atlas-empty">
            <p>{t.empty(regionName, museumName || t.allMuseums)}</p>
            {museum && (
              <button type="button" onClick={() => update({ museo: null })}>
                {t.emptyAction}
              </button>
            )}
          </div>
        ) : (
          <ol className="atlas-rows">
            {index.slice(0, limit).map((o, i) => {
              return (
                <li key={o.id}>
                  <Link to={`/object/${encodeURIComponent(o.id)}`} data-atlas-row={o.id} onClick={() => rememberRow(o.id)}>
                    <span className="atlas-row-n">{String(i + 1).padStart(3, '0')}</span>
                    <span className="atlas-row-title">{o.title_es}</span>
                    <span className={o.place_of_origin ? 'atlas-row-place' : 'atlas-row-place is-missing'}>
                      {o.place_of_origin || t.noPlace}
                    </span>
                    <span className="atlas-row-date">{o.date_label ? translateEraSuffix(o.date_label, lang) : t.noDate}</span>
                    <span className="atlas-row-museum">{o.museum.name}</span>
                  </Link>
                </li>
              );
            })}
          </ol>
        )}

        {index.length > limit && (
          <button type="button" className="atlas-more" onClick={() => update({ n: limit + PAGE })}>
            {t.more(index.length - limit)}
          </button>
        )}
      </section>

      <p className="atlas-source">{t.source}</p>
    </div>
  );
}

const TROPIC_EN: Record<string, string> = {
  'Trópico de Cáncer': 'Tropic of Cancer',
  Ecuador: 'Equator',
  'Trópico de Capricornio': 'Tropic of Capricorn',
};
