import { useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { ArrowLeft, ArrowRight, Compass, Map, X } from 'lucide-react';
import { resolveCuratedTours } from '../../../lib/curated-tours';
import { translateRegionLabel } from '../../../lib/i18n';
import { isMacroRegion } from '../../../lib/schema';
import { cn } from '../../../lib/utils';
import { runViewTransition } from '../../../lib/view-transition';
import { useCollection } from '../../context/CollectionContext';
import { useLanguage } from '../../context/LanguageContext';
import { useDialogLightDismiss } from '../../hooks/useDialogLightDismiss';
import { ArtworkImage } from '../ui/ArtworkImage';

interface CuratedToursModalProps {
  open: boolean;
  onClose: () => void;
}

/**
 * 3 Guided Curated Tours across multiple museums (4-5 real dynamic stops each)
 * inside a native accessible `<dialog closedby="any">`.
 */
export function CuratedToursModal({ open, onClose }: CuratedToursModalProps) {
  const navigate = useNavigate();
  const { objects } = useCollection();
  const { lang, tr } = useLanguage();
  const uid = useId();
  const titleId = `${uid}-title`;
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  const tours = useMemo(() => resolveCuratedTours(objects), [objects]);
  const [activeTourId, setActiveTourId] = useState(tours[0]?.id ?? 'ruta-cuatro-museos');
  const [stopIdx, setStopIdx] = useState(0);

  const activeTour = useMemo(
    () => tours.find((t) => t.id === activeTourId) ?? tours[0] ?? null,
    [tours, activeTourId]
  );
  const currentStop = activeTour?.stops[stopIdx] ?? activeTour?.stops[0] ?? null;

  useDialogLightDismiss(dialogRef, open, onClose);

  const navigateAndClose = (url: string) => {
    const dialog = dialogRef.current;
    if (dialog?.open) dialog.close();
    onClose();
    runViewTransition(() => navigate(url), 'forward');
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, unknown>)}
      aria-labelledby={titleId}
      data-testid="curated-tours-modal"
      className="m-auto hidden open:flex max-h-[90dvh] w-[min(94vw,860px)] flex-col overflow-hidden rounded-[16px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] p-0 text-[var(--color-ink)] shadow-[var(--shadow-overlay)]"
    >
      {open && activeTour && (
        <>
          <header className="flex items-start justify-between gap-4 border-b border-[var(--color-border)] bg-[var(--color-surface)]/55 px-6 py-4">
            <div className="space-y-1">
              <p className="inline-flex items-center gap-1.5 font-mono-label text-[var(--color-accent)]">
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                <span>[ {tr.tours.eyebrow} ]</span>
              </p>
              <h1 id={titleId} className="font-display text-2xl font-medium text-[var(--color-ink)]">
                {lang === 'en' ? activeTour.titleEn : activeTour.titleEs}
              </h1>
              <p className="text-xs text-[var(--color-muted)]">
                {lang === 'en' ? activeTour.subtitleEn : activeTour.subtitleEs}
              </p>
            </div>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label={tr.tours.closeAria}
              className="coarse-target inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] text-[var(--color-ink)] hover:bg-[var(--color-ink)] hover:text-[var(--color-canvas)] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </header>

          {/* Tour Switcher */}
          <div
            role="group"
            aria-label={tr.tours.eyebrow}
            className="flex flex-wrap gap-2 border-b border-[var(--color-border)] bg-[var(--color-canvas)] px-6 py-3"
          >
            {tours.map((t) => {
              const selected = t.id === activeTour.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setActiveTourId(t.id);
                    setStopIdx(0);
                  }}
                  className={cn(
                    'pressable rounded-[7px] border px-3 py-1.5 font-mono text-[11px] cursor-pointer transition-colors',
                    selected
                      ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-canvas)] font-medium'
                      : 'border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-ink-secondary)] hover:border-[var(--color-ink)]'
                  )}
                >
                  {lang === 'en' ? t.titleEn : t.titleEs}
                </button>
              );
            })}
          </div>

          {/* Active Stop */}
          {currentStop && (
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="grid gap-5 md:grid-cols-12 md:items-center">
                <div className="md:col-span-5 overflow-hidden rounded-[10px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)]">
                  <ArtworkImage
                    src={currentStop.artwork.image_thumb_400}
                    fullSrc={currentStop.artwork.image_full}
                    fallbackSrc={currentStop.artwork.image_fallback}
                    alt={currentStop.artwork.title_es}
                    dominantTone={currentStop.artwork.dominant_tone}
                    variant="card"
                    aspectClassName="aspect-[4/3]"
                  />
                </div>

                <div className="md:col-span-7 space-y-3">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] text-[var(--color-muted)]">
                    <span className="rounded bg-[var(--color-accent)]/15 px-2 py-0.5 font-semibold text-[var(--color-accent)] tabular-nums">
                      {tr.tours.stopLabel} {stopIdx + 1}/{activeTour.stops.length}
                    </span>
                    <span>{currentStop.artwork.museum.name}</span>
                    <span>·</span>
                    <span>{translateRegionLabel(currentStop.artwork.region, lang)}</span>
                  </div>

                  <h2 className="font-display text-2xl font-medium text-[var(--color-ink)]">
                    {lang === 'en' && currentStop.artwork.title_original_lang === 'en' && currentStop.artwork.title_original
                      ? currentStop.artwork.title_original
                      : currentStop.artwork.title_es}
                  </h2>

                  <p className="font-mono text-xs text-[var(--color-ink-secondary)]">
                    {currentStop.artwork.culture} · {currentStop.artwork.date_label} · Inv. {currentStop.artwork.inventory_number}
                  </p>

                  <p className="text-sm leading-relaxed text-[var(--color-ink-secondary)]">
                    {lang === 'en' ? currentStop.noteEn : currentStop.noteEs}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        navigateAndClose(`/object/${encodeURIComponent(currentStop.artwork.id)}`)
                      }
                      className="btn-journey-accent coarse-target inline-flex h-10 items-center gap-1.5 rounded-[7px] px-4 text-xs font-medium cursor-pointer"
                    >
                      <span>{tr.tours.openRecord}</span>
                    </button>
                    {isMacroRegion(currentStop.artwork.region) && (
                      <button
                        type="button"
                        onClick={() =>
                          navigateAndClose(
                            `/map?region=${encodeURIComponent(currentStop.artwork.region)}`
                          )
                        }
                        className="pressable coarse-target inline-flex h-10 items-center gap-1.5 rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-3.5 font-mono text-xs text-[var(--color-ink)] hover:border-[var(--color-ink)] cursor-pointer"
                      >
                        <Map className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{tr.tours.openOnMap}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Step navigation */}
              <div className="flex items-center justify-between gap-3 border-t border-[var(--color-border)] pt-4">
                <button
                  type="button"
                  disabled={stopIdx <= 0}
                  onClick={() => setStopIdx((i) => Math.max(0, i - 1))}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-3 font-mono text-xs text-[var(--color-ink)] disabled:opacity-35 cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tr.tours.prevStop}</span>
                </button>

                <div className="flex items-center gap-1.5">
                  {activeTour.stops.map((s, idx) => (
                    <button
                      key={s.artwork.id}
                      type="button"
                      onClick={() => setStopIdx(idx)}
                      aria-label={`${tr.tours.stopLabel} ${idx + 1}`}
                      aria-pressed={idx === stopIdx}
                      className={cn(
                        'h-2.5 rounded-full transition-all cursor-pointer',
                        idx === stopIdx
                          ? 'w-7 bg-[var(--color-accent)]'
                          : 'w-2.5 bg-[var(--color-border-strong)] hover:bg-[var(--color-ink)]'
                      )}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  disabled={stopIdx >= activeTour.stops.length - 1}
                  onClick={() => setStopIdx((i) => Math.min(activeTour.stops.length - 1, i + 1))}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-3 font-mono text-xs text-[var(--color-ink)] disabled:opacity-35 cursor-pointer"
                >
                  <span>{tr.tours.nextStop}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </dialog>
  );
}
