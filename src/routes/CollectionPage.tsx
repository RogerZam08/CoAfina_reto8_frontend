import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  Copy,
  Plus,
  Share2,
  X,
} from 'lucide-react';
import { useCollection } from '../context/CollectionContext';
import {
  extractFacets,
  filterAndPaginateCollection,
  getMaterialCategory,
  PAGE_SIZE
} from '../../lib/collection';
import {
  decodeGalleryShareParam,
  encodeGalleryShareParam,
  loadCustomGalleries,
  saveCustomGallery,
  type CustomGallery,
} from '../../lib/explorer-game';
import { healWikimediaUrl } from '../../lib/images';
import { runViewTransition } from '../../lib/view-transition';
import { getObjectSwatches } from '../../lib/swatches';
import { DOOR_OPENED_EVENT, shouldWaitForDoorSignal } from '../../lib/door-events';
import {
  type ArtworkObject,
  type CollectionFilters,
  type EraBucketId,
  type MuseumId,
  type RegionName,
  type SortOption,
} from '../../lib/schema';
import { ArtworkCard } from '../components/ArtworkCard';
import { ArtworkImage } from '../components/ui/ArtworkImage';
import { QuickViewDrawer } from '../components/QuickViewDrawer';
import { Passport } from '../components/Passport';
import { cn } from '../../lib/utils';

// Fix 7 (Decision Log #3): Diamante is a persistent 4th view mode, NEVER an unsolicited takeover.
type CollectionViewMode = 'grilla' | 'listado' | 'galeria' | 'diamante';

// 1-3-5-3-1 diamond normalized offsets (13 coordinates) + 6 edge cards
const DIAMOND_COORDS: readonly [number, number][] = [
  [0, -2],
  [-1, -1], [0, -1], [1, -1],
  [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0],
  [-1, 1], [0, 1], [1, 1],
  [0, 2],
];

const PARALLAX_EASE = [0.7, 0.05, 0.13, 1] as const;
const MAGIC_EASE = [0.33, 0, 0, 1] as const;

export function CollectionPage() {
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();
  const [searchParams, setSearchParams] = useSearchParams();
  const { objects, savedIds, loading } = useCollection();

  // Fix 7: Collection always opens calmly in 'grilla'.
  const [viewMode, setViewMode] = useState<CollectionViewMode>('grilla');
  const [gallerySlideIdx, setGallerySlideIdx] = useState(0);
  const [hoveredRowId, setHoveredRowId] = useState<string | null>(null);
  const [hoveredDiamondId, setHoveredDiamondId] = useState<string | null>(null);
  const [quickViewItem, setQuickViewItem] = useState<ArtworkObject | null>(null);

  // Brief 1.2s skippable gather animation when user chooses [ DIAMANTE ]; stays permanently in Diamante.
  const [diamondGathering, setDiamondGathering] = useState(false);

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

  const sharedGallery = useMemo(
    () => decodeGalleryShareParam(searchParams.get('gallery')),
    [searchParams]
  );

  // Preserve v5 door-signal synchronization hook
  const [doorReady, setDoorReady] = useState<boolean>(() => !shouldWaitForDoorSignal());
  useEffect(() => {
    if (doorReady) return;
    const onOpened = () => setDoorReady(true);
    window.addEventListener(DOOR_OPENED_EVENT, onOpened, { once: true });
    return () => window.removeEventListener(DOOR_OPENED_EVENT, onOpened);
  }, [doorReady]);

  // Brief 1.2s gather animation when entering [ DIAMANTE ] — skippable on any click/scroll/key;
  // NEVER switches viewMode back to 'grilla'.
  useEffect(() => {
    if (viewMode !== 'diamante' || prefersReduced || !doorReady) {
      setDiamondGathering(false);
      return;
    }

    setDiamondGathering(true);
    const finishTimer = window.setTimeout(() => {
      setDiamondGathering(false);
    }, 1200);

    const skip = () => {
      setDiamondGathering(false);
    };

    window.addEventListener('pointerdown', skip, { passive: true, once: true });
    window.addEventListener('wheel', skip, { passive: true, once: true });
    window.addEventListener('keydown', skip, { once: true });

    return () => {
      window.clearTimeout(finishTimer);
      window.removeEventListener('pointerdown', skip);
      window.removeEventListener('wheel', skip);
      window.removeEventListener('keydown', skip);
    };
  }, [viewMode, prefersReduced, doorReady]);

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
    setSearchParams(next, { replace: true });
  };

  const clearAllFilters = () => {
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  // Prägen stepped filter live counts: Step 1 Region -> Step 2 Culture -> Step 3 Material
  const step1RegionCounts = useMemo(() => {
    const facets = extractFacets(objects);
    return facets.regions;
  }, [objects]);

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

  useEffect(() => {
    setGallerySlideIdx(0);
  }, [result.totalFiltered, viewMode]);

  // Signature Gesture 2 (197 + AUGE): Shutter-wave radiating from clicked card
  const handleCardOpenWithShutter = (artwork: ArtworkObject, clickedEl: HTMLElement | null) => {
    const targetUrl = `/object/${encodeURIComponent(artwork.id)}`;
    if (prefersReduced || !gridRef.current || !clickedEl) {
      runViewTransition(() => navigate(targetUrl), 'forward', {
        sourceArtworkId: artwork.id,
      });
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
        d.id === artwork.id ? 250 : Math.round((d.dist / maxDist) * 150);
    }

    setShutterState({ active: true, delaysById });

    window.setTimeout(() => {
      setShutterState({ active: false, delaysById: {} });
      runViewTransition(() => navigate(targetUrl), 'forward', {
        sourceArtworkId: artwork.id,
        sourceRect: {
          top: clickedRect.top,
          left: clickedRect.left,
          width: clickedRect.width,
          height: clickedRect.height,
        },
      });
    }, 480);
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
    setSearchParams(nextParams, { replace: true });
  };

  const copyGalleryUrl = (gallery: Pick<CustomGallery, 'name' | 'objectIds'>) => {
    const encoded = encodeGalleryShareParam(gallery);
    const url = `${window.location.origin}/collection?gallery=${encodeURIComponent(encoded)}`;
    navigator.clipboard?.writeText(url).catch(() => undefined);
    setCopiedShareUrl(url);
    window.setTimeout(() => setCopiedShareUrl(null), 2600);
  };

  const activeGalleryArtwork = result.items[gallerySlideIdx] ?? result.items[0];
  const hoveredDiamondArtwork = useMemo(
    () => (hoveredDiamondId ? result.items.find((o) => o.id === hoveredDiamondId) ?? null : null),
    [hoveredDiamondId, result.items]
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      {/* Header + Fixed-Width 4-View Switcher [ GRILLA ] [ LISTADO ] [ GALERÍA ] [ DIAMANTE ] */}
      <header className="flex flex-col gap-4 border-b border-[var(--color-border)] pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1.5">
          <p className="font-mono-label text-[var(--color-muted)]">
            {sharedGallery
              ? `[ GALERÍA CURADA POR VISITANTE · ${result.totalFiltered} PIEZAS ]`
              : `[ ARCHIVO MULTIMUSEO · ${result.totalFiltered} DE ${objects.length} OBRAS ]`}
          </p>
          <h1 className="font-display heading-chapter font-medium leading-[1.02] text-[var(--color-ink)]">
            {sharedGallery ? sharedGallery.name : 'Colección verificada'}
          </h1>
        </div>

        {/* Fixed-slot header controls: pixel-identical bounding box across all 4 modes (0 px shift) */}
        <div
          data-testid="collection-header-controls"
          className="flex shrink-0 flex-wrap items-center gap-2 min-h-[40px] sm:flex-nowrap sm:w-[580px] sm:justify-end"
        >
          <div
            role="group"
            aria-label="Modo de visualización de la colección"
            className="inline-flex h-10 w-full sm:w-[416px] shrink-0 items-center justify-between gap-1 rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] p-1"
          >
            {(
              [
                { id: 'grilla', label: '[ GRILLA ]' },
                { id: 'listado', label: '[ LISTADO ]' },
                { id: 'galeria', label: '[ GALERÍA ]' },
                { id: 'diamante', label: '[ DIAMANTE ]' },
              ] as const
            ).map((v) => (
              <button
                key={v.id}
                type="button"
                data-testid={`view-mode-${v.id}`}
                onClick={() => setViewMode(v.id)}
                aria-pressed={viewMode === v.id}
                className={cn(
                  'pressable flex-1 whitespace-nowrap rounded-[5px] px-1.5 py-1.5 text-center font-mono text-[10px] sm:text-[11px] font-medium cursor-pointer',
                  viewMode === v.id
                    ? 'bg-[var(--color-ink)] text-[var(--color-canvas)]'
                    : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
                )}
              >
                {v.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            data-testid="open-create-gallery-btn"
            onClick={() => setCreateGalleryOpen((v) => !v)}
            className="pressable inline-flex h-10 w-full sm:w-[156px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-[7px] border border-[var(--color-ink)] bg-[var(--color-canvas-elevated)] px-3 font-mono text-[11px] font-medium text-[var(--color-ink)] hover:bg-[var(--color-ink)] hover:text-[var(--color-canvas)] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Crea tu galería</span>
          </button>
        </div>
      </header>

      {/* Shared Custom Gallery Banner */}
      {sharedGallery && (
        <div
          data-testid="shared-gallery-banner"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[var(--color-accent)]/40 bg-[var(--color-accent-soft)]/50 px-4 py-3 text-xs"
        >
          <div className="space-y-0.5">
            <p className="font-mono text-[11px] font-semibold text-[var(--color-accent)]">
              GALERÍA PERSONALIZADA ACTIVA: «{sharedGallery.name}» ({result.totalFiltered} obras)
            </p>
            <p className="text-[var(--color-ink-secondary)]">
              Esta selección combina obras de la muestra en una URL compartible sin necesidad de cuenta.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => copyGalleryUrl(sharedGallery)}
              className="pressable inline-flex items-center gap-1.5 rounded-[6px] bg-[var(--color-ink)] px-3 py-1.5 font-mono text-[11px] text-[var(--color-canvas)] cursor-pointer"
            >
              {copiedShareUrl ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedShareUrl ? 'Enlace copiado' : 'Copiar enlace'}</span>
            </button>
            <button
              type="button"
              onClick={clearAllFilters}
              className="pressable inline-flex items-center gap-1 rounded-[6px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] px-3 py-1.5 font-mono text-[11px] text-[var(--color-ink)] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              <span>Ver todas ({objects.length})</span>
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
                [ CURADURÍA PERSONAL · URL COMPARTIBLE ]
              </p>
              <h2 className="mt-1 font-display text-xl font-medium text-[var(--color-ink)]">
                Nombra y guarda tu propia galería ({result.totalFiltered} piezas activas)
              </h2>
              <p className="mt-0.5 text-xs text-[var(--color-muted)]">
                Combina región, cultura y material con el filtro inferior y guarda la selección junto a tu pasaporte en este navegador.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCreateGalleryOpen(false)}
              aria-label="Cerrar creador de galería"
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
              placeholder="Ej. Oro y arcilla de los Andes"
              aria-label="Nombre de tu galería"
              className="h-10 flex-1 rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-3 text-sm text-[var(--color-ink)] focus:outline-none focus:border-[var(--color-ink)]"
            />
            <button
              type="submit"
              disabled={result.items.length === 0}
              className="btn-journey-accent h-10 rounded-[7px] px-5 text-sm font-medium cursor-pointer disabled:opacity-40"
            >
              Guardar y generar URL
            </button>
          </div>

          {customGalleries.length > 0 && (
            <div className="border-t border-[var(--color-border)] pt-3 space-y-2">
              <p className="font-mono text-[10px] text-[var(--color-muted)] uppercase">
                Tus galerías guardadas ({customGalleries.length})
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
                        setSearchParams(new URLSearchParams({ gallery: encoded }), { replace: true });
                        setCreateGalleryOpen(false);
                      }}
                      className="font-medium text-[var(--color-ink)] hover:underline cursor-pointer"
                    >
                      {gal.name} ({gal.objectIds.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => copyGalleryUrl(gal)}
                      aria-label={`Copiar enlace de ${gal.name}`}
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

      {/* PRÄGEN STEPPED FILTER STRIP: 1 Región -> 2 Cultura -> 3 Material */}
      <section
        aria-label="Filtro en tres pasos"
        data-testid="stepped-filter-strip"
        className="card-surface p-4 space-y-4"
      >
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold text-[var(--color-ink)]">
                1 REGIÓN
              </span>
              {filters.region && (
                <button
                  type="button"
                  onClick={() => {
                    const next = new URLSearchParams(searchParams);
                    next.delete('region');
                    next.delete('culture');
                    setSearchParams(next, { replace: true });
                  }}
                  className="font-mono text-[10px] text-[var(--color-muted)] hover:underline cursor-pointer"
                >
                  Limpiar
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
                    {value} <span className="opacity-70 tabular-nums">({count})</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 border-t border-[var(--color-border)] pt-3 lg:border-t-0 lg:border-l lg:pl-4 lg:pt-0">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold text-[var(--color-ink)]">
                2 CULTURA
              </span>
              {filters.culture && (
                <button
                  type="button"
                  onClick={() => updateParam('culture', null)}
                  className="font-mono text-[10px] text-[var(--color-muted)] hover:underline cursor-pointer"
                >
                  Limpiar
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
                3 MATERIAL
              </span>
              {filters.material && (
                <button
                  type="button"
                  onClick={() => updateParam('material', null)}
                  className="font-mono text-[10px] text-[var(--color-muted)] hover:underline cursor-pointer"
                >
                  Limpiar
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
                    {value} <span className="opacity-70 tabular-nums">({count})</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border)] pt-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={filters.query}
              onChange={(e) => updateParam('q', e.target.value || null)}
              placeholder="Filtrar por título, inventario o lugar…"
              aria-label="Filtrar colección por texto"
              className="h-9 w-56 sm:w-64 rounded-[6px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-3 text-xs text-[var(--color-ink)] focus:outline-none focus:border-[var(--color-ink)]"
            />

            <select
              aria-label="Filtrar por museo"
              value={filters.museum ?? ''}
              onChange={(e) => updateParam('museum', e.target.value || null)}
              className="h-9 rounded-[6px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-2.5 font-mono text-[11px] text-[var(--color-ink)]"
            >
              <option value="">Todos los museos</option>
              <option value="rietberg">Museum Rietberg, Zúrich</option>
              <option value="cleveland">Cleveland Museum of Art</option>
              <option value="birmingham">Birmingham Museum of Art</option>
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
              <span>Guardadas ({result.tabCounts.saved})</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Ordenar obras"
              value={filters.sort}
              onChange={(e) => updateParam('sort', e.target.value)}
              className="h-9 rounded-[6px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-2.5 font-mono text-[11px] text-[var(--color-ink)]"
            >
              <option value="recent">Orden curatorial</option>
              <option value="chronological">Más antiguas primero</option>
              <option value="culture">Por cultura (A–Z)</option>
              <option value="museum">Por museo</option>
            </select>

            {(filters.query ||
              filters.region ||
              filters.culture ||
              filters.material ||
              filters.museum ||
              filters.era ||
              filters.tab !== 'all' ||
              sharedGallery) && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="font-mono text-[11px] text-[var(--color-accent)] hover:underline cursor-pointer"
              >
                Restablecer
              </button>
            )}
          </div>
        </div>
      </section>

      <Passport variant="collection" />

      {/* =====================================================================
          STABLE VIEW STAGE: [ GRILLA ] | [ LISTADO ] | [ GALERÍA ] | [ DIAMANTE ]
         ===================================================================== */}
      <div className="relative min-h-[640px]" data-testid="collection-view-stage">
        <AnimatePresence mode="popLayout" initial={false}>
          {/* VIEW 1: [ GRILLA ] */}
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
              {result.items.length > 0 ? (
                <div
                  ref={gridRef}
                  data-testid="collection-grilla"
                  className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                >
                  {result.items.map((item, idx) => (
                    <motion.div
                      key={item.id}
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
                        onQuickView={(art) => setQuickViewItem(art)}
                        onCardOpen={handleCardOpenWithShutter}
                        shutterClosing={shutterState.active}
                        shutterDelayMs={shutterState.delaysById[item.id] ?? 0}
                      />
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="card-surface p-10 text-center space-y-3">
                  <p className="font-display text-2xl font-medium text-[var(--color-ink)]">
                    Ninguna pieza coincide con esa combinación
                  </p>
                  <p className="text-sm text-[var(--color-muted)]">
                    {filters.region === 'Amazonía'
                      ? 'Amazonía tiene 0 obras verificadas en esta muestra piloto. Consulta la vitrina vacía en el Mapa o la página Para los museos.'
                      : 'Prueba limpiar uno de los tres pasos del filtro para volver a ver obras.'}
                  </p>
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="pressable inline-flex h-10 items-center rounded-[7px] bg-[var(--color-ink)] px-4 text-xs font-medium text-[var(--color-canvas)] cursor-pointer"
                  >
                    Ver las {objects.length} obras
                  </button>
                </div>
              )}
            </motion.div>
          )}

          {/* VIEW 2: [ LISTADO ] */}
          {!loading && viewMode === 'listado' && (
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
              className="w-full divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]"
            >
              {result.items.map((item, idx) => {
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
                      onMouseEnter={() => setHoveredRowId(item.id)}
                      onMouseLeave={() => setHoveredRowId((cur) => (cur === item.id ? null : cur))}
                      onFocus={() => setHoveredRowId(item.id)}
                      onBlur={() => setHoveredRowId((cur) => (cur === item.id ? null : cur))}
                      onClick={(e) => {
                        e.preventDefault();
                        runViewTransition(
                          () => navigate(`/object/${encodeURIComponent(item.id)}`),
                          'forward',
                          { sourceArtworkId: item.id }
                        );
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
                          <p className="font-display text-lg font-medium truncate">
                            {item.title_es}
                          </p>
                          <p className="font-mono text-[11px] opacity-75 truncate">
                            {item.culture} · {item.region} · {item.date_label}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-4 font-mono text-[11px] opacity-85 sm:justify-end shrink-0">
                        <div
                          data-testid={`listado-swatches-${item.id}`}
                          aria-label={`Paleta cromática muestreada: ${swatches.join(', ')}`}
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
                        <span>INV. {item.inventory_number}</span>
                        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </motion.div>
          )}

          {/* VIEW 3: [ GALERÍA ] */}
          {!loading && viewMode === 'galeria' && activeGalleryArtwork && (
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
                    alt={activeGalleryArtwork.title_es}
                    dominantTone={activeGalleryArtwork.dominant_tone}
                    variant="detail"
                    aspectClassName="aspect-[4/3]"
                  />
                </motion.div>

                <div className="lg:col-span-5 space-y-5">
                  <div className="flex items-center justify-between font-mono text-xs text-[var(--color-muted)]">
                    <span>
                      [ {String(gallerySlideIdx + 1).padStart(2, '0')} /{' '}
                      {String(result.items.length).padStart(2, '0')} ]
                    </span>
                    <span>{activeGalleryArtwork.region}</span>
                  </div>

                  <div className="space-y-2">
                    <p className="font-mono-label text-[var(--color-muted)]">
                      {activeGalleryArtwork.culture} · {activeGalleryArtwork.date_label}
                    </p>
                    <h2 className="font-display text-3xl font-medium leading-[1.06] text-[var(--color-ink)] sm:text-4xl">
                      {activeGalleryArtwork.title_es}
                    </h2>
                    <p className="text-sm leading-relaxed text-[var(--color-ink-secondary)]">
                      {activeGalleryArtwork.description_es}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        runViewTransition(
                          () =>
                            navigate(`/object/${encodeURIComponent(activeGalleryArtwork.id)}`),
                          'forward'
                        )
                      }
                      className="btn-journey-accent inline-flex h-11 items-center gap-2 rounded-[8px] px-5 text-sm font-medium cursor-pointer"
                    >
                      <span>Abrir expediente</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>

                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setGallerySlideIdx((i) =>
                            i <= 0 ? result.items.length - 1 : i - 1
                          )
                        }
                        aria-label="Obra anterior"
                        className="pressable inline-flex h-11 w-11 items-center justify-center rounded-[8px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] text-[var(--color-ink)] cursor-pointer"
                      >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setGallerySlideIdx((i) =>
                            i >= result.items.length - 1 ? 0 : i + 1
                          )
                        }
                        aria-label="Obra siguiente"
                        className="pressable inline-flex h-11 w-11 items-center justify-center rounded-[8px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] text-[var(--color-ink)] cursor-pointer"
                      >
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div
                aria-label="Tira de contacto de obras"
                data-testid="galeria-filmstrip"
                className="flex items-center gap-2 overflow-x-auto border-t border-[var(--color-border)] pt-4 pb-1"
              >
                {result.items.map((art, idx) => {
                  const selected = idx === gallerySlideIdx;
                  return (
                    <button
                      key={art.id}
                      type="button"
                      onClick={() => setGallerySlideIdx(idx)}
                      aria-label={`Ver ${art.title_es} (${idx + 1} de ${result.items.length})`}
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
          )}

          {/* VIEW 4: [ DIAMANTE ] — Persistent Interactive 1-3-5-3-1 + 6 Constellation (Fix 7) */}
          {!loading && viewMode === 'diamante' && (
            <motion.section
              key="view-diamante"
              data-testid="collection-diamond-stage"
              data-gathering={diamondGathering ? 'true' : 'false'}
              aria-label="Vista en diamante de la colección"
              initial={prefersReduced ? { opacity: 0 } : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.28 }}
              className="relative flex min-h-[580px] flex-col items-center justify-between overflow-hidden rounded-[14px] border border-[var(--color-border-strong)] bg-[var(--color-surface)]/80 p-5 sm:p-8"
            >
              <div className="flex w-full flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-[var(--color-muted)]">
                <span>
                  [ VISTA DIAMANTE · 1-3-5-3-1 + 6 LATERALES · {result.items.length} PIEZAS ]
                </span>
                <span>
                  {hoveredDiamondArtwork
                    ? `${hoveredDiamondArtwork.title_es} · ${hoveredDiamondArtwork.culture} (${hoveredDiamondArtwork.date_label})`
                    : 'Haz clic en cualquier pieza del diamante para abrir su expediente'}
                </span>
              </div>

              <div className="relative my-6 h-[460px] w-full max-w-[780px] flex items-center justify-center">
                {result.items.map((art, idx) => {
                  const inDiamond = idx < 13;
                  const [dx, dy] = inDiamond
                    ? DIAMOND_COORDS[idx]
                    : [idx % 2 === 0 ? -3.1 : 3.1, (idx - 15.5) * 0.86];
                  const isHovered = hoveredDiamondId === art.id;

                  return (
                    <motion.button
                      key={art.id}
                      type="button"
                      data-testid="diamond-card"
                      data-object-id={art.id}
                      aria-label={`Abrir expediente de ${art.title_es} (${art.culture}, ${art.date_label})`}
                      onMouseEnter={() => setHoveredDiamondId(art.id)}
                      onMouseLeave={() =>
                        setHoveredDiamondId((cur) => (cur === art.id ? null : cur))
                      }
                      onFocus={() => setHoveredDiamondId(art.id)}
                      onClick={() =>
                        runViewTransition(
                          () => navigate(`/object/${encodeURIComponent(art.id)}`),
                          'forward',
                          { sourceArtworkId: art.id }
                        )
                      }
                      initial={
                        diamondGathering && !prefersReduced
                          ? {
                              opacity: 0,
                              scale: 0.45,
                              x: dx * 145,
                              y: dy * 120,
                            }
                          : false
                      }
                      animate={{
                        opacity: inDiamond ? 1 : 0.92,
                        scale: isHovered ? 1.12 : inDiamond ? 0.92 : 0.74,
                        x: dx * 96,
                        y: dy * 84,
                      }}
                      transition={{
                        duration: diamondGathering ? 0.95 : 0.25,
                        delay: diamondGathering ? ((idx * 5) % 13) * 0.02 : 0,
                        ease: PARALLAX_EASE,
                      }}
                      style={{
                        left: '50%',
                        top: '50%',
                        marginLeft: '-58px',
                        marginTop: '-44px',
                        backgroundColor: art.dominant_tone,
                      }}
                      className={cn(
                        'group absolute h-[88px] w-[116px] overflow-hidden rounded-[8px] border-2 shadow-[var(--shadow-card)] cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]',
                        isHovered
                          ? 'z-30 border-[var(--color-accent)]'
                          : 'z-10 border-[var(--color-canvas)]/90'
                      )}
                    >
                      <img
                        src={healWikimediaUrl(art.image_thumb_400)}
                        alt={art.title_es}
                        loading="eager"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (art.image_fallback && target.src !== art.image_fallback) {
                            target.src = art.image_fallback;
                          }
                        }}
                        className="h-full w-full object-cover"
                      />
                      <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-1.5 py-1 text-left font-mono text-[9px] text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 truncate">
                        {art.culture}
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              <div className="flex w-full items-center justify-between border-t border-[var(--color-border)] pt-3 font-mono text-[10px] text-[var(--color-muted)]">
                <span>La vista permanece en Diamante hasta que elijas otro modo arriba.</span>
                <button
                  type="button"
                  onClick={() => setViewMode('grilla')}
                  className="text-[var(--color-ink)] hover:text-[var(--color-accent)] hover:underline cursor-pointer"
                >
                  Cambiar a [ GRILLA ] →
                </button>
              </div>
            </motion.section>
          )}
       </AnimatePresence>
      </div>

      {!loading && result.totalFiltered > PAGE_SIZE && (
        <div className="mt-8 flex items-center justify-center gap-3 font-mono text-xs">
          <button
            type="button"
            disabled={filters.page <= 1}
            onClick={() => {
              updateParam('page', String(filters.page - 1));
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="rounded-[6px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-3 py-1.5 disabled:opacity-40 cursor-pointer"
          >
            ← Anterior
          </button>

          <span className="text-[var(--color-ink-secondary)] tabular-nums">
            Página {filters.page} de {Math.ceil(result.totalFiltered / PAGE_SIZE)} ({result.totalFiltered} obras)
          </span>

          <button
            type="button"
            disabled={filters.page >= Math.ceil(result.totalFiltered / PAGE_SIZE)}
            onClick={() => {
              updateParam('page', String(filters.page + 1));
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="rounded-[6px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-3 py-1.5 disabled:opacity-40 cursor-pointer"
          >
            Siguiente →
          </button>
        </div>
      )}

      <QuickViewDrawer artwork={quickViewItem} onClose={() => setQuickViewItem(null)} />
    </div>
  );
}