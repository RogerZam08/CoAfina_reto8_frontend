import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigationType, useSearchParams } from 'react-router';
import { useReducedMotion } from 'motion/react';
import { useCollection } from '../context/CollectionContext';
import { useLanguage } from '../context/LanguageContext';
import { translateCity, translateEraSuffix } from '../../lib/i18n-data';
import { MUSEUMS, isMuseumId, museumPlaceLabel } from '../../lib/museums';
import { usePassport } from '../components/Passport';
import { useCompactAtlas } from '../components/useCompactAtlas';
import { AtlasDrawing } from '../components/AtlasDrawing';
import { atlasCopy, fmt } from '../../lib/copy-atlas';
import {
  ATLAS_REGIONS,
  atlasCounts,
  atlasIndex,
  atlasMuseums,
  parseAtlasRegion,
  referencePoints,
  regionTotal,
  type AtlasRegionId,
} from '../../lib/atlas';
import './atlas.css';

const PAGE = 24;
const LAST_ROW_KEY = 'amatohtli_atlas_last_row';
export function MapPage() {
  const { objects, loading, syncing, syncFailed, retrySync } = useCollection();
  const { lang } = useLanguage();
  const t = atlasCopy[lang];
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
  const compact = useCompactAtlas();
  const museums = useMemo(() => atlasMuseums(objects, compact ? 'compact' : 'wide'), [objects, compact]);
  const museum = museums.some((m) => m.id === view.museo) ? view.museo : null;
  const limit = Math.max(PAGE, Math.min(5000, view.n));

  const counts = useMemo(() => atlasCounts(objects), [objects]);
  const refs = useMemo(() => referencePoints(objects, region, museum), [objects, region, museum]);
  const index = useMemo(() => atlasIndex(objects, region, museum), [objects, region, museum]);
  const regionName = t.regions[region];
  const total = regionTotal(counts, region, museum);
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
        <AtlasDrawing {...{ region, museum, counts, refs, museums, compact, initialLoad, chooseRegion }} />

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
            {t.more(index.length - limit, PAGE)}
          </button>
        )}
      </section>

      <p className="atlas-source">{t.source}</p>
    </div>
  );
}
