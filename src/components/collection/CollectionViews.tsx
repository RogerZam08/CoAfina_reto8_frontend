import { useState, type RefObject } from 'react';
import { Link } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { ArtworkObject } from '../../../lib/schema';
import type { AppLang } from '../../../lib/i18n';
import { getCollectionCopy, inventoryTagLang } from '../../../lib/copy-collection';
import {
  descriptionLangNote,
  localizedTitle,
  translateCulture,
  translateEraSuffix,
} from '../../../lib/i18n-data';
import { translateRegionLabel } from '../../../lib/i18n';
import { healWikimediaUrl } from '../../../lib/images';
import { getObjectSwatches } from '../../../lib/swatches';
import { cn } from '../../../lib/utils';
import { ArtworkCard } from '../ArtworkCard';
import { ArtworkImage } from '../ui/ArtworkImage';

export type CollectionViewMode = 'grilla' | 'listado' | 'galeria';

const MAGIC_EASE = [0.33, 0, 0, 1] as const;

interface CollectionViewStageProps {
  loading: boolean;
  viewMode: CollectionViewMode;
  items: ArtworkObject[];
  totalCount: number;
  isAmazoniaEmpty: boolean;
  lang: AppLang;
  prefersReduced: boolean;
  gridRef: RefObject<HTMLDivElement | null>;
  shutterState: { active: boolean; delaysById: Record<string, number> };
  gallerySlideIdx: number;
  onSelectGallerySlide: (idx: number) => void;
  onQuickView: (artwork: ArtworkObject) => void;
  onCardOpenWithShutter: (artwork: ArtworkObject, trigger: HTMLAnchorElement) => void;
  onOpenArtwork: (artworkId: string, focusTarget: string, sourceRect?: DOMRect) => void;
  onClearFilters: () => void;
}

function CollectionEmptyState({
  totalCount,
  isAmazoniaEmpty,
  lang,
  onClearFilters,
}: {
  totalCount: number;
  isAmazoniaEmpty: boolean;
  lang: AppLang;
  onClearFilters: () => void;
}) {
  const copy = getCollectionCopy(lang).page;
  return (
    <div data-testid="collection-empty-state" className="card-surface p-10 text-center space-y-3">
      <p className="font-display text-2xl font-medium text-[var(--color-ink)]">
        {copy.emptyTitle}
      </p>
      <p className="text-sm text-[var(--color-muted)]">
        {isAmazoniaEmpty ? copy.emptyAmazonia : copy.emptyDefault}
      </p>
      <button
        type="button"
        onClick={onClearFilters}
        className="pressable inline-flex h-10 items-center rounded-[7px] bg-[var(--color-ink)] px-4 text-xs font-medium text-[var(--color-canvas)] cursor-pointer"
      >
        {copy.emptyReset(totalCount)}
      </button>
    </div>
  );
}

function CollectionListView({
  items,
  lang,
  prefersReduced,
  emptyState,
  onOpenArtwork,
}: {
  items: ArtworkObject[];
  lang: AppLang;
  prefersReduced: boolean;
  emptyState: React.ReactNode;
  onOpenArtwork: (artworkId: string, focusTarget: string) => void;
}) {
  const [hoveredRowId, setHoveredRowId] = useState<string | null>(null);
  const copy = getCollectionCopy(lang).page;

  return (
    <motion.div
      key="view-listado"
      layout={!prefersReduced}
      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 1.02 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
      transition={{
        duration: prefersReduced ? 0.2 : 0.32,
        ease: MAGIC_EASE,
      }}
      data-testid="collection-listado"
      className={
        items.length > 0
          ? 'w-full divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]'
          : 'w-full'
      }
    >
      {items.length > 0 ? (
        items.map((item, idx) => {
          const active = hoveredRowId === item.id;
          const swatches = getObjectSwatches(item.id, item.dominant_tone);
          return (
            <motion.div
              key={item.id}
              initial={prefersReduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.28,
                delay: prefersReduced ? 0 : Math.min(idx, 5) * 0.04,
                ease: MAGIC_EASE,
              }}
            >
              <Link
                to={`/object/${encodeURIComponent(item.id)}`}
                data-collection-focus={item.id}
                onMouseEnter={() => setHoveredRowId(item.id)}
                onMouseLeave={() => setHoveredRowId((cur) => (cur === item.id ? null : cur))}
                onFocus={() => setHoveredRowId(item.id)}
                onBlur={() => setHoveredRowId((cur) => (cur === item.id ? null : cur))}
                onClick={(e) => {
                  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                  e.preventDefault();
                  onOpenArtwork(item.id, item.id);
                }}
                className={cn(
                  'group relative flex flex-col gap-3 px-4 py-4 transition-colors duration-200 sm:flex-row sm:items-center sm:justify-between',
                  active
                    ? 'bg-[var(--color-ink)] text-[var(--color-canvas)]'
                    : 'bg-transparent text-[var(--color-ink)]'
                )}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span className="font-mono text-xs tabular-nums opacity-60 shrink-0">
                    {String(idx + 1).padStart(2, '0')}
                  </span>

                  <div
                    className={cn(
                      'h-16 w-24 shrink-0 overflow-hidden rounded-[5px] border transition-opacity duration-200',
                      active
                        ? 'opacity-100 border-white/25'
                        : 'opacity-85 sm:opacity-35 sm:group-hover:opacity-100 border-[var(--color-border)]'
                    )}
                    style={{ backgroundColor: item.dominant_tone }}
                  >
                    <img
                      src={healWikimediaUrl(item.image_thumb_400)}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div className="min-w-0">
                    <p
                      lang={localizedTitle(item, lang).spanishFallback ? 'es' : undefined}
                      className="font-display text-lg font-medium truncate"
                    >
                      {localizedTitle(item, lang).text}
                    </p>
                    <p className="font-mono text-[11px] opacity-75 truncate">
                      {translateCulture(item.culture, lang)} · {translateRegionLabel(item.region, lang)} · {translateEraSuffix(item.date_label, lang)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 font-mono text-[11px] opacity-85 sm:justify-end shrink-0">
                  <div
                    data-testid={`listado-swatches-${item.id}`}
                    aria-label={copy.swatchesAria(swatches.join(', '))}
                    className="inline-flex items-center gap-1"
                  >
                    {swatches.map((hex, sIdx) => (
                      <span
                        key={`${item.id}-sw-${sIdx}`}
                        title={hex}
                        style={{ backgroundColor: hex }}
                        className="h-3.5 w-3.5 rounded-full border border-current/25 shadow-2xs"
                      />
                    ))}
                  </div>
                  <span>{item.museum.name}</span>
                  <span>{inventoryTagLang(item, lang).toUpperCase()}</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </div>
              </Link>
            </motion.div>
          );
        })
      ) : (
        emptyState
      )}
    </motion.div>
  );
}

/**
 * Renders the active Collection view mode (Grilla, Listado, or Galería) inside AnimatePresence.
 */
export function CollectionViewStage({
  loading,
  viewMode,
  items,
  totalCount,
  isAmazoniaEmpty,
  lang,
  prefersReduced,
  gridRef,
  shutterState,
  gallerySlideIdx,
  onSelectGallerySlide,
  onQuickView,
  onCardOpenWithShutter,
  onOpenArtwork,
  onClearFilters,
}: CollectionViewStageProps) {
  const copy = getCollectionCopy(lang).page;
  const descNote = descriptionLangNote(lang);
  const activeGalleryArtwork = items[gallerySlideIdx] ?? items[0];
  const galleryTitle = localizedTitle(
    activeGalleryArtwork ?? { title_es: '', title_original: '', title_original_lang: 'es' },
    lang
  );

  const emptyState = (
    <CollectionEmptyState
      totalCount={totalCount}
      isAmazoniaEmpty={isAmazoniaEmpty}
      lang={lang}
      onClearFilters={onClearFilters}
    />
  );

  return (
    <AnimatePresence mode="popLayout" initial={false}>
      {!loading && viewMode === 'grilla' && (
        <motion.div
          key="view-grilla"
          layout={!prefersReduced}
          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 1.02 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
          transition={{
            duration: prefersReduced ? 0.2 : 0.32,
            ease: MAGIC_EASE,
          }}
          className="w-full"
        >
          {items.length > 0 ? (
            <div
              ref={gridRef}
              data-testid="collection-grilla"
              className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4"
            >
              {items.map((item, idx) => (
                <motion.div
                  key={item.id}
                  className="min-w-0"
                  initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{
                    duration: 0.32,
                    delay: prefersReduced ? 0 : Math.min(idx, 5) * 0.04,
                    ease: MAGIC_EASE,
                  }}
                >
                  <ArtworkCard
                    artwork={item}
                    onQuickView={onQuickView}
                    onCardOpen={onCardOpenWithShutter}
                    shutterClosing={shutterState.active}
                    shutterDelayMs={shutterState.delaysById[item.id] ?? 0}
                    className="h-full"
                  />
                </motion.div>
              ))}
            </div>
          ) : (
            emptyState
          )}
        </motion.div>
      )}

      {!loading && viewMode === 'listado' && (
        <CollectionListView
          items={items}
          lang={lang}
          prefersReduced={prefersReduced}
          emptyState={emptyState}
          onOpenArtwork={onOpenArtwork}
        />
      )}

      {!loading && viewMode === 'galeria' && (
        items.length > 0 && activeGalleryArtwork ? (
          <motion.section
            key="view-galeria"
            layout={!prefersReduced}
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 1.02 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
            transition={{
              duration: prefersReduced ? 0.2 : 0.32,
              ease: MAGIC_EASE,
            }}
            data-testid="collection-galeria"
            className="w-full card-surface overflow-hidden p-4 sm:p-8 space-y-6"
          >
            <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
              <motion.div
                key={activeGalleryArtwork.id}
                initial={prefersReduced ? false : { filter: 'blur(12px)', opacity: 0.4, scale: 1.02 }}
                animate={{ filter: 'blur(0px)', opacity: 1, scale: 1 }}
                transition={{ duration: 0.55, ease: MAGIC_EASE }}
                className="lg:col-span-7 overflow-hidden rounded-[10px]"
              >
                <ArtworkImage
                  src={activeGalleryArtwork.image_thumb_400}
                  fullSrc={activeGalleryArtwork.image_full}
                  fallbackSrc={activeGalleryArtwork.image_fallback}
                  alt={galleryTitle.text}
                  dominantTone={activeGalleryArtwork.dominant_tone}
                  variant="detail"
                  aspectClassName="aspect-[4/3]"
                />
              </motion.div>

              <div className="lg:col-span-5 space-y-5">
                <div className="flex items-center justify-between font-mono text-xs text-[var(--color-muted)]">
                  <span>
                    [ {String(gallerySlideIdx + 1).padStart(2, '0')} /{' '}
                    {String(items.length).padStart(2, '0')} ]
                  </span>
                  <span>{translateRegionLabel(activeGalleryArtwork.region, lang)}</span>
                </div>

                <div className="space-y-2">
                  <p className="font-mono-label text-[var(--color-muted)]">
                    {translateCulture(activeGalleryArtwork.culture, lang)} · {translateEraSuffix(activeGalleryArtwork.date_label, lang)}
                  </p>
                  <h2
                    lang={galleryTitle.spanishFallback ? 'es' : undefined}
                    className="font-display text-3xl font-medium leading-[1.06] text-[var(--color-ink)] sm:text-4xl"
                  >
                    {galleryTitle.text}
                  </h2>
                  <p className="text-sm leading-relaxed text-[var(--color-ink-secondary)]">
                    {activeGalleryArtwork.description_es}
                  </p>
                  {descNote && (
                    <p lang="en" className="text-xs italic text-[var(--color-muted)]">
                      {galleryTitle.spanishFallback ? `${copy.spanishTitleMark} · ` : ''}
                      {descNote}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    data-collection-focus={activeGalleryArtwork.id}
                    onClick={() => onOpenArtwork(activeGalleryArtwork.id, activeGalleryArtwork.id)}
                    className="btn-journey-accent inline-flex h-11 items-center gap-2 rounded-[8px] px-5 text-sm font-medium cursor-pointer"
                  >
                    <span>{copy.openRecord}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onSelectGallerySlide((gallerySlideIdx - 1 + items.length) % items.length)
                      }
                      aria-label={copy.prevWork}
                      className="pressable inline-flex h-11 w-11 items-center justify-center rounded-[8px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] text-[var(--color-ink)] cursor-pointer"
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onSelectGallerySlide((gallerySlideIdx + 1) % items.length)
                      }
                      aria-label={copy.nextWork}
                      className="pressable inline-flex h-11 w-11 items-center justify-center rounded-[8px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] text-[var(--color-ink)] cursor-pointer"
                    >
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div
              aria-label={copy.filmstrip}
              data-testid="galeria-filmstrip"
              className="flex items-center gap-2 overflow-x-auto border-t border-[var(--color-border)] pt-4 pb-1"
            >
              {items.map((art, idx) => {
                const selected = idx === gallerySlideIdx;
                return (
                  <button
                    key={art.id}
                    type="button"
                    onClick={() => onSelectGallerySlide(idx)}
                    aria-label={copy.viewWork(localizedTitle(art, lang).text, idx + 1, items.length)}
                    aria-current={selected ? 'true' : undefined}
                    style={{ backgroundColor: art.dominant_tone }}
                    className={cn(
                      'relative h-14 w-18 shrink-0 overflow-hidden rounded-[6px] border-2 transition-all duration-200 cursor-pointer',
                      selected
                        ? 'border-[var(--color-accent)] scale-105 opacity-100'
                        : 'border-transparent opacity-60 hover:opacity-100'
                    )}
                  >
                    <img
                      src={healWikimediaUrl(art.image_thumb_400)}
                      alt=""
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          </motion.section>
        ) : (
          <motion.div
            key="view-galeria-empty"
            layout={!prefersReduced}
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 1.02 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
            transition={{
              duration: prefersReduced ? 0.2 : 0.32,
              ease: MAGIC_EASE,
            }}
            data-testid="collection-galeria"
            className="w-full"
          >
            {emptyState}
          </motion.div>
        )
      )}
    </AnimatePresence>
  );
}
