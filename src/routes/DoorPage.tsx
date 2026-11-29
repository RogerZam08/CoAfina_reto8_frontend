import { startTransition, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useCollection } from '../context/CollectionContext';
import { markDoorEntered } from '../../lib/storage';
import { dispatchDoorOpened, markDoorActiveClosed } from '../../lib/door-events';
import { catalogStats } from '../../lib/catalog-stats';
import { DOOR_COPY, readDoorLang, writeDoorLang } from '../../lib/copy-door';
import type { AppLang } from '../../lib/i18n';
import { Procession } from '../components/procession/Procession';
import type { FigurineKind } from '../components/procession/Figurine';
import { HEADER_PROCESSION } from '../components/procession/header-metrics';
import { PROCESSION_CAST_DESKTOP, PROCESSION_MOBILE_MAX, processionCast } from '../components/procession/cast';
import { matchTravelToScale } from '../components/procession/handoff';
import { useProcessionPause } from '../components/procession/pause';
import { preloadInterior } from './interior';
import '../components/procession/procession.css';
import './door.css';

/** Textos de la portada en ES/EN: viven en lib/copy-door.ts (la Puerta no carga el diccionario completo). */
export { DOOR_COPY };

/** Duración del vuelo de la banda (door.css, `.door-band`). */
const FLIGHT_MS = 720;
/**
 * La navegación arranca a los 620 ms, dentro de startTransition. El Inicio ya está precargado
 * (routes/interior.ts) y no suspende: React lo monta en la transición (~100–150 ms medidos) con la
 * portada aún en pantalla, y el cambio llega cuando la banda ya aterrizó (720 ms). Así las figuras
 * pasan a la franja al tamaño final y el Inicio queda interactivo antes de 1,04 s (T-028, T-051).
 */
const NAVIGATE_AT_MS = 620;

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query).matches : false
  );
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setMatches(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [query]);
  return matches;
}

function useViewport() {
  const [size, setSize] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
  useEffect(() => {
    const onResize = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return size;
}

export function DoorPage() {
  const navigate = useNavigate();
  // La Puerta está fuera del LanguageProvider: lee la preferencia guardada al montar y la escribe desde su selector (T-057).
  const [lang, setLangState] = useState(readDoorLang);
  const setLang = useCallback((next: AppLang) => {
    writeDoorLang(next);
    setLangState(next);
  }, []);
  const t = DOOR_COPY[lang];
  const listFormat = useMemo(() => new Intl.ListFormat(t.locale, { style: 'long', type: 'conjunction' }), [t.locale]);
  const numberFormat = useMemo(() => new Intl.NumberFormat(t.locale), [t.locale]);
  const [searchParams] = useSearchParams();
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const { objects, ensureLoaded } = useCollection();
  const { w, h } = useViewport();
  const [leaving, setLeaving] = useState(false);
  const [paused, setPaused] = useProcessionPause();
  const enteredRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const laneRef = useRef<HTMLDivElement | null>(null);
  const stopMatchRef = useRef<(() => void) | null>(null);

  const mobile = w < PROCESSION_MOBILE_MAX;
  const cast = processionCast(w);
  const adultHeight = Math.round((mobile ? 0.2 : 0.3) * h);
  const groundFromBottom = (mobile ? 0.09 : 0.11) * h;

  const stats = useMemo(() => catalogStats(objects), [objects]);
  const museumNames = useMemo(() => {
    const names = new Map<string, string>();
    for (const o of objects) names.set(o.museum.id, o.museum.name);
    return [...names.values()].sort((a, b) => a.localeCompare(b, t.locale));
  }, [objects, t.locale]);
  const ready = stats.total > 0;

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = t.docTitle;
  }, [lang, t.docTitle]);

  useEffect(() => {
    markDoorActiveClosed();
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      stopMatchRef.current?.();
    };
  }, []);

  useEffect(() => {
    preloadInterior();
    ensureLoaded();
  }, [ensureLoaded]);

  const enterHome = useCallback(
    (source: 'autostart' | 'button') => {
      if (enteredRef.current) return;
      enteredRef.current = true;
      markDoorEntered();
      dispatchDoorOpened(source);
      // En transición, React deja la portada en pantalla mientras monta el Inicio (sin el esqueleto de Suspense).
      startTransition(() => navigate('/home', { replace: true, state: { fromDoor: true } }));
    },
    [navigate]
  );

  useEffect(() => {
    if (searchParams.get('autostart') === '1') enterHome('autostart');
  }, [searchParams, enterHome]);

  const leave = () => {
    if (leaving || enteredRef.current) return;
    if (reducedMotion) {
      enterHome('button');
      return;
    }
    setLeaving(true);
    // Al encogerse, cada figura frena su avance en la misma proporción: el pie no patina y llega
    // a la franja del Inicio a la velocidad de las figuras pequeñas (T-051).
    if (laneRef.current) stopMatchRef.current = matchTravelToScale(laneRef.current, FLIGHT_MS + 200);
    timerRef.current = window.setTimeout(() => enterHome('button'), NAVIGATE_AT_MS);
  };

  // La banda sube hasta el suelo de la cabecera del Inicio y cada figura se encoge sobre su sitio.
  const exitVars = {
    '--door-gy': `${groundFromBottom}px`,
    '--door-lift': `${HEADER_PROCESSION.groundFromTop - (h - groundFromBottom)}px`,
    '--door-shrink': (HEADER_PROCESSION.adultHeight / adultHeight).toFixed(3),
  } as CSSProperties;

  const legendNames = listFormat.format(
    PROCESSION_CAST_DESKTOP.filter((k): k is Exclude<FigurineKind, 'perro'> => k !== 'perro').map((k) => t.figurines[k])
  );

  return (
    <main
      data-testid="door-stage"
      data-door-theme="procesion"
      data-leaving={leaving}
      className="door-a"
      style={exitVars}
    >
      <div className="door-copy">
        <p className="door-kicker">{t.kicker}</p>
        <h1 className="door-title">{t.title}</h1>
        <p className="door-sub">{t.subtitle}</p>
        <button type="button" data-testid="door-grip" className="door-cta" onClick={leave} disabled={leaving}>
          {t.cta}
          <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
            <path d="M4 10h12M11 5l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      <dl className="door-stats" aria-busy={!ready}>
        <div>
          <dt className="sr-only">{t.pieces}</dt>
          <dd>
            <b>{ready ? numberFormat.format(stats.total) : '—'}</b>
            {ready ? t.piecesLabel(stats.total) : t.loading}
          </dd>
        </div>
        {ready && (
          <div>
            <dt className="sr-only">{t.museums}</dt>
            <dd>
              <b>{stats.museums}</b>
              {t.museumsLabel(stats.museums)}: {listFormat.format(museumNames)}
            </dd>
          </div>
        )}
      </dl>

      <div className="door-band">
        <div className="door-ground" aria-hidden="true" />
        <div className="door-lane">
          <Procession cast={cast} adultHeight={adultHeight} handoff="capture" laneRef={laneRef} userPaused={paused} />
        </div>
        <p className="door-legend">{t.legend(legendNames)}</p>
      </div>

      {/* T-061: pausa visible (WCAG 2.2.2). Botón nativo: la portada no carga ui-sdk por su presupuesto de peso. */}
      <button
        type="button"
        data-testid="door-pause"
        className="door-pause"
        aria-pressed={paused}
        onClick={() => setPaused(!paused)}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
          <path d="M4.5 3.5h2.4v9H4.5zM9.1 3.5h2.4v9H9.1z" fill="currentColor" />
        </svg>
        {t.pause}
      </button>

      <div role="group" aria-label={t.langAria} data-testid="door-lang-switch" className="door-lang">
        {(['es', 'en'] as const).map((code) => (
          <button
            key={code}
            type="button"
            lang={code}
            aria-pressed={lang === code}
            aria-label={code === 'es' ? 'Español' : 'English'}
            onClick={() => setLang(code)}
          >
            {code.toUpperCase()}
          </button>
        ))}
      </div>
    </main>
  );
}
