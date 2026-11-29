import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, X } from 'lucide-react';
import type { ArtworkObject } from '../../lib/schema';
import {
  getRouteFeaturedArtworks,
  getRouteObjectCount,
  localizeRoute,
  type ExpeditionRouteSpec,
} from '../../lib/routes-data';
import { healWikimediaUrl } from '../../lib/images';
import { useLanguage } from '../context/LanguageContext';
import { expeditionCopy } from '../../lib/copy-expedition';
import { translateCulture, localizedTitle, translateEraSuffix } from '../../lib/i18n-data';

interface RouteSheetProps {
  route: ExpeditionRouteSpec | null;
  objects: readonly ArtworkObject[];
  onClose: () => void;
  onOpenObject: (objectId: string) => void;
  onOpenCollection: (collectionUrl: string) => void;
}

/**
 * Instant Directional Route Sheet (v6 Fix 9).
 *
 * Shared by Home (`ExpeditionRoutes`) AND Door dwell (`DoorPage`).
 * Uses pure CSS motion (zero `motion/react` import) so importing it in DoorPage
 * never bloats the Door first-paint JS bundle. Portaled to `document.body` so
 * `AppShell`'s transformed wrapper never traps `position: fixed`.
 */
export function RouteSheet({
  route,
  objects,
  onClose,
  onOpenObject,
  onOpenCollection,
}: RouteSheetProps) {
  const { lang } = useLanguage();
  const t = expeditionCopy(lang).sheet;
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!route) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [route, onClose]);

  if (!route) return null;

  const featured = getRouteFeaturedArtworks(route, objects);
  const totalCount = getRouteObjectCount(route, objects);
  const text = localizeRoute(route, lang);

  const sheetNode = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="route-sheet-title"
      data-testid="route-sheet"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[90] flex items-end justify-center bg-[#0e0e0d]/76 p-3 backdrop-blur-sm sm:items-center sm:p-6"
    >
      <div className="route-sheet-enter relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-[14px] border border-[#dbd7cc] bg-[#f7f6f2] text-[#141413] shadow-[var(--shadow-overlay)]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#dbd7cc] bg-[#ffffff] px-5 py-4 sm:px-7 sm:py-5">
          <div className="space-y-1">
            <p className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#b52f21] uppercase">
              {t.header(text.indexLabel, totalCount)}
            </p>
            <h2
              id="route-sheet-title"
              className="font-display text-2xl font-medium leading-[1.05] text-[#141413] sm:text-4xl"
            >
              {text.title}
            </h2>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            data-testid="route-sheet-close"
            onClick={onClose}
            aria-label={t.closeAria}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] border border-[#bdb8aa] bg-[#f7f6f2] text-[#141413] hover:bg-[#141413] hover:text-[#f7f6f2] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* 2-line Editorial Story + 3 Real Featured Pieces */}
        <div className="space-y-6 px-5 py-6 sm:px-7 sm:py-7">
          <div className="max-w-3xl space-y-2 text-sm leading-relaxed text-[#3f3d39] sm:text-base">
            <p>{text.storyLines[0]}</p>
            <p className="text-[#59564f]">{text.storyLines[1]}</p>
          </div>

          <div className="space-y-3">
            <p className="font-mono text-[10px] font-semibold tracking-[0.14em] text-[#59564f] uppercase">
              {t.featured(featured.length)}
            </p>

            <div className="grid gap-4 sm:grid-cols-3">
              {featured.map((art) => {
                const title = localizedTitle(art, lang);
                const titleLang = title.spanishFallback ? 'es' : undefined;
                return (
                  <button
                    key={art.id}
                    type="button"
                    data-testid={`route-sheet-piece-${art.id}`}
                    onClick={() => onOpenObject(art.id)}
                    className="group flex flex-col overflow-hidden rounded-[10px] border border-[#dbd7cc] bg-[#ffffff] text-left transition-all hover:-translate-y-0.5 hover:border-[#141413] hover:shadow-[var(--shadow-card-hover)] cursor-pointer"
                  >
                    <div
                      className="relative aspect-[4/3] w-full overflow-hidden"
                      style={{ backgroundColor: art.dominant_tone }}
                    >
                      <img
                        src={healWikimediaUrl(art.image_thumb_400)}
                        alt={title.text}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          if (art.image_fallback && e.currentTarget.src !== art.image_fallback) {
                            e.currentTarget.src = art.image_fallback;
                          }
                        }}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      />
                    </div>
                    <div className="flex flex-1 flex-col justify-between gap-1.5 p-3.5">
                      <div>
                        <p className="font-mono text-[10px] text-[#59564f] truncate">
                          {translateCulture(art.culture, lang)} · {translateEraSuffix(art.date_label, lang)}
                        </p>
                        <p
                          lang={titleLang}
                          className="mt-0.5 font-display text-base font-medium leading-snug text-[#141413] line-clamp-2"
                        >
                          {title.text}
                        </p>
                      </div>
                      <p className="font-mono text-[10px] text-[#b52f21] group-hover:underline">
                        {t.openRecord}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Footer CTA */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#dbd7cc] pt-5">
            <span className="font-mono text-xs text-[#59564f]">
              {t.footer(totalCount)}
            </span>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-11 items-center rounded-[8px] border border-[#bdb8aa] bg-[#ffffff] px-4 text-xs font-medium text-[#141413] hover:border-[#141413] cursor-pointer"
              >
                {t.stay}
              </button>
              <button
                type="button"
                data-testid="route-sheet-collection-cta"
                onClick={() => onOpenCollection(route.collectionUrl)}
                className="btn-journey-accent inline-flex h-11 items-center gap-2 rounded-[8px] px-5 text-sm font-medium cursor-pointer"
              >
                <span>{t.viewCollection(totalCount)}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(sheetNode, document.body) : sheetNode;
}
