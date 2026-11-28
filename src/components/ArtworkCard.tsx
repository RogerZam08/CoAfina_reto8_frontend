import { Bookmark, Eye } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { motion } from 'motion/react';
import type { ArtworkObject } from '../../lib/schema';
import { ArtworkImage } from './ui/ArtworkImage';
import { useCollection } from '../context/CollectionContext';
import { runViewTransition } from '../../lib/view-transition';
import { cn } from '../../lib/utils';

interface ArtworkCardProps {
  artwork: ArtworkObject;
  onQuickView?: (artwork: ArtworkObject) => void;
  onCardOpen?: (artwork: ArtworkObject, cardEl: HTMLElement | null) => void;
  shutterClosing?: boolean;
  shutterDelayMs?: number;
  hideCaption?: boolean;
  priority?: boolean;
  className?: string;
}

export function ArtworkCard({
  artwork,
  onQuickView,
  onCardOpen,
  shutterClosing = false,
  shutterDelayMs = 0,
  hideCaption = false,
  priority = false,
  className,
}: ArtworkCardProps) {
  const navigate = useNavigate();
  const { savedIds, toggleSave } = useCollection();
  const isSaved = savedIds.has(artwork.id);

  const handleOpenDetail = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const cardEl = e.currentTarget.closest('article') as HTMLElement | null;
    if (onCardOpen) {
      onCardOpen(artwork, cardEl);
      return;
    }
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
          onClick={handleOpenDetail}
          aria-label={`Abrir ficha de ${artwork.title_es}`}
          className="block focus-visible:outline-none"
        >
          <motion.div
            layoutId={`artwork-frame-${artwork.id}`}
            className="overflow-hidden"
          >
            <ArtworkImage
              src={artwork.image_thumb_400}
              fullSrc={artwork.image_full}
              fallbackSrc={artwork.image_fallback}
              alt={`${artwork.title_es} — ${artwork.culture}, ${artwork.museum.name}`}
              dominantTone={artwork.dominant_tone}
              variant="card"
              priority={priority}
              aspectClassName="aspect-[4/3]"
              imgClassName="transition-transform duration-500 ease-[var(--ease-magic)] group-hover:scale-[1.03]"
            />
          </motion.div>
        </Link>

        {/* Subtle museum action overlays */}
        <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1.5">
          {onQuickView && (
            <button
              type="button"
              onClick={() => onQuickView(artwork)}
              aria-label={`Vista rápida de ${artwork.title_es}`}
              title="Vista rápida"
              className="pressable flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-canvas-elevated)]/92 text-[var(--color-ink)] shadow-sm backdrop-blur-xs hover:bg-[var(--color-canvas-elevated)] cursor-pointer"
            >
              <Eye className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={() => toggleSave(artwork.id)}
            aria-label={
              isSaved
                ? `Quitar ${artwork.title_es} de guardados`
                : `Guardar ${artwork.title_es}`
            }
            aria-pressed={isSaved}
            title={isSaved ? 'Guardada' : 'Guardar obra'}
            className={cn(
              'pressable flex h-9 w-9 items-center justify-center rounded-full shadow-sm backdrop-blur-xs cursor-pointer',
              isSaved
                ? 'bg-[var(--color-ink)] text-[var(--color-canvas)]'
                : 'bg-[var(--color-canvas-elevated)]/92 text-[var(--color-ink)] hover:bg-[var(--color-canvas-elevated)]'
            )}
          >
            <Bookmark
              className={cn('h-4 w-4', isSaved && 'fill-current')}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Archival card caption (can fade in 0.9s after diamond-gather flight) */}
      <div
        className={cn(
          'flex flex-1 flex-col justify-between p-4 transition-opacity duration-500',
          hideCaption ? 'opacity-0' : 'opacity-100'
        )}
      >
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[var(--color-muted)]">
            <span className="truncate font-medium text-[var(--color-ink)]">
              {artwork.culture}
            </span>
            <span className="shrink-0 tabular-nums">{artwork.date_label}</span>
          </div>

          <h3 className="font-display text-[17px] font-medium leading-snug text-[var(--color-ink)] line-clamp-2">
            <Link
              to={`/object/${encodeURIComponent(artwork.id)}`}
              onClick={handleOpenDetail}
              className="hover:underline"
            >
              {artwork.title_es}
            </Link>
          </h3>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--color-border)] pt-2.5 text-[11px] text-[var(--color-muted)]">
          <span className="truncate">{artwork.museum.name}</span>
          <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-[var(--color-ink-secondary)]">
            {artwork.region}
          </span>
        </div>
      </div>
    </article>
  );
}
