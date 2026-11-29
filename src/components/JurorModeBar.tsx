import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { ArrowRight, Compass, X } from 'lucide-react';
import { runViewTransition } from '../../lib/view-transition';
import { catalogStats, type CatalogStats } from '../../lib/catalog-stats';
import type { AppLang } from '../../lib/i18n';
import { lookingCopy } from '../../lib/copy-looking';
import { useCollection } from '../context/CollectionContext';
import { useLanguage } from '../context/LanguageContext';

export interface JurorStop {
  step: number;
  title: string;
  /** Texto fijo, o función de las cifras vigentes del catálogo. */
  note: string | ((stats: CatalogStats) => string);
  to: string;
}

export function getJurorStops(lang: AppLang): readonly JurorStop[] {
  return lookingCopy(lang).juror.stops.map((stop, idx) => ({ step: idx + 1, ...stop }));
}

/** Paradas en español (referencia estable para pruebas). */
export const JUROR_STOPS: readonly JurorStop[] = getJurorStops('es');

const JUROR_EVENT = 'amatohtli:jurorStart';

export function launchJurorMode(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(JUROR_EVENT));
}

/**
 * Idea #6 (v7): Non-blocking "Modo jurado" 4-stop walkthrough bar (guided, manual steps).
 * Launched from the footer or /museums; skippable anytime via Salir or Esc; zero sound.
 */
export function JurorModeBar() {
  const navigate = useNavigate();
  const { lang } = useLanguage();
  const copy = lookingCopy(lang).juror;
  const stops = useMemo(() => getJurorStops(lang), [lang]);
  const { objects, ensureLoaded } = useCollection();
  const stats = useMemo(() => catalogStats(objects), [objects]);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  const goToStop = useCallback(
    (idx: number) => {
      const stop = stops[idx];
      if (!stop) return;
      ensureLoaded();
      setActiveIdx(idx);
      runViewTransition(() => navigate(stop.to), 'forward');
    },
    [navigate, ensureLoaded, stops]
  );

  useEffect(() => {
    const onStart = () => goToStop(0);
    window.addEventListener(JUROR_EVENT, onStart);
    return () => window.removeEventListener(JUROR_EVENT, onStart);
  }, [goToStop]);

  useEffect(() => {
    if (activeIdx === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveIdx(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIdx]);

  if (activeIdx === null) return null;

  const current = stops[activeIdx];
  const isLast = activeIdx >= stops.length - 1;

  return (
    <aside
      data-testid="juror-mode-bar"
      data-juror-step={current.step}
      role="region"
      aria-label={copy.regionAria}
      className="fixed bottom-4 right-4 z-50 w-[min(360px,calc(100vw-2rem))] rounded-[12px] border border-white/20 bg-[#141413]/96 p-4 text-[#f7f6f2] shadow-[var(--shadow-overlay)] backdrop-blur-md space-y-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-[0.14em] text-[#f07465] uppercase">
          <Compass className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {copy.badge} · {current.step}/{stops.length}
          </span>
        </span>
        <button
          type="button"
          data-testid="juror-exit-btn"
          onClick={() => setActiveIdx(null)}
          aria-label={copy.exitAria}
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] text-[#b8b5ad] hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <span>{copy.exit}</span>
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <div>
        <p className="font-display text-lg font-medium leading-snug text-[#f7f6f2]">
          {current.title}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-[#d4d1c9]">{typeof current.note === 'function' ? current.note(stats) : current.note}</p>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-white/12 pt-2.5">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          {stops.map((s, idx) => (
            <span
              key={s.step}
              className={`h-1.5 rounded-full transition-all ${
                idx === activeIdx
                  ? 'w-5 bg-[#b52f21]'
                  : idx < activeIdx
                    ? 'w-2 bg-[#f7f6f2]'
                    : 'w-2 bg-white/25'
              }`}
            />
          ))}
        </div>
        <button
          type="button"
          data-testid="juror-next-btn"
          onClick={() => (isLast ? setActiveIdx(null) : goToStop(activeIdx + 1))}
          className="btn-journey-accent inline-flex h-8 items-center gap-1.5 rounded-[6px] px-3 font-mono text-[11px] font-semibold cursor-pointer"
        >
          <span>{isLast ? copy.finish : copy.next}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
