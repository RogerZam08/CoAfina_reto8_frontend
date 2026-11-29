import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { useReducedMotion } from 'motion/react';
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from '@ui-sdk/react/popover';
import {
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  Copy,
  Plus,
  Search,
  Share2,
  X,
} from 'lucide-react';
import { useCollection } from '../context/CollectionContext';
import {
  extractFacets,
  filterAndPaginateCollection,
  getMaterialCategory,
} from '../../lib/collection';
import { ERAS } from '../../lib/dates';
import {
  decodeGalleryShareParam,
  encodeGalleryShareParam,
  loadCustomGalleries,
  saveCustomGallery,
  type CustomGallery,
} from '../../lib/explorer-game';
import { runViewTransition } from '../../lib/view-transition';
import {
  type ArtworkObject,
  type CollectionFilters,
  type EraBucketId,
  type MuseumId,
  type RegionName,
  type SortOption,
} from '../../lib/schema';
import {
  CollectionViewStage,
  type CollectionViewMode,
} from '../components/collection/CollectionViews';
import { QuickViewDrawer } from '../components/QuickViewDrawer';
import { cn } from '../../lib/utils';
import { useLanguage } from '../context/LanguageContext';
import { getCollectionCopy } from '../../lib/copy-collection';
import {
  translateCulture,
  localizedEra,
  localizedTitle,
} from '../../lib/i18n-data';
import { translateMaterialCategory, translateRegionLabel } from '../../lib/i18n';

const SHUTTER_NAVIGATION_DELAY_MS = 140;

export function CollectionPage() {
  const navigate = useNavigate();
  const { key: collectionKey } = useLocation();
  const prefersReduced = Boolean(useReducedMotion());
  const [searchParams, setSearchParams] = useSearchParams();
  const { objects, savedIds, loading } = useCollection();
  const { lang } = useLanguage();
  const copy = getCollectionCopy(lang).page;

  const requestedView = searchParams.get('view');
  const viewMode: CollectionViewMode = requestedView === 'listado' || requestedView === 'galeria'
    ? requestedView
    : 'grilla';
  const [quickViewItem, setQuickViewItem] = useState<ArtworkObject | null>(null);

  // Signature Gesture 2 (197 + AUGE): Shutter-wave card -> detail closing state
  const [shutterState, setShutterState] = useState<{
    active: boolean;
    delaysById: Record<string, number>;
  }>({ active: false, delaysById: {} });

  // UNESCO "Crea tu propia galería" modal + saved galleries
  const [createGalleryOpen, setCreateGalleryOpen] = useState(
    searchParams.get('create') === '1'
  );
  const [newGalleryName, setNewGalleryName] = useState('');
  const [customGalleries, setCustomGalleries] = useState<CustomGallery[]>(() =>
    loadCustomGalleries()
  );
  const [copiedShareUrl, setCopiedShareUrl] = useState<string | null>(null);

  const gridRef = useRef<HTMLDivElement | null>(null);
  const shutterTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(shutterTimer.current), []);

  const sharedGallery = useMemo(
    () => decodeGalleryShareParam(searchParams.get('gallery')),
    [searchParams]
  );

  const filters: CollectionFilters = useMemo(
    () => ({
      query: searchParams.get('q') ?? '',
      region: (searchParams.get('region') as RegionName | null) || null,
      culture: searchParams.get('culture') || null,
      material: searchParams.get('material') || null,
      era: (searchParams.get('era') as EraBucketId | null) || null,
      museum: (searchParams.get('museum') as MuseumId | null) || null,
      onlyWithPhoto: searchParams.get('photo') === '1',
      tab: (searchParams.get('tab') as CollectionFilters['tab']) ?? 'all',
      sort: (searchParams.get('sort') as SortOption) ?? 'recent',
      page: Math.max(1, Number(searchParams.get('page') ?? '1') || 1),
    }),
    [searchParams]
  );

  const updateParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (!value) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    if (key !== 'page') next.delete('page');
    if (key !== 'gallery') next.delete('gallery');
    next.delete('slide');
    setSearchParams(next, { replace: true });
  };

  const setViewMode = (mode: CollectionViewMode) => {
    if (mode === viewMode) return;
    const next = new URLSearchParams(searchParams);
    if (mode === 'grilla') next.delete('view');
    else next.set('view', mode);
    next.delete('slide');
    setSearchParams(next, { replace: true });
  };

  const clearAllFilters = () => {
    const next = new URLSearchParams();
    if (viewMode !== 'grilla') next.set('view', viewMode);
    setSearchParams(next, { replace: true });
  };

  // Prägen stepped filter live counts: Step 1 Region -> Step 2 Culture -> Step 3 Material
  const facets = useMemo(() => extractFacets(objects), [objects]);
  const step1RegionCounts = facets.regions;

  const step2Pool = useMemo(
    () => (filters.region ? objects.filter((o) => o.region === filters.region) : objects),
    [objects, filters.region]
  );

  const step2Cultures = useMemo(() => extractFacets(step2Pool).cultures, [step2Pool]);

  const step3Pool = useMemo(
    () =>
      filters.culture
        ? step2Pool.filter((o) => o.culture === filters.culture)
        : step2Pool,
    [step2Pool, filters.culture]
  );

  const step3Materials = useMemo(() => {
    const counts = new Map<string, number>();
    for (const o of step3Pool) {
      const cat = getMaterialCategory(o.material);
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }
    return [...counts.entries()]
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => b.count - a.count);
  }, [step3Pool]);

  const result = useMemo(() => {
    if (sharedGallery) {
      const idSet = new Set(sharedGallery.objectIds);
      const matched = objects.filter((o) => idSet.has(o.id));
      return {
        items: matched,
        totalFiltered: matched.length,
        totalPages: 1,
        currentPage: 1,
        tabCounts: {
          all: matched.length,
          saved: matched.filter((o) => savedIds.has(o.id)).length,
          featured: matched.filter((o) => o.featured).length,
        },
      };
    }
    return filterAndPaginateCollection(objects, filters, savedIds);
  }, [objects, filters, savedIds, sharedGallery]);

  const requestedSlide = Number(searchParams.get('slide'));
  const gallerySlideIdx = Number.isSafeInteger(requestedSlide) && requestedSlide >= 1 &&
    requestedSlide <= result.items.length ? requestedSlide - 1 : 0;

  const setGallerySlideIdx = (index: number) => {
    const next = new URLSearchParams(searchParams);
    if (index === 0) next.delete('slide');
    else next.set('slide', String(index + 1));
    setSearchParams(next, { replace: true });
  };

  const openArtwork = (artworkId: string, focusTarget: string, sourceRect?: DOMRect) => {
    runViewTransition(
      () => navigate(`/object/${encodeURIComponent(artworkId)}`, {
        state: { fromCollection: { key: collectionKey, focusTarget } },
      }),
      'forward',
      { sourceArtworkId: artworkId, sourceRect }
    );
  };

  // Signature Gesture 2 (197 + AUGE): Shutter-wave radiating from clicked card
  const handleCardOpenWithShutter = (artwork: ArtworkObject, trigger: HTMLAnchorElement) => {
    if (shutterTimer.current !== undefined) return;
    const focusTarget = trigger.dataset.collectionFocus ?? `image:${artwork.id}`;
    const clickedEl = trigger.closest('article');
    if (prefersReduced || !gridRef.current || !clickedEl) {
      openArtwork(artwork.id, focusTarget);
      return;
    }

    const clickedRect = clickedEl.getBoundingClientRect();
    const cx = clickedRect.left + clickedRect.width / 2;
    const cy = clickedRect.top + clickedRect.height / 2;

    const cards = Array.from(
      gridRef.current.querySelectorAll<HTMLElement>('[data-testid="artwork-card"]')
    );
    const distances = cards.map((el) => {
      const r = el.getBoundingClientRect();
      const dx = r.left + r.width / 2 - cx;
      const dy = r.top + r.height / 2 - cy;
      return { id: el.dataset.objectId ?? '', dist: Math.hypot(dx, dy) };
    });

    const maxDist = Math.max(1, ...distances.map((d) => d.dist));
    const delaysById: Record<string, number> = {};
    for (const d of distances) {
      delaysById[d.id] =
        d.id === artwork.id ? 45 : Math.round((d.dist / maxDist) * 35);
    }

    setShutterState({ active: true, delaysById });
    const sourceUrl = window.location.href;

    shutterTimer.current = window.setTimeout(() => {
      shutterTimer.current = undefined;
      setShutterState({ active: false, delaysById: {} });
      if (window.location.href !== sourceUrl) return;
      openArtwork(artwork.id, focusTarget, clickedRect);
    }, SHUTTER_NAVIGATION_DELAY_MS);
  };

  // UNESCO "Crea tu propia galería" save & share
  const handleCreateGallery = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newGalleryName.trim();
    if (!name || result.items.length === 0) return;

    const gallery: CustomGallery = {
      id: `gal-${Date.now()}`,
      name,
      createdAt: new Date().toISOString(),
      filters: {
        region: filters.region || undefined,
        culture: filters.culture || undefined,
        material: filters.material || undefined,
        museum: filters.museum || undefined,
        era: filters.era || undefined,
      },
      objectIds: result.items.map((o) => o.id),
    };

    const nextList = saveCustomGallery(gallery);
    setCustomGalleries(nextList);
    setNewGalleryName('');
    setCreateGalleryOpen(false);

    const encoded = encodeGalleryShareParam(gallery);
    const nextParams = new URLSearchParams();
    nextParams.set('gallery', encoded);
    if (viewMode !== 'grilla') nextParams.set('view', viewMode);
    setSearchParams(nextParams, { replace: true });
  };

  const copyGalleryUrl = (gallery: Pick<CustomGallery, 'name' | 'objectIds'>) => {
    const encoded = encodeGalleryShareParam(gallery);
    const url = `${window.location.origin}/collection?gallery=${encodeURIComponent(encoded)}`;
    navigator.clipboard?.writeText(url).catch(() => undefined);
    setCopiedShareUrl(url);
    window.setTimeout(() => setCopiedShareUrl(null), 2600);
  };

  const selectedMuseum = facets.museums.find((museum) => museum.id === filters.museum);
  const selectedEra = ERAS.find((era) => era.id === filters.era);
  const activeFilters = [
    filters.region ? translateRegionLabel(filters.region, lang) : filters.region,
    filters.culture,
    filters.material ? translateMaterialCategory(filters.material, lang) : filters.material,
    selectedEra ? localizedEra(selectedEra, lang).label : undefined,
    selectedMuseum?.name ?? filters.museum,
    filters.onlyWithPhoto && copy.withPhoto,
    filters.tab === 'saved' && copy.saved,
    filters.tab === 'featured' && copy.featured,
  ].filter(Boolean);

  const totalLabel =
    result.totalFiltered === objects.length
      ? copy.worksCount(objects.length)
      : copy.worksFiltered(result.totalFiltered, objects.length);

  return (
    <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8 space-y-4">
      <header className="border-b border-[var(--color-border)] pb-3">
        <div className="space-y-1.5">
          {sharedGallery && (
            <p className="font-mono-label text-[var(--color-muted)]">
              {copy.sharedEyebrow(result.totalFiltered)}
            </p>
          )}
          <h1 className="type-section text-[var(--color-ink)]">
            {sharedGallery ? sharedGallery.name : copy.title}
          </h1>
        </div>
      </header>

      <section
        aria-label={copy.toolbarLabel}
        data-testid="collection-toolbar"
        className="space-y-3"
      >
        <div className="flex items-center gap-2">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">{copy.searchLabel}</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]" aria-hidden="true" />
            <input
              type="search"
              value={filters.query}
              onChange={(e) => updateParam('q', e.target.value || null)}
              placeholder={copy.searchPlaceholder}
              className="h-11 w-full rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] pl-9 pr-2 text-base text-[var(--color-ink)] sm:text-sm"
            />
          </label>
          <Popover>
            <PopoverTrigger className="pressable inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] px-3 text-sm font-medium hover:border-[var(--color-ink)] cursor-pointer">
              {copy.filterButton(activeFilters.length)}
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            </PopoverTrigger>
            <PopoverContent
              align="end"
              sideOffset={8}
              collisionPadding={16}
              initialFocus="[data-collection-filter-close]"
              className="card-surface z-50 w-[min(54rem,calc(100vw-2rem))] max-h-[var(--available-height)] overflow-y-auto overscroll-contain p-4 text-[var(--color-ink)]"
            >
              <div className="mb-4 flex items-center justify-between gap-3 border-b border-[var(--color-border)] pb-2">
                <PopoverTitle className="font-display text-2xl font-medium">{copy.filtersTitle}</PopoverTitle>
                <PopoverClose
                  aria-label={copy.closeFilters}
                  data-collection-filter-close
                  className="pressable flex h-11 w-11 shrink-0 items-center justify-center rounded-[6px] hover:bg-[var(--color-surface)] cursor-pointer"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </PopoverClose>
              </div>
              <section
                aria-label={copy.filterStrip}
                data-testid="stepped-filter-strip"
                className="space-y-4"
              >
                <div className="grid gap-4 lg:grid-cols-3">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] font-semibold text-[var(--color-ink)]">
                        {copy.stepRegion}
                      </span>
                      {filters.region && (
                        <button
                          type="button"
                          onClick={() => {
                            const next = new URLSearchParams(searchParams);
                            next.delete('region');
                            next.delete('culture');
                            next.delete('page');
                            next.delete('slide');
                            next.delete('gallery');
                            setSearchParams(next, { replace: true });
                          }}
                          className="font-mono text-[10px] text-[var(--color-muted)] hover:underline cursor-pointer"
                        >
                          {copy.clear}
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {step1RegionCounts.map(({ value, count }) => {
                        const active = filters.region === value;
                        return (
                          <button
                            key={value}
                            type="button"
                            onClick={() => {
                              const next = new URLSearchParams(searchParams);
                              if (active) {
                                next.delete('region');
                              } else {
                                next.set('region', value);
                              }
                              next.delete('culture');
                              next.delete('page');
                              next.delete('slide');
                              next.delete('gallery');
                              setSearchParams(next, { replace: true });
                            }}
                            aria-pressed={active}
                            className={cn(
                              'pressable rounded-[6px] border px-2.5 py-1 font-mono text-[11px] cursor-pointer',
                              active
                                ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-canvas)]'
                                : 'border-[var(--color-border)] bg-[var(--color-canvas)] text-[var(--color-ink-secondary)] hover:border-[var(--color-ink)]'
                            )}
                          >
                            {translateRegionLabel(value, lang)} <span className="opacity-70 tabular-nums">({count})</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2 border-t border-[var(--color-border)] pt-3 lg:border-t-0 lg:border-l lg:pl-4 lg:pt-0">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] font-semibold text-[var(--color-ink)]">
                        {copy.stepCulture}
                      </span>
                      {filters.culture && (
                        <button
                          type="button"
                          onClick={() => updateParam('culture', null)}
                          className="font-mono text-[10px] text-[var(--color-muted)] hover:underline cursor-pointer"
                        >
                          {copy.clear}
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {step2Cultures.slice(0, 8).map(({ value, count }) => {
                        const active = filters.culture === value;
                        return (
                          <button
                            key={value}
                            type="button"
                            onClick={() => updateParam('culture', active ? null : value)}
                            aria-pressed={active}
                            className={cn(
                              'pressable rounded-[6px] border px-2.5 py-1 font-mono text-[11px] cursor-pointer',
                              active
                                ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-canvas)]'
                                : 'border-[var(--color-border)] bg-[var(--color-canvas)] text-[var(--color-ink-secondary)] hover:border-[var(--color-ink)]'
                            )}
                          >
                            {value} <span className="opacity-70 tabular-nums">({count})</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2 border-t border-[var(--color-border)] pt-3 lg:border-t-0 lg:border-l lg:pl-4 lg:pt-0">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] font-semibold text-[var(--color-ink)]">
                        {copy.stepMaterial}
                      </span>
                      {filters.material && (
                        <button
                          type="button"
                          onClick={() => updateParam('material', null)}
                          className="font-mono text-[10px] text-[var(--color-muted)] hover:underline cursor-pointer"
                        >
                          {copy.clear}
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {step3Materials.map(({ value, count }) => {
                        const active = (filters.material ?? '').split(',').includes(value);
                        return (
                          <button
                            key={value}
                            type="button"
                            onClick={() => updateParam('material', active ? null : value)}
                            aria-pressed={active}
                            className={cn(
                              'pressable rounded-[6px] border px-2.5 py-1 font-mono text-[11px] cursor-pointer',
                              active
                                ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-canvas)]'
                                : 'border-[var(--color-border)] bg-[var(--color-canvas)] text-[var(--color-ink-secondary)] hover:border-[var(--color-ink)]'
                            )}
                          >
                            {translateMaterialCategory(value, lang)} <span className="opacity-70 tabular-nums">({count})</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border)] pt-3 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={copy.filterByMuseum}
                      value={filters.museum ?? ''}
                      onChange={(e) => updateParam('museum', e.target.value || null)}
                      className="h-9 rounded-[6px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-2.5 font-mono text-[11px] text-[var(--color-ink)]"
                    >
                      <option value="">{copy.allMuseums}</option>
                      {facets.museums.map(m => <option key={m.id} value={m.id}>{m.name} ({m.count})</option>)}
                    </select>

                    <button
                      type="button"
                      onClick={() => updateParam('tab', filters.tab === 'saved' ? null : 'saved')}
                      aria-pressed={filters.tab === 'saved'}
                      className={cn(
                        'pressable inline-flex h-9 items-center gap-1.5 rounded-[6px] border px-2.5 font-mono text-[11px] cursor-pointer',
                        filters.tab === 'saved'
                          ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-canvas)]'
                          : 'border-[var(--color-border)] bg-[var(--color-canvas)] text-[var(--color-ink-secondary)]'
                      )}
                    >
                      <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{copy.savedCount(result.tabCounts.saved)}</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <select
                      aria-label={copy.sortLabel}
                      value={filters.sort}
                      onChange={(e) => updateParam('sort', e.target.value)}
                      className="h-9 rounded-[6px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-2.5 font-mono text-[11px] text-[var(--color-ink)]"
                    >
                      <option value="recent">{copy.sortRecent}</option>
                      <option value="chronological">{copy.sortChronological}</option>
                      <option value="culture">{copy.sortCulture}</option>
                      <option value="museum">{copy.sortMuseum}</option>
                    </select>
                    {(activeFilters.length > 0 || filters.query || filters.sort !== 'recent' || sharedGallery) && (
                      <PopoverClose
                        onClick={clearAllFilters}
                        className="min-h-9 px-1 font-medium text-[var(--color-accent)] hover:underline cursor-pointer"
                      >
                        {copy.reset}
                      </PopoverClose>
                    )}
                  </div>
                </div>
              </section>
            </PopoverContent>
          </Popover>
        </div>
        {activeFilters.length > 0 && (
          <p className="break-words text-xs text-[var(--color-ink-secondary)]">
            <span className="font-semibold">{copy.activeFilters}</span> · {activeFilters.join(' · ')}
          </p>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center justify-between gap-3 sm:justify-start sm:gap-5">
            <p
              data-testid="collection-total"
              role="status"
              className="font-mono text-xs font-medium text-[var(--color-ink)]"
            >
              {totalLabel}
            </p>
            <button
              type="button"
              data-testid="open-create-gallery-btn"
              onClick={() => setCreateGalleryOpen((v) => !v)}
              aria-expanded={createGalleryOpen}
              className="pressable inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-[7px] px-1 font-mono text-xs font-medium text-[var(--color-ink-secondary)] underline decoration-[var(--color-border-strong)] decoration-1 underline-offset-4 hover:text-[var(--color-ink)] hover:decoration-[var(--color-ink)] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{copy.saveSelectionAsGallery}</span>
            </button>
          </div>
          <div
            role="group"
            aria-label={copy.viewModeGroup}
            className="inline-flex h-11 w-full sm:h-10 sm:w-[312px] shrink-0 items-center justify-between gap-1 rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] p-1"
          >
            {(
              [
                { id: 'grilla', label: copy.viewGrid },
                { id: 'listado', label: copy.viewList },
                { id: 'galeria', label: copy.viewGallery },
              ] as const
            ).map((v) => (
              <button
                key={v.id}
                type="button"
                data-testid={`view-mode-${v.id}`}
                onClick={() => setViewMode(v.id)}
                aria-pressed={viewMode === v.id}
                className={cn(
                  'pressable flex-1 whitespace-nowrap rounded-[5px] px-1.5 py-2 text-center font-mono text-xs font-medium cursor-pointer',
                  viewMode === v.id
                    ? 'bg-[var(--color-ink)] text-[var(--color-canvas)]'
                    : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
                )}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Shared Custom Gallery Banner */}
      {sharedGallery && (
        <div
          data-testid="shared-gallery-banner"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[var(--color-accent)]/40 bg-[var(--color-accent-soft)]/50 px-4 py-3 text-xs"
        >
          <div className="space-y-0.5">
            <p className="font-mono text-[11px] font-semibold text-[var(--color-accent)]">
              {copy.bannerTitle(sharedGallery.name, result.totalFiltered)}
            </p>
            <p className="text-[var(--color-ink-secondary)]">
              {copy.bannerBody}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => copyGalleryUrl(sharedGallery)}
              className="pressable inline-flex items-center gap-1.5 rounded-[6px] bg-[var(--color-ink)] px-3 py-1.5 font-mono text-[11px] text-[var(--color-canvas)] cursor-pointer"
            >
              {copiedShareUrl ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedShareUrl ? copy.linkCopied : copy.copyLink}</span>
            </button>
            <button
              type="button"
              onClick={clearAllFilters}
              className="pressable inline-flex items-center gap-1 rounded-[6px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] px-3 py-1.5 font-mono text-[11px] text-[var(--color-ink)] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              <span>{copy.viewAll(objects.length)}</span>
            </button>
          </div>
        </div>
      )}

      {/* "Crea tu propia galería" inline drawer */}
      {createGalleryOpen && (
        <form
          data-testid="create-gallery-form"
          onSubmit={handleCreateGallery}
          className="card-surface p-5 space-y-4 border-[var(--color-ink)]"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-mono-label text-[10px] text-[var(--color-accent)]">
                {copy.formEyebrow}
              </p>
              <h2 className="mt-1 font-display text-xl font-medium text-[var(--color-ink)]">
                {copy.formTitle(result.totalFiltered)}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--color-muted)]">
                {copy.formBody}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCreateGalleryOpen(false)}
              aria-label={copy.closeCreator}
              className="text-[var(--color-muted)] hover:text-[var(--color-ink)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              required
              maxLength={48}
              value={newGalleryName}
              onChange={(e) => setNewGalleryName(e.target.value)}
              placeholder={copy.galleryNamePlaceholder}
              aria-label={copy.galleryNameLabel}
              className="h-10 flex-1 rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-3 text-sm text-[var(--color-ink)] focus:outline-none focus:border-[var(--color-ink)]"
            />
            <button
              type="submit"
              disabled={result.items.length === 0}
              className="btn-journey-accent h-10 rounded-[7px] px-5 text-sm font-medium cursor-pointer disabled:opacity-40"
            >
              {copy.saveGallery}
            </button>
          </div>

          {customGalleries.length > 0 && (
            <div className="border-t border-[var(--color-border)] pt-3 space-y-2">
              <p className="font-mono text-[10px] text-[var(--color-muted)] uppercase">
                {copy.savedGalleries(customGalleries.length)}
              </p>
              <div className="flex flex-wrap gap-2">
                {customGalleries.map((gal) => (
                  <div
                    key={gal.id}
                    className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2.5 py-1 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        const encoded = encodeGalleryShareParam(gal);
                        const next = new URLSearchParams({ gallery: encoded });
                        if (viewMode !== 'grilla') next.set('view', viewMode);
                        setSearchParams(next, { replace: true });
                        setCreateGalleryOpen(false);
                      }}
                      className="font-medium text-[var(--color-ink)] hover:underline cursor-pointer"
                    >
                      {gal.name} ({gal.objectIds.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => copyGalleryUrl(gal)}
                      aria-label={copy.copyGalleryLink(gal.name)}
                      className="text-[var(--color-muted)] hover:text-[var(--color-ink)] cursor-pointer"
                    >
                      <Share2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </form>
      )}

      <div className="relative min-h-[640px]" data-testid="collection-view-stage">
        <CollectionViewStage
          loading={loading}
          viewMode={viewMode}
          items={result.items}
          totalCount={objects.length}
          isAmazoniaEmpty={filters.region === 'Amazonía' && !objects.some((item) => item.region === 'Amazonía')}
          lang={lang}
          prefersReduced={prefersReduced}
          gridRef={gridRef}
          shutterState={shutterState}
          gallerySlideIdx={gallerySlideIdx}
          onSelectGallerySlide={setGallerySlideIdx}
          onQuickView={(art) => setQuickViewItem(art)}
          onCardOpenWithShutter={handleCardOpenWithShutter}
          onOpenArtwork={openArtwork}
          onClearFilters={clearAllFilters}
        />
        {result.totalPages > 1 && (
          <nav aria-label={copy.pagination} className="flex items-center justify-center gap-4 py-5">
            <button className="min-h-11 disabled:opacity-40" disabled={result.currentPage <= 1}
              onClick={() => updateParam('page', String(result.currentPage - 1))}>{copy.prevPage}</button>
            <span aria-live="polite">{copy.pageOf(result.currentPage, result.totalPages)}</span>
            <button className="min-h-11 disabled:opacity-40" disabled={result.currentPage >= result.totalPages}
              onClick={() => updateParam('page', String(result.currentPage + 1))}>{copy.nextPage}</button>
          </nav>
        )}
      </div>

      <QuickViewDrawer
        artwork={quickViewItem}
        onClose={() => setQuickViewItem(null)}
        onOpenDetail={(artwork) => openArtwork(artwork.id, `image:${artwork.id}`)}
      />
    </div>
  );
}
