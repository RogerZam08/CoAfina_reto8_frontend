import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { ArrowRight } from 'lucide-react';
import type { ArtworkObject } from '../../lib/schema';
import {
  EXPEDITION_ROUTES,
  getRouteObjectCount,
  localizeRoute,
  type ExpeditionRouteSpec,
} from '../../lib/routes-data';
import { ArtworkImage } from './ui/ArtworkImage';
import { RouteSheet } from './RouteSheet';
import { runViewTransition } from '../../lib/view-transition';
import { cn } from '../../lib/utils';
import { useLanguage } from '../context/LanguageContext';
import { expeditionCopy } from '../../lib/copy-expedition';
import { localizedTitle } from '../../lib/i18n-data';

interface ExpeditionRoutesProps {
  objects: readonly ArtworkObject[];
}

/**
 * Expedition Routes (v6 Fix 9):
 *  - Desktop (>= 768px): 3-column equal-height card grid with fixed 4/3 artwork area
 *    and content-driven height (zero min-h-[430px] bottom slack!).
 *  - Mobile (< 768px): horizontal snap carousel with indicator dots.
 *  - Clicking any route cover opens the instant `RouteSheet` (2-line story + 3 real featured
 *    pieces clickable to Detail + "Ver las N obras en Colección →"). Zero 480ms interstitial.
 */
export function ExpeditionRoutes({ objects }: ExpeditionRoutesProps) {
  const navigate = useNavigate();
  const { lang } = useLanguage();
  const t = expeditionCopy(lang).routes;
  const [selectedRoute, setSelectedRoute] = useState<ExpeditionRouteSpec | null>(null);
  const [mobileIdx, setMobileIdx] = useState(0);
  const carouselRef = useRef<HTMLDivElement | null>(null);

  const objectById = useMemo(() => {
    const map = new Map<string, ArtworkObject>();
    for (const o of objects) map.set(o.id, o);
    return map;
  }, [objects]);

  const handleMobileScroll = () => {
    const el = carouselRef.current;
    if (!el || el.clientWidth <= 0) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    setMobileIdx(Math.max(0, Math.min(EXPEDITION_ROUTES.length - 1, idx)));
  };

  const scrollToMobileSlide = (idx: number) => {
    const el = carouselRef.current;
    if (!el) return;
    setMobileIdx(idx);
    el.scrollTo({ left: idx * el.clientWidth, behavior: 'smooth' });
  };

  const renderRouteCard = (baseRoute: ExpeditionRouteSpec) => {
    const route = localizeRoute(baseRoute, lang);
    const art = objectById.get(route.coverArtworkId);
    const imgThumb = art?.image_thumb_400 ?? route.fallbackImage;
    const imgFull = art?.image_full ?? route.fallbackFull;
    const imgFallback = art?.image_fallback ?? route.fallbackCdn;
    const count = getRouteObjectCount(route, objects);

    return (
      <article
        key={route.id}
        data-testid={`home-route-card-${route.id}`}
        className="group flex h-full flex-col overflow-hidden rounded-[12px] border border-white/15 bg-[#10141b] transition-colors hover:border-[#f07465]/70"
      >
        {/* Fixed 4/3 artwork area across all 3 cards so image is never cropped to nothing */}
        <button
          type="button"
          onClick={() => setSelectedRoute(baseRoute)}
          aria-label={t.openSheetAria(route.title)}
          className="relative block w-full overflow-hidden text-left cursor-pointer"
        >
          <ArtworkImage
            src={imgThumb}
            fullSrc={imgFull}
            fallbackSrc={imgFallback}
            alt={`${route.title} — ${art ? localizedTitle(art, lang).text : route.fallbackTitle}`}
            dominantTone={art?.dominant_tone ?? '#262b33'}
            variant="cover"
            aspectClassName="aspect-[4/3] w-full"
            imgClassName="transition-transform duration-700 ease-[var(--ease-magic)] group-hover:scale-[1.03]"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#10141b] to-transparent" />
          <span className="pointer-events-none absolute top-3 left-3 rounded-[5px] bg-[#141413]/84 px-2.5 py-1 font-mono text-[10px] font-medium tracking-[0.12em] text-[#f4f3ee] backdrop-blur-xs">
            {route.indexLabel}
          </span>
        </button>

        {/* Content-sized body — equal height via flex-1 justify-between, zero artificial bottom gap */}
        <div className="flex flex-1 flex-col justify-between gap-4 p-5">
          <div className="space-y-2">
            <h3 className="font-display text-2xl font-medium leading-[1.08] text-[#f4f3ee]">
              {route.title}
            </h3>
            <p className="text-sm leading-relaxed text-[#b5bcc8]">{route.subtitle}</p>
          </div>

          <div className="space-y-3 border-t border-white/12 pt-4">
            <div className="flex items-center justify-between font-mono text-[11px] text-[#b5bcc8]">
              <span>{t.verifiedWorks(count)}</span>
              <span className="truncate max-w-[55%] text-right">
                {art?.museum.name ?? 'Rietberg · Cleveland'}
              </span>
            </div>

            <button
              type="button"
              data-testid={`open-route-sheet-${route.id}`}
              onClick={() => setSelectedRoute(baseRoute)}
              className="btn-journey-accent inline-flex h-10 w-full items-center justify-center gap-2 rounded-[8px] px-4 text-sm font-medium cursor-pointer"
            >
              <span>{t.openRoute}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <section
      aria-labelledby="expedition-routes-heading"
      data-testid="expedition-routes"
      className="relative space-y-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="font-mono-label text-[#b5bcc8]">{t.kicker}</p>
          <h2
            id="expedition-routes-heading"
            className="font-display text-[clamp(2rem,4vw,3.4rem)] font-medium leading-[1.02] tracking-[-0.03em] text-[#f4f3ee]"
          >
            {t.heading}
          </h2>
        </div>
        <p className="max-w-sm text-xs leading-relaxed text-[#b5bcc8]">
          {t.intro}
        </p>
      </div>

      {/* Desktop (>= 768px): 3-column equal-height grid with zero bottom slack */}
      <div
        data-testid="routes-desktop-grid"
        className="hidden md:grid md:grid-cols-3 md:gap-5 md:items-stretch"
      >
        {EXPEDITION_ROUTES.map((route) => renderRouteCard(route))}
      </div>

      {/* Mobile (< 768px): Snap carousel with pagination dots */}
      <div className="md:hidden space-y-4">
        <div
          ref={carouselRef}
          onScroll={handleMobileScroll}
          className="flex snap-x snap-mandatory overflow-x-auto gap-4 pb-1"
          style={{ scrollbarWidth: 'none' }}
        >
          {EXPEDITION_ROUTES.map((route) => (
            <div key={route.id} className="w-full shrink-0 snap-center">
              {renderRouteCard(route)}
            </div>
          ))}
        </div>

        {/* T-061: cada pestaña mide 32×32 px y el punto es un hijo decorativo; la activa además se alarga. */}
        <div className="flex items-center justify-center gap-1" role="tablist" aria-label={t.mobileTablistAria}>
          {EXPEDITION_ROUTES.map((route, idx) => (
            <button
              key={route.id}
              type="button"
              role="tab"
              data-testid="route-dot"
              aria-selected={mobileIdx === idx}
              aria-label={t.viewRouteAria(localizeRoute(route, lang).title)}
              tabIndex={mobileIdx === idx ? 0 : -1}
              onClick={() => scrollToMobileSlide(idx)}
              onKeyDown={(e) => {
                const n = EXPEDITION_ROUTES.length;
                const next =
                  e.key === 'ArrowRight' ? (idx + 1) % n
                  : e.key === 'ArrowLeft' ? (idx - 1 + n) % n
                  : e.key === 'Home' ? 0
                  : e.key === 'End' ? n - 1
                  : null;
                if (next === null) return;
                e.preventDefault();
                scrollToMobileSlide(next);
                (e.currentTarget.parentElement?.children[next] as HTMLElement | undefined)?.focus();
              }}
              className="group inline-flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-full px-1 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#f07465]"
            >
              <span
                aria-hidden="true"
                className={cn(
                  'block h-2.5 rounded-full transition-all',
                  mobileIdx === idx ? 'w-7 bg-[#f07465]' : 'w-2.5 bg-white/45 group-hover:bg-white/70'
                )}
              />
            </button>
          ))}
        </div>
      </div>

      {/* Instant Route Sheet */}
      <RouteSheet
        route={selectedRoute}
        objects={objects}
        onClose={() => setSelectedRoute(null)}
        onOpenObject={(objectId) => {
          setSelectedRoute(null);
          runViewTransition(() => navigate(`/object/${encodeURIComponent(objectId)}`), 'forward');
        }}
        onOpenCollection={(collectionUrl) => {
          setSelectedRoute(null);
          runViewTransition(() => navigate(collectionUrl), 'forward');
        }}
      />
    </section>
  );
}
