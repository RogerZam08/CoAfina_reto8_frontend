import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useReducedMotion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { ExpeditionThread, JourneyArrivalFoot } from '../ExpeditionThread';
import { PassingBarTitle } from '../motion/ScrollPaintedText';
import {
  buildFirstPersonDetailChapters,
  computeDetailJourneyState,
} from '../../../lib/detail-journey';
import { detailCopy, journeyArrivalPlace } from '../../../lib/copy-detail';
import type { AppLang } from '../../../lib/i18n';
import type { ArtworkObject } from '../../../lib/schema';
import { cn } from '../../../lib/utils';
import { runViewTransition } from '../../../lib/view-transition';

interface ArtworkJourneySectionProps {
  artwork: ArtworkObject;
  lang: AppLang;
}

/**
 * Scroll-driven 4-chapter origin-to-museum narrative section.
 * Isolates scroll/resize RAF progress state so parent detail controls and zoom
 * do not re-render on scroll frames.
 */
export function ArtworkJourneySection({ artwork, lang }: ArtworkJourneySectionProps) {
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();
  const k = detailCopy(lang);
  const [journeyProgress, setJourneyProgress] = useState(0.05);
  const journeySectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setJourneyProgress(0.05);
    let rafId = 0;
    const syncJourney = () => {
      rafId = 0;
      const el = journeySectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const startY = vh * 0.88;
      const endY = vh * 0.45 - rect.height;
      const raw = (startY - rect.top) / Math.max(1, startY - endY);
      setJourneyProgress(Math.max(0, Math.min(1, raw)));
    };
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(syncJourney);
    };
    syncJourney();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [artwork.id]);

  const journeyState = computeDetailJourneyState(prefersReduced ? 1 : journeyProgress);
  const firstPersonChapters = buildFirstPersonDetailChapters(artwork, lang);
  const arrival = {
    museum: artwork.museum.name,
    place: journeyArrivalPlace(artwork.museum, lang),
  };

  return (
    <section
      ref={journeySectionRef}
      aria-labelledby="journey-chapters-heading"
      data-testid="detail-journey-line"
      data-journey-step={journeyState.activeStep}
      data-journey-path-length={journeyState.pathLength.toFixed(3)}
      className="space-y-5 py-4"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono-label text-[var(--color-muted)]">
            {k.journey.eyebrow(journeyState.activeStep + 1)}
          </p>
          <PassingBarTitle
            as="h2"
            id="journey-chapters-heading"
            className="mt-1 font-display text-3xl font-medium text-[var(--color-ink)]"
          >
            {k.journey.heading}
          </PassingBarTitle>
        </div>
        <Link
          to={`/map?region=${encodeURIComponent(artwork.region)}`}
          onClick={(e) => {
            e.preventDefault();
            runViewTransition(
              () => navigate(`/map?region=${encodeURIComponent(artwork.region)}`),
              'forward'
            );
          }}
          className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--color-accent)] hover:underline"
        >
          <span>{k.journey.mapLink}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <ExpeditionThread
        variant="journey"
        journeyProgress={journeyState.pathLength}
        activeStep={journeyState.activeStep}
        arrival={arrival}
      />

      <div className="grid gap-4 md:grid-cols-4">
        {firstPersonChapters.map((ch, idx) => {
          const reached = idx <= journeyState.activeStep;
          const isCurrent = idx === journeyState.activeStep;
          return (
            <div
              key={ch.code}
              data-testid={`detail-journey-chapter-${idx}`}
              data-chapter-reached={reached ? 'true' : 'false'}
              aria-current={isCurrent ? 'step' : undefined}
              style={{
                transitionDelay: prefersReduced ? '0ms' : `${idx * 60}ms`,
              }}
              className="card-surface journey-chapter p-5 space-y-2.5 flex flex-col justify-between transition-all duration-300"
            >
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span
                  className={
                    reached
                      ? 'font-semibold text-[var(--color-accent)]'
                      : 'text-[var(--color-muted)]'
                  }
                >
                  [ {ch.code} ]
                </span>
                <span
                  className={cn(
                    'uppercase text-[var(--color-muted)]',
                    isCurrent && 'font-semibold underline underline-offset-4'
                  )}
                >
                  {ch.label}
                </span>
              </div>
              <p className="font-display text-lg font-medium leading-snug text-[var(--color-ink)]">
                {ch.heading}
              </p>
              <p className="text-xs leading-relaxed text-[var(--color-ink-secondary)]">
                “{ch.firstPersonLine}”
              </p>
              <p className="font-mono text-[10px] text-[var(--color-muted)] pt-1 border-t border-[var(--color-border)]">
                {ch.meta}
              </p>
            </div>
          );
        })}
      </div>

      {/* T-059: en móvil la barra queda arriba y fuera de vista al llegar;
          el trazo termina aquí, al pie, en el sello del museo. */}
      <JourneyArrivalFoot
        arrival={arrival}
        journeyProgress={journeyState.pathLength}
      />
    </section>
  );
}
