import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { ArrowRight, LayoutGrid, MapPin, Search, Table2, X } from 'lucide-react';
import { ArtworkImage } from '../ui/ArtworkImage';
import { getChannelLabel, translateRegionLabel } from '../../../lib/i18n';
import { ALL_REGIONS, type ArtworkObject, type ArtworkRegion } from '../../../lib/schema';
import { cn } from '../../../lib/utils';
import { runViewTransition } from '../../../lib/view-transition';
import { useLanguage } from '../../context/LanguageContext';
import { filterMuseumArtworks, type MuseumMapGroup } from '../../routes/map-data';

const PAGE_BATCH = 24;

interface MuseumCatalogDrawerProps {
  museum: MuseumMapGroup | null;
  onClose: () => void;
}

/**
 * Wide side-sheet modal `<dialog>` displaying a single custodial museum's full catalog
 * with instant IME-safe search, region chips, Grid/Table toggle, and camera-preserving close.
 */
export function MuseumCatalogDrawer({ museum, onClose }: MuseumCatalogDrawerProps) {
  const navigate = useNavigate();
  const { lang, tr } = useLanguage();
  const uid = useId();
  const titleId = `${uid}-title`;
  const searchId = `${uid}-search`;
  const tableCaptionId = `${uid}-table-caption`;
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const [query, setQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState<ArtworkRegion | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [visibleCount, setVisibleCount] = useState(PAGE_BATCH);

  // Reset internal filter pagination only when switching to a different museum
  useEffect(() => {
    setQuery('');
    setRegionFilter(null);
    setVisibleCount(PAGE_BATCH);
  }, [museum?.id]);

  // Modal lifecycle via native showModal(), Escape handling, and Safari pointerdown/up closedby fallback
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (museum) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }

    const handleClose = () => {
      onCloseRef.current();
    };
    dialog.addEventListener('close', handleClose);

    let cleanupSafari: (() => void) | undefined;
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      const onPointerDown = (e: PointerEvent) => {
        pressedOutside = outside(e);
      };
      const onPointerUp = (e: PointerEvent) => {
        if (pressedOutside && outside(e)) {
          dialog.close();
        }
        pressedOutside = false;
      };
      dialog.addEventListener('pointerdown', onPointerDown);
      dialog.addEventListener('pointerup', onPointerUp);
      cleanupSafari = () => {
        dialog.removeEventListener('pointerdown', onPointerDown);
        dialog.removeEventListener('pointerup', onPointerUp);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      cleanupSafari?.();
    };
  }, [museum]);

  const filteredArtworks = useMemo(() => {
    if (!museum) return [];
    return filterMuseumArtworks(museum.artworks, query, regionFilter);
  }, [museum, query, regionFilter]);

  const visibleArtworks = useMemo(
    () => filteredArtworks.slice(0, visibleCount),
    [filteredArtworks, visibleCount]
  );

  const availableRegions = useMemo(() => {
    if (!museum) return [];
    const ordered: ArtworkRegion[] = [...ALL_REGIONS, 'Región por definir'];
    return ordered
      .map((reg) => ({ region: reg, count: museum.regionCounts[reg] ?? 0 }))
      .filter((entry) => entry.count > 0);
  }, [museum]);

  const openArtwork = (artwork: ArtworkObject) => {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.close();
    }
    onClose();
    runViewTransition(() => navigate(`/object/${encodeURIComponent(artwork.id)}`), 'forward');
  };

  const getArtworkTitle = (art: ArtworkObject) =>
    lang === 'en' && art.title_original_lang === 'en' && art.title_original
      ? art.title_original
      : art.title_es;

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, unknown>)}
      aria-labelledby={titleId}
      data-testid="museum-catalog-drawer"
      className="m-0 mt-auto ml-auto hidden open:flex h-[92dvh] max-h-[92dvh] w-full max-w-[min(100vw,860px)] flex-col overflow-hidden rounded-t-[16px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] p-0 text-[var(--color-ink)] shadow-[var(--shadow-overlay)] sm:mt-0 sm:h-dvh sm:max-h-dvh sm:rounded-none sm:border-l"
    >
      {museum && (
        <>
          {/* Header */}
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--color-border)] bg-[var(--color-surface)]/55 px-5 py-4 sm:px-6">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
                <span className="uppercase tracking-[0.12em] text-[var(--color-accent)]">
                  [ {tr.map.drawer.eyebrow} ]
                </span>
                <span className="rounded-[4px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-2 py-0.5 text-[var(--color-ink-secondary)]">
                  {getChannelLabel(museum.ingestionChannel, lang)}
                </span>
              </div>
              <h1
                id={titleId}
                className="font-display text-2xl font-medium text-[var(--color-ink)] sm:text-3xl"
              >
                {museum.name}
              </h1>
              <p className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs text-[var(--color-muted)]">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[var(--color-accent)]" aria-hidden="true" />
                  <span>{museum.locationLabel}</span>
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums font-semibold text-[var(--color-ink)]">
                  {filteredArtworks.length !== museum.count
                    ? `${filteredArtworks.length} / ${museum.count} ${tr.map.worksLabel}`
                    : `${museum.count} ${tr.map.worksLabel}`}
                </span>
              </p>
            </div>

            <button
              type="button"
              data-testid="museum-drawer-close-btn"
              onClick={() => dialogRef.current?.close()}
              aria-label={tr.map.drawer.closeAria}
              className="coarse-target inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] text-[var(--color-ink)] hover:bg-[var(--color-ink)] hover:text-[var(--color-canvas)] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </header>

          {/* Search + Region Filter + Grid/Table Switcher */}
          <div className="space-y-3 border-b border-[var(--color-border)] bg-[var(--color-canvas)] px-5 py-3.5 sm:px-6">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <search aria-label={tr.map.drawer.searchLabel} className="flex-1">
                <form onSubmit={(e) => e.preventDefault()} className="relative">
                  <label htmlFor={searchId} className="visually-hidden">
                    {tr.map.drawer.searchLabel}
                  </label>
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]"
                    aria-hidden="true"
                  />
                  <input
                    id={searchId}
                    data-testid="museum-drawer-search"
                    name="museumSearch"
                    type="search"
                    autoFocus
                    enterKeyHint="search"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setVisibleCount(PAGE_BATCH);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        // IME safety check + WebKit bug 165004 keyCode 229 fallback
                        if (e.nativeEvent.isComposing || e.keyCode === 229) {
                          return;
                        }
                      }
                    }}
                    placeholder={tr.map.drawer.searchPlaceholder}
                    className="h-10 w-full rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] pl-9 pr-3 text-base sm:text-xs text-[var(--color-ink)] focus:outline-none focus:border-[var(--color-ink)]"
                  />
                </form>
              </search>

              <div
                role="group"
                aria-label={`${tr.map.drawer.viewGrid} / ${tr.map.drawer.viewTable}`}
                className="inline-flex h-10 shrink-0 items-center rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-surface)] p-1 font-mono text-[11px]"
              >
                <button
                  type="button"
                  data-testid="museum-drawer-view-grid"
                  aria-pressed={viewMode === 'grid'}
                  onClick={() => setViewMode('grid')}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-[5px] px-2.5 py-1.5 cursor-pointer transition-colors',
                    viewMode === 'grid'
                      ? 'bg-[var(--color-ink)] text-[var(--color-canvas)] font-medium'
                      : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
                  )}
                >
                  <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tr.map.drawer.viewGrid}</span>
                </button>
                <button
                  type="button"
                  data-testid="museum-drawer-view-table"
                  aria-pressed={viewMode === 'table'}
                  onClick={() => setViewMode('table')}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-[5px] px-2.5 py-1.5 cursor-pointer transition-colors',
                    viewMode === 'table'
                      ? 'bg-[var(--color-ink)] text-[var(--color-canvas)] font-medium'
                      : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
                  )}
                >
                  <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tr.map.drawer.viewTable}</span>
                </button>
              </div>
            </div>

            {availableRegions.length > 1 && (
              <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                <button
                  type="button"
                  aria-pressed={regionFilter === null}
                  onClick={() => {
                    setRegionFilter(null);
                    setVisibleCount(PAGE_BATCH);
                  }}
                  className={cn(
                    'rounded-[5px] border px-2.5 py-1 cursor-pointer',
                    regionFilter === null
                      ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-canvas)]'
                      : 'border-[var(--color-border)] bg-[var(--color-surface)]/50 text-[var(--color-ink-secondary)] hover:border-[var(--color-ink)]'
                  )}
                >
                  {tr.map.drawer.allRegionsChip} ({museum.count})
                </button>
                {availableRegions.map(({ region, count }) => {
                  const active = regionFilter === region;
                  return (
                    <button
                      key={region}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setRegionFilter(active ? null : region);
                        setVisibleCount(PAGE_BATCH);
                      }}
                      className={cn(
                        'rounded-[5px] border px-2.5 py-1 cursor-pointer tabular-nums',
                        active
                          ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-canvas)]'
                          : 'border-[var(--color-border)] bg-[var(--color-surface)]/50 text-[var(--color-ink-secondary)] hover:border-[var(--color-ink)]'
                      )}
                    >
                      {translateRegionLabel(region, lang)} ({count})
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6 space-y-4">
            {filteredArtworks.length === 0 ? (
              <div className="rounded-[10px] border border-[var(--color-border)] bg-[var(--color-canvas)] p-8 text-center space-y-2">
                <p className="font-display text-xl font-medium text-[var(--color-ink)]">
                  {tr.map.drawer.emptyTitle}
                </p>
                <p className="text-xs text-[var(--color-muted)]">{tr.map.drawer.emptyHint}</p>
              </div>
            ) : viewMode === 'grid' ? (
              <div
                data-testid="museum-drawer-grid"
                className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3"
              >
                {visibleArtworks.map((art, idx) => {
                  const displayTitle = getArtworkTitle(art);
                  return (
                    <article
                      key={art.id}
                      data-testid="museum-drawer-card"
                      className={cn(
                        'card-surface overflow-hidden flex flex-col justify-between',
                        idx >= 8 && 'deferred-section'
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => openArtwork(art)}
                        className="group block w-full text-left cursor-pointer"
                      >
                        <ArtworkImage
                          src={art.image_thumb_400}
                          fullSrc={art.image_full}
                          fallbackSrc={art.image_fallback}
                          alt={displayTitle}
                          dominantTone={art.dominant_tone}
                          variant="card"
                          aspectClassName="aspect-[4/3]"
                          imgClassName="transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                        <div className="p-3 space-y-1">
                          <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-[var(--color-muted)]">
                            <span className="truncate">{art.culture}</span>
                            <span className="shrink-0 tabular-nums">{art.inventory_number}</span>
                          </div>
                          <h2 className="font-display text-sm font-medium leading-snug text-[var(--color-ink)] line-clamp-2 group-hover:text-[var(--color-accent)]">
                            {displayTitle}
                          </h2>
                          <p className="font-mono text-[10px] text-[var(--color-muted)] truncate">
                            {translateRegionLabel(art.region, lang)} · {art.date_label}
                          </p>
                        </div>
                      </button>
                      <div className="border-t border-[var(--color-border)] px-3 py-2 flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() => openArtwork(art)}
                          className="font-mono text-[10px] font-medium text-[var(--color-accent)] hover:underline cursor-pointer"
                        >
                          {tr.map.drawer.openFicha}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div
                tabIndex={0}
                role="region"
                aria-labelledby={tableCaptionId}
                data-testid="museum-drawer-table-region"
                className="table-wrapper max-h-[60vh] rounded-[8px] border border-[var(--color-border)] bg-[var(--color-canvas)]"
              >
                <table className="responsive-data-table w-full text-left text-xs">
                  <caption id={tableCaptionId} className="sr-only">
                    {tr.map.drawer.tableCaption}
                  </caption>
                  <thead className="sticky top-0 z-10 border-b border-[var(--color-border-strong)] bg-[var(--color-surface)] font-mono text-[10px] uppercase tracking-wider text-[var(--color-muted)]">
                    <tr>
                      <th scope="col" className="px-3 py-2.5">{tr.map.drawer.colTitle}</th>
                      <th scope="col" className="px-3 py-2.5">{tr.map.drawer.colCulture}</th>
                      <th scope="col" className="px-3 py-2.5">{tr.map.drawer.colRegion}</th>
                      <th scope="col" className="px-3 py-2.5">{tr.map.drawer.colDate}</th>
                      <th scope="col" className="px-3 py-2.5">{tr.map.drawer.colMaterial}</th>
                      <th scope="col" className="px-3 py-2.5">{tr.map.drawer.colInventory}</th>
                      <th scope="col" className="px-3 py-2.5 text-right">{tr.map.drawer.colAction}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)]">
                    {visibleArtworks.map((art) => {
                      const displayTitle = getArtworkTitle(art);
                      return (
                        <tr
                          key={art.id}
                          className="hover:bg-[var(--color-surface)]/45 transition-colors"
                        >
                          <th
                            scope="row"
                            className="px-3 py-2.5 font-display text-sm font-medium text-[var(--color-ink)]"
                          >
                            <button
                              type="button"
                              onClick={() => openArtwork(art)}
                              className="text-left hover:text-[var(--color-accent)] hover:underline cursor-pointer"
                            >
                              {displayTitle}
                            </button>
                          </th>
                          <td data-label={tr.map.drawer.colCulture} className="px-3 py-2.5 text-[var(--color-ink-secondary)]">
                            {art.culture}
                          </td>
                          <td data-label={tr.map.drawer.colRegion} className="px-3 py-2.5 font-mono text-[11px] text-[var(--color-muted)]">
                            {translateRegionLabel(art.region, lang)}
                          </td>
                          <td data-label={tr.map.drawer.colDate} className="px-3 py-2.5 font-mono text-[11px] text-[var(--color-muted)]">
                            {art.date_label}
                          </td>
                          <td data-label={tr.map.drawer.colMaterial} className="px-3 py-2.5 text-[var(--color-ink-secondary)]">
                            {art.material}
                          </td>
                          <td data-label={tr.map.drawer.colInventory} className="px-3 py-2.5 font-mono text-[11px] tabular-nums text-[var(--color-muted)]">
                            {art.inventory_number}
                          </td>
                          <td data-label={tr.map.drawer.colAction} className="px-3 py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => openArtwork(art)}
                              aria-label={`${tr.map.drawer.openFicha} ${displayTitle}`}
                              className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-[var(--color-accent)] hover:underline cursor-pointer"
                            >
                              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination Footer */}
            {filteredArtworks.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border)] pt-3 font-mono text-[11px] text-[var(--color-muted)]">
                <span className="tabular-nums">
                  {tr.map.drawer.showingPrefix} {visibleArtworks.length} {tr.map.drawer.ofLabel}{' '}
                  {filteredArtworks.length}
                </span>
                {filteredArtworks.length > visibleCount && (
                  <button
                    type="button"
                    data-testid="museum-drawer-load-more"
                    onClick={() => setVisibleCount((c) => c + PAGE_BATCH)}
                    className="btn-journey-accent coarse-target inline-flex h-9 items-center rounded-[7px] px-4 text-xs font-medium cursor-pointer"
                  >
                    {tr.map.drawer.showMore} ({filteredArtworks.length - visibleCount})
                  </button>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </dialog>
  );
}
