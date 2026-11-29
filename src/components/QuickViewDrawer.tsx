import { useNavigate } from 'react-router';
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from '@ui-sdk/react/drawer';
import { ArrowRight, Bookmark, ExternalLink, X } from 'lucide-react';
import type { ArtworkObject } from '../../lib/schema';
import { useCollection } from '../context/CollectionContext';
import { runViewTransition } from '../../lib/view-transition';
import { ArtworkImage } from './ui/ArtworkImage';
import { Button } from './ui/Button';
import { useLanguage } from '../context/LanguageContext';
import { safeExternalUrl } from '../../lib/url-safety';
import { getCollectionCopy, inventoryTagLang } from '../../lib/copy-collection';
import { translateCulture,
  descriptionLangNote,
  localizedTitle,
  translateEraSuffix,
  translateMaterial,
  translatePlace,
} from '../../lib/i18n-data';
import { translateRegionLabel } from '../../lib/i18n';

interface QuickViewDrawerProps {
  artwork: ArtworkObject | null;
  onClose: () => void;
  onOpenDetail?: (artwork: ArtworkObject) => void;
}

/**
 * Quick-view drawer (adidas pattern) built on @ui-sdk/react/drawer.
 * Displays the complete piece with object-contain framing without leaving the
 * grid; Escape closes the sheet and UI SDK restores focus to the trigger.
 */
export function QuickViewDrawer({ artwork, onClose, onOpenDetail }: QuickViewDrawerProps) {
  const navigate = useNavigate();
  const { isSaved, toggleSave } = useCollection();
  const { lang } = useLanguage();
  const copy = getCollectionCopy(lang).drawer;
  const title = artwork ? localizedTitle(artwork, lang) : null;
  const descNote = descriptionLangNote(lang);

  const saved = artwork ? isSaved(artwork.id) : false;

  const openFullExpediente = () => {
    if (!artwork) return;
    onClose();
    if (onOpenDetail) {
      onOpenDetail(artwork);
      return;
    }
    const id = artwork.id;
    runViewTransition(() => navigate(`/object/${id}`), 'forward', { sourceArtworkId: id });
  };

  return (
    <Drawer
      open={Boolean(artwork)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      side="right"
    >
      <DrawerBackdrop className="fixed inset-0 z-50 bg-[var(--color-ink)]/45 backdrop-blur-[2px]" />
      <DrawerContent className="fixed inset-y-0 right-0 z-50 flex w-[min(94vw,460px)] flex-col border-l border-[var(--color-border-strong)] bg-[var(--color-canvas)] shadow-[var(--shadow-overlay)] outline-none">
        {artwork && (
          <>
            <div className="flex items-start justify-between gap-4 border-b border-[var(--color-border)] px-6 py-4">
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-medium text-[var(--color-primary)]">
                  {artwork.museum.name} · {inventoryTagLang(artwork, lang)}
                </p>
                <DrawerTitle className="font-display text-xl font-semibold leading-snug text-[var(--color-ink)]">
                  {title?.text}
                </DrawerTitle>
                <DrawerDescription className="text-xs text-[var(--color-muted)]">
                  {title?.spanishFallback ? `${copy.spanishTitleMark}. ` : ''}
                  {copy.originalTitle(artwork.title_original_lang.toUpperCase(), artwork.title_original)}
                </DrawerDescription>
              </div>
              <DrawerClose
                aria-label={copy.closeAria}
                className="pressable inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-[var(--color-border)] bg-[var(--color-canvas-elevated)] text-[var(--color-ink)] hover:bg-[var(--color-surface)] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </DrawerClose>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {/* Full piece visible with object-contain on neutral archival paper */}
              <ArtworkImage
                src={artwork.image_thumb_400}
                fullSrc={artwork.image_full}
                fallbackSrc={artwork.image_fallback}
                alt={getCollectionCopy(lang).card.imageAlt(title?.text ?? artwork.title_es, translateCulture(artwork.culture, lang), artwork.museum.name)}
                dominantTone={artwork.dominant_tone}
                variant="detail"
                className="h-72 w-full rounded-[12px] p-3"
                imgClassName="object-contain"
              />

              <p className="text-sm leading-relaxed text-[var(--color-ink-secondary)]">
                {artwork.description_es}
              </p>
              {descNote && (
                <p lang="en" className="-mt-3 text-xs italic text-[var(--color-muted)]">
                  {descNote}
                </p>
              )}

              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-[var(--color-border)] pt-4 text-sm">
                <div>
                  <dt className="text-xs text-[var(--color-muted)]">{copy.culture}</dt>
                  <dd className="font-medium text-[var(--color-ink)]">{translateCulture(artwork.culture, lang)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--color-muted)]">{copy.dating}</dt>
                  <dd className="tabular-nums font-medium text-[var(--color-ink)]">
                    {translateEraSuffix(artwork.date_label, lang)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--color-muted)]">{copy.origin}</dt>
                  <dd className="font-medium text-[var(--color-ink)]">
                    {translatePlace(artwork.place_of_origin, lang)} ({translateRegionLabel(artwork.region, lang)})
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--color-muted)]">{copy.materialDims}</dt>
                  <dd className="font-medium text-[var(--color-ink)]">
                    {translateMaterial(artwork.material, lang)} · {artwork.dimensions}
                  </dd>
                </div>
              </dl>

              {(() => {
                const safeSourceUrl = safeExternalUrl(artwork.source_url);
                if (!safeSourceUrl) return null;
                return (
                  <a
                    href={safeSourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-primary)] hover:underline"
                  >
                    <span>{copy.permanentRecord}</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                );
              })()}
            </div>

            <div className="flex items-center gap-3 border-t border-[var(--color-border)] bg-[var(--color-canvas-elevated)] px-6 py-4">
              <Button
                variant={saved ? 'secondary' : 'outline'}
                onClick={() => toggleSave(artwork.id)}
                className="flex-1"
              >
                <Bookmark className={saved ? 'h-4 w-4 fill-current' : 'h-4 w-4'} aria-hidden="true" />
                <span>{saved ? copy.saved : copy.save}</span>
              </Button>
              <Button variant="primary" onClick={openFullExpediente} className="flex-1">
                <span>{copy.openRecord}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </>
        )}
      </DrawerContent>
    </Drawer>
  );
}
