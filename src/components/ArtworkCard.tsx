import { Bookmark, Eye } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { motion } from 'motion/react';
import type { ArtworkObject } from '../../lib/schema';
import { ArtworkImage } from './ui/ArtworkImage';
import { useCollection } from '../context/CollectionContext';
import { runViewTransition } from '../../lib/view-transition';
import { cn } from '../../lib/utils';
import { useLanguage } from '../context/LanguageContext';
import { getCollectionCopy } from '../../lib/copy-collection';
import { translateCulture, localizedTitle, translateEraSuffix } from '../../lib/i18n-data';
import { translateRegionLabel } from '../../lib/i18n';
import { COLLECTION_CARD_SIZES } from '../../lib/images';

interface ArtworkCardProps {
  artwork: ArtworkObject;
  onQuickView?: (artwork: ArtworkObject) => void;
  onCardOpen?: (artwork: ArtworkObject, trigger: HTMLAnchorElement) => void;
  shutterClosing?: boolean;
  shutterDelayMs?: number;
  priority?: boolean;
  /** `sizes` for the image: the card's real width per viewport. Defaults to the Collection grid. */
  sizes?: string;
  className?: string;
}

export function ArtworkCard({
  artwork,
  onQuickView,
  onCardOpen,
  shutterClosing = false,
  shutterDelayMs = 0,
  priority = false,
  sizes = COLLECTION_CARD_SIZES,
  className,
}: ArtworkCardProps) {
  const navigate = useNavigate();
  const { savedIds, toggleSave } = useCollection();
  const isSaved = savedIds.has(artwork.id);
  const { lang } = useLanguage();
  const copy = getCollectionCopy(lang).card;
  const title = localizedTitle(artwork, lang);
  const titleLang = title.spanishFallback ? 'es' : undefined;

  const handleOpenDetail = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (onCardOpen) {
      onCardOpen(artwork, e.currentTarget);
      return;
    }
    const cardEl = e.currentTarget.closest('article');
    const rect = cardEl?.getBoundingClientRect();
    runViewTransition(
      () => navigate(`/object/${encodeURIComponent(artwork.id)}`),
      'forward',
      {
        sourceArtworkId: artwork.id,
        sourceRect: rect
          ? { top: rect.top, left: rect.left, width: rect.width, height: rect.height }
          : undefined,
      }
    );
  };

  return (
    <article
      data-testid="artwork-card"
      data-object-id={artwork.id}
      className={cn(
        'card-surface card-surface-interactive group relative flex flex-col overflow-hidden',
        shutterClosing && 'shutter-card-closing',
        className
      )}
      style={
        shutterClosing
          ? ({ '--shutter-delay': `${shutterDelayMs}ms` } as React.CSSProperties)
          : undefined
      }
    >
      {/* 197 Shutter-wave closing curtain */}
      <div aria-hidden="true" className="shutter-card-overlay" />

      <div className="relative">
        <Link
          to={`/object/${encodeURIComponent(artwork.id)}`}
          data-collection-focus={onCardOpen ? `image:${artwork.id}` : undefined}
          onClick={handleOpenDetail}
          aria-label={copy.openRecord(title.text)}
          className="relative block focus-visible:z-[1] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[var(--color-canvas)] focus-visible:after:pointer-events-none focus-visible:after:absolute focus-visible:after:inset-0 focus-visible:after:rounded-[inherit] focus-visible:after:border-2 focus-visible:after:border-[var(--color-accent)] focus-visible:after:shadow-[inset_0_0_0_2px_var(--color-canvas)]"
        >
          <motion.div
            layoutId={`artwork-frame-${artwork.id}`}
            className="overflow-hidden"
          >
            <ArtworkImage
              src={artwork.image_thumb_400}
              fullSrc={artwork.image_full}
              fallbackSrc={artwork.image_fallback}
              fallbackLabel={title.text}
              sizesOverride={sizes}
              alt={copy.imageAlt(title.text, translateCulture(artwork.culture, lang), artwork.museum.name)}
              dominantTone={artwork.dominant_tone}
              variant="card"
              priority={priority}
              aspectClassName="aspect-[4/3]"
              imgClassName="transition-transform duration-500 ease-[var(--ease-magic)] group-hover:scale-[1.03]"
            />
          </motion.div>
        </Link>

        {/* Acciones: 44 px de toque en móvil (círculo visible de 36 px); la vista rápida solo desde sm, porque en móvil la tarjeta entera ya abre la ficha */}
        <div className="absolute top-0.5 right-0.5 z-10 flex items-center sm:top-2.5 sm:right-2.5 sm:gap-1.5">
          {onQuickView && (
            <button
              type="button"
              onClick={() => onQuickView(artwork)}
              aria-label={copy.quickView(title.text)}
              title={copy.quickViewTitle}
              className="pressable group/act hidden h-9 w-9 items-center justify-center rounded-full text-[var(--color-ink)] cursor-pointer sm:flex"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-canvas-elevated)]/92 shadow-sm backdrop-blur-xs group-hover/act:bg-[var(--color-canvas-elevated)]">
                <Eye className="h-4 w-4" aria-hidden="true" />
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() => toggleSave(artwork.id)}
            aria-label={
              isSaved
                ? copy.unsave(title.text)
                : copy.save(title.text)
            }
            aria-pressed={isSaved}
            title={isSaved ? copy.savedTitle : copy.saveTitle}
            className="pressable group/act flex h-11 w-11 items-center justify-center rounded-full cursor-pointer sm:h-9 sm:w-9"
          >
            <span
              className={cn(
                'flex h-9 w-9 items-center justify-center rounded-full shadow-sm backdrop-blur-xs',
                isSaved
                  ? 'bg-[var(--color-ink)] text-[var(--color-canvas)]'
                  : 'bg-[var(--color-canvas-elevated)]/92 text-[var(--color-ink)] group-hover/act:bg-[var(--color-canvas-elevated)]'
              )}
            >
              <Bookmark
                className={cn('h-4 w-4', isSaved && 'fill-current')}
                aria-hidden="true"
              />
            </span>
          </button>
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between p-3 sm:p-4">
        <div className="space-y-1.5">
          <div className="flex flex-col gap-0.5 font-mono text-[11px] text-[var(--color-muted)] sm:flex-row sm:items-center sm:justify-between sm:gap-2">
            <span className="truncate font-medium text-[var(--color-ink)]">
              {translateCulture(artwork.culture, lang)}
            </span>
            <span className="truncate tabular-nums sm:shrink-0">{translateEraSuffix(artwork.date_label, lang)}</span>
          </div>

          <h3 className="font-display text-base font-medium leading-snug text-[var(--color-ink)] line-clamp-3 sm:text-[17px] sm:line-clamp-2">
            <Link
              to={`/object/${encodeURIComponent(artwork.id)}`}
              data-collection-focus={onCardOpen ? `title:${artwork.id}` : undefined}
              onClick={handleOpenDetail}
              lang={titleLang}
              title={title.spanishFallback ? copy.spanishTitleMark : undefined}
              className="hover:underline"
            >
              {title.text}
            </Link>
          </h3>
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[var(--color-border)] pt-2 text-[11px] text-[var(--color-muted)] sm:mt-3 sm:pt-2.5">
          <span className="truncate">{artwork.museum.name}</span>
          <span className="hidden shrink-0 font-mono text-[10px] uppercase tracking-wider text-[var(--color-ink-secondary)] sm:inline">
            {translateRegionLabel(artwork.region, lang)}
          </span>
        </div>
      </div>
    </article>
  );
}
