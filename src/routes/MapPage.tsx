import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Compass,
  Expand,
  MapPin,
  Minus,
  Play,
  Plus,
  RotateCcw,
  Square,
  X,
} from 'lucide-react';
import { useCollection } from '../context/CollectionContext';
import { extractFacets } from '../../lib/collection';
import { runViewTransition } from '../../lib/view-transition';
import { healWikimediaUrl } from '../../lib/images';
import {
  ALL_REGIONS,
  isMacroRegion,
  type ArtworkObject,
  type ArtworkRegion,
  type MuseumId,
  type RegionName,
} from '../../lib/schema';
import { Button } from '../components/ui/Button';
import { ArtworkImage } from '../components/ui/ArtworkImage';
import { QuickViewDrawer } from '../components/QuickViewDrawer';
import { MuseumCatalogDrawer } from '../components/map/MuseumCatalogDrawer';
import { CuratedToursModal } from '../components/tours/CuratedToursModal';
import { usePassport } from '../components/Passport';
import { useLanguage } from '../context/LanguageContext';
import { getChannelLabel, translateRegionLabel } from '../../lib/i18n';
import { cn } from '../../lib/utils';
import {
  AMERICAS_LAND_PATHS,
  buildOriginToMuseumArc,
  computeObjectPins,
  evaluateArcPoint,
  groupArtworksByMuseum,
  MAP_VIEWBOX,
  MUSEUM_DESTINATIONS,
  REGION_CONFIGS,
  type MuseumMapGroup,
} from './map-data';
import { computeWheelZoom } from '../../lib/map-wheel';
import { resolveActiveJourneyTarget } from '../../lib/map-journey';
import {
  buildMapCrowdFigures,
  type MapCrowdFigure,
} from '../../lib/guardian-game';
import { CrowdFigureGlyph, getCrowdStateLabel } from '../components/CrowdFigureGlyph';

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

const PINNED_CHAPTERS = [
  {
    id: '1.1',
    title: '1.1 Origen',
    summary:
      'Cada figurita sitúa la región cultural de origen documentada — nunca coordenadas inventadas de hallazgo.',
  },
  {
    id: '1.2',
    title: '1.2 Viaje',
    summary:
      'Los arcos muestran el traslado histórico entre Mesoamérica, Andes o Caribe y colecciones de Europa y Norteamérica.',
  },
  {
    id: '1.3',
    title: '1.3 Museo hoy',
    summary:
      'Las piezas se conservan en Museum Rietberg, Cleveland Museum of Art, Birmingham Museum of Art y Museo Chileno de Arte Precolombino con fotografía libre y enlace verificable.',
  },
] as const;

export function MapPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const prefersReduced = useReducedMotion();
  const { objects, loading } = useCollection();
  const { lang, tr } = useLanguage();
  const { recordRegion, visitedRegions, viewedObjects } = usePassport();

  const initialRegionParam = searchParams.get('region') as RegionName | null;
  const initialRegion =
    initialRegionParam && ALL_REGIONS.includes(initialRegionParam) ? initialRegionParam : null;

  const [selectedRegion, setSelectedRegion] = useState<RegionName | null>(initialRegion);
  const [selectedCulture, setSelectedCulture] = useState<string | null>(null);
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [hoveredRegion, setHoveredRegion] = useState<RegionName | null>(null);

  const [zoom, setZoom] = useState<number>(initialRegion ? 1.6 : 1);
  const [originPct, setOriginPct] = useState<[number, number]>(() => {
    if (!initialRegion) return [50, 50];
    const [cx, cy] = REGION_CONFIGS[initialRegion].zoomCenter;
    return [(cx / MAP_VIEWBOX.width) * 100, (cy / MAP_VIEWBOX.height) * 100];
  });
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);

  // Subtle Huxley pointer parallax (land 1.0x, washes 1.15x, arcs 1.3x)
  const [parallaxOffset, setParallaxOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Polpharma 3-step chapter rail (1.1 Origen -> 1.2 Viaje -> 1.3 Museo hoy)
  const [activeChapterIdx, setActiveChapterIdx] = useState<number>(0);

  // Night Drive "Ver el viaje" driven journey playback
  const [journeyPlaying, setJourneyPlaying] = useState(false);
  const [journeyProgress, setJourneyProgress] = useState(0); // 0..1
  const [journeyArtwork, setJourneyArtwork] = useState<ArtworkObject | null>(null);
  const [typedGuideText, setTypedGuideText] = useState('');

  // Full-map mode + waypoint pin
  const [fullMapOpen, setFullMapOpen] = useState(false);
  const [waypoint, setWaypoint] = useState<{ x: number; y: number } | null>(null);

  const [quickViewItem, setQuickViewItem] = useState<ArtworkObject | null>(null);
  const [activeCrowdId, setActiveCrowdId] = useState<string | null>(null);
  const [hoveredMuseumId, setHoveredMuseumId] = useState<MuseumId | null>(null);
  const [activeMuseumId, setActiveMuseumId] = useState<MuseumId | null>(null);
  const [guardianMode, setGuardianMode] = useState(false);
  const [toursOpen, setToursOpen] = useState(false);

  // Native { passive: false } wheel listener container
  const mapViewportRef = useRef<HTMLDivElement | null>(null);

  const panDragRef = useRef<{
    pointerId: number | null;
    startX: number;
    startY: number;
    baseX: number;
    baseY: number;
    moved: boolean;
  }>({ pointerId: null, startX: 0, startY: 0, baseX: 0, baseY: 0, moved: false });

  const facets = useMemo(() => extractFacets(objects), [objects]);
  const countByRegion = useMemo(() => {
    const map = new Map<ArtworkRegion, number>();
    for (const r of facets.regions) map.set(r.value, r.count);
    return map;
  }, [facets.regions]);

  const pins = useMemo(() => computeObjectPins(objects), [objects]);
  const objectById = useMemo(
    () => new Map(objects.map((o) => [o.id, o])),
    [objects]
  );

  const museumGroups = useMemo(() => groupArtworksByMuseum(objects), [objects]);
  const activeMuseumGroup: MuseumMapGroup | null = useMemo(
    () => (activeMuseumId ? museumGroups.find((g) => g.id === activeMuseumId) ?? null : null),
    [activeMuseumId, museumGroups]
  );

  const museumBreakdown = useMemo(() => {
    return museumGroups
      .map((g) => `${g.shortName} (${g.count})`)
      .join(' · ');
  }, [museumGroups]);

  const museumsByRegion = useMemo(() => {
    const map = new Map<RegionName, Set<MuseumId>>();
    for (const r of ALL_REGIONS) map.set(r, new Set());
    for (const obj of objects) {
      if (isMacroRegion(obj.region)) {
        map.get(obj.region)?.add(obj.museum.id);
      }
    }
    return map;
  }, [objects]);

  const previewObjects = useMemo(() => {
    if (selectedCulture) {
      return objects.filter((o) => o.culture === selectedCulture);
    }
    if (selectedRegion) {
      return objects.filter((o) => o.region === selectedRegion).slice(0, 6);
    }
    return objects.filter((o) => o.featured).slice(0, 6);
  }, [objects, selectedRegion, selectedCulture]);

  // Fix 1: Selecting a region clears any stale journeyArtwork + selectedPinId
  // so clicking "Ver el viaje" immediately plays an object from the newly chosen region.
  const selectRegion = useCallback(
    (region: RegionName) => {
      setSelectedRegion(region);
      setSelectedCulture(null);
      setSelectedPinId(null);
      setJourneyArtwork(null);
      setJourneyPlaying(false);
      setJourneyProgress(0);
      setActiveCrowdId(null);
      const [cx, cy] = REGION_CONFIGS[region].zoomCenter;
      setOriginPct([(cx / MAP_VIEWBOX.width) * 100, (cy / MAP_VIEWBOX.height) * 100]);
      setZoom(1.6);
      setPan({ x: 0, y: 0 });
      setActiveChapterIdx(1);
      recordRegion(region);
    },
    [recordRegion]
  );

  const resetMapView = () => {
    setSelectedRegion(null);
    setSelectedCulture(null);
    setSelectedPinId(null);
    setActiveCrowdId(null);
    setZoom(1);
    setOriginPct([50, 50]);
    setPan({ x: 0, y: 0 });
    setJourneyPlaying(false);
    setJourneyProgress(0);
    setJourneyArtwork(null);
    setWaypoint(null);
  };

  const adjustZoom = (delta: number) => {
    setZoom((prev) => {
      const next = clamp(Math.round((prev + delta) * 10) / 10, 1, 2.5);
      if (next <= 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && fullMapOpen) {
        setFullMapOpen(false);
      }
      if (e.key === 'm' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setFullMapOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fullMapOpen]);

  // Fix 1: Deterministic target resolution — NEVER returns a stale journeyArtwork
  const activeJourneyTarget = useMemo(
    () =>
      resolveActiveJourneyTarget({
        selectedPinId,
        selectedRegion,
        objects,
      }),
    [selectedPinId, selectedRegion, objects]
  );

  // "Ver el viaje" playback (~2.5s along quadratic Bezier arc + typed Nyx guide message)
  const startJourneyPlayback = useCallback(
    (explicitArtwork?: ArtworkObject) => {
      const target = resolveActiveJourneyTarget({
        explicit: explicitArtwork ?? null,
        selectedPinId,
        selectedRegion,
        objects,
      });
      if (!target) return;
      setJourneyArtwork(target);
      if (isMacroRegion(target.region)) {
        setSelectedRegion(target.region);
        recordRegion(target.region);
      } else {
        setSelectedRegion(null);
      }
      setSelectedPinId(target.id);
      setActiveChapterIdx(1);
      setActiveCrowdId(null);
      // Zoom out to frame the entire origin -> museum arc cleanly
      setZoom(1);
      setOriginPct([50, 50]);
      setPan({ x: 0, y: 0 });

      const destCity = MUSEUM_DESTINATIONS[target.museum.id]?.city ?? target.museum.country;
      const fullMsg = `${target.place_of_origin} (${target.culture}) → ${destCity} · ${target.museum.name} · ${target.date_label} · Inv. ${target.inventory_number}`;

      if (prefersReduced) {
        setJourneyPlaying(true);
        setJourneyProgress(1);
        setTypedGuideText(fullMsg);
        return;
      }

      setJourneyPlaying(true);
      setJourneyProgress(0);
      setTypedGuideText('');
    },
    [selectedPinId, selectedRegion, objects, prefersReduced, recordRegion]
  );

  useEffect(() => {
    if (!journeyPlaying || !journeyArtwork || prefersReduced) return;

    const destCity =
      MUSEUM_DESTINATIONS[journeyArtwork.museum.id]?.city ?? journeyArtwork.museum.country;
    const fullMsg = `${journeyArtwork.place_of_origin} (${journeyArtwork.culture}) → ${destCity} · ${journeyArtwork.museum.name} · ${journeyArtwork.date_label} · Inv. ${journeyArtwork.inventory_number}`;
    const duration = 2500;
    const startTime = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = clamp(elapsed / duration, 0, 1);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      setJourneyProgress(eased);
      const chars = Math.min(fullMsg.length, Math.floor(t * fullMsg.length * 1.15));
      setTypedGuideText(fullMsg.slice(0, chars));

      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setTypedGuideText(fullMsg);
        setActiveChapterIdx(2);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [journeyPlaying, journeyArtwork, prefersReduced]);

  const journeyArcGeometry = useMemo(() => {
    if (!journeyArtwork) return null;
    const pin = pins.find((p) => p.artwork.id === journeyArtwork.id);
    const from: [number, number] = pin
      ? [pin.x, pin.y]
      : isMacroRegion(journeyArtwork.region)
        ? REGION_CONFIGS[journeyArtwork.region].arcOrigin
        : REGION_CONFIGS.Mesoamérica.arcOrigin;
    const dest = MUSEUM_DESTINATIONS[journeyArtwork.museum.id];
    const lift = journeyArtwork.museum.id === 'cleveland' ? 88 : 58;
    const d = buildOriginToMuseumArc(from, [dest.x, dest.y], lift);
    const dot = evaluateArcPoint(from, [dest.x, dest.y], lift, journeyProgress);
    return { from, to: [dest.x, dest.y] as [number, number], lift, d, dot };
  }, [journeyArtwork, pins, journeyProgress]);

  const arcEntries = useMemo(() => {
    const list: {
      key: string;
      region: RegionName;
      museumId: MuseumId;
      d: string;
      color: string;
      isSelected: boolean;
    }[] = [];

    for (const region of ALL_REGIONS) {
      const mSet = museumsByRegion.get(region);
      if (!mSet || mSet.size === 0) continue;
      const from = REGION_CONFIGS[region].arcOrigin;
      for (const museumId of mSet) {
        const dest = MUSEUM_DESTINATIONS[museumId];
        const lift = museumId === 'cleveland' ? 88 : 54;
        list.push({
          key: `${region}-${museumId}`,
          region,
          museumId,
          d: buildOriginToMuseumArc(from, [dest.x, dest.y], lift),
          color: dest.color,
          isSelected: selectedRegion === region,
        });
      }
    }
    return list;
  }, [museumsByRegion, selectedRegion]);

  // Smart geographic clustering + representative figures when catalog grows beyond 30 works
  const visitedSet = useMemo(() => new Set(viewedObjects), [viewedObjects]);
  const pinByObjectId = useMemo(
    () => new Map(pins.map((p) => [p.artwork.id, p])),
    [pins]
  );

  const mapDisplayObjects = useMemo(() => {
    const mappable = objects.filter(
      (o) => isMacroRegion(o.region) || pinByObjectId.has(o.id)
    );
    if (mappable.length <= 30) return mappable;
    const scoped = mappable.filter((o) => {
      if (selectedCulture) return o.culture === selectedCulture;
      if (selectedRegion) return o.region === selectedRegion;
      return true;
    });
    const cap = selectedRegion || selectedCulture || zoom >= 1.5 ? 36 : 27;
    const prioritized = scoped.toSorted((a, b) => {
      const aSelected = a.id === selectedPinId || a.id === journeyArtwork?.id ? 1 : 0;
      const bSelected = b.id === selectedPinId || b.id === journeyArtwork?.id ? 1 : 0;
      if (aSelected !== bSelected) return bSelected - aSelected;
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return (b.completeness_score ?? 0) - (a.completeness_score ?? 0);
    });
    return prioritized.slice(0, cap);
  }, [objects, pinByObjectId, selectedRegion, selectedCulture, zoom, selectedPinId, journeyArtwork]);

  const regionClusters = useMemo(() => {
    if (objects.length <= 30 || selectedRegion || selectedCulture || zoom >= 1.5) return [];
    const byRegion = new Map<RegionName, number>();
    for (const o of objects) {
      if (!isMacroRegion(o.region)) continue;
      byRegion.set(o.region, (byRegion.get(o.region) ?? 0) + 1);
    }
    return Array.from(byRegion.entries()).map(([region, total]) => ({
      region,
      total,
      center: REGION_CONFIGS[region].zoomCenter,
    }));
  }, [objects, selectedRegion, selectedCulture, zoom]);

  const crowdFigures = useMemo(
    () => buildMapCrowdFigures(mapDisplayObjects, visitedSet, Math.max(mapDisplayObjects.length, 19)),
    [mapDisplayObjects, visitedSet]
  );

  // Pin spread increases slightly on zoom for zero overlap
  const spreadFactor = zoom > 1 ? 1 + (zoom - 1) * 0.08 : 1;

  const unifiedMarkers = useMemo(() => {
    return crowdFigures.map((fig) => {
      const pin = pinByObjectId.get(fig.objectId);
      const regionCfg = isMacroRegion(fig.region) ? REGION_CONFIGS[fig.region] : null;
      const baseX = pin ? pin.x : regionCfg?.arcOrigin[0] ?? 320;
      const baseY = pin ? pin.y : regionCfg?.arcOrigin[1] ?? 260;

      // During active "Ver el viaje", the chosen figure walks along its real origin->museum arc
      if (journeyPlaying && journeyArtwork?.id === fig.objectId && journeyArcGeometry) {
        return {
          fig,
          artwork: objectById.get(fig.objectId) ?? null,
          x: journeyArcGeometry.dot[0],
          y: journeyArcGeometry.dot[1],
          isWalkingJourney: true,
        };
      }

      const [rcx, rcy] = regionCfg?.zoomCenter ?? [baseX, baseY];
      const sx = rcx + (baseX - rcx) * spreadFactor;
      const sy = rcy + (baseY - rcy) * spreadFactor;
      return {
        fig,
        artwork: objectById.get(fig.objectId) ?? null,
        x: sx,
        y: sy,
        isWalkingJourney: false,
      };
    });
  }, [crowdFigures, pinByObjectId, objectById, spreadFactor, journeyPlaying, journeyArtwork, journeyArcGeometry]);

  const activeCrowdFigure: MapCrowdFigure | null = useMemo(
    () => crowdFigures.find((f) => f.id === activeCrowdId) ?? null,
    [crowdFigures, activeCrowdId]
  );
  const activeCrowdArtwork: ArtworkObject | null = useMemo(
    () => (activeCrowdFigure ? objectById.get(activeCrowdFigure.objectId) ?? null : null),
    [activeCrowdFigure, objectById]
  );

  const unresolvedCrowdCount = useMemo(
    () => crowdFigures.filter((f) => f.state !== 'blue').length,
    [crowdFigures]
  );
  const enElMuseoPct = Math.round(
    (unresolvedCrowdCount / Math.max(crowdFigures.length, 1)) * 100
  );

  const originCultures = useMemo(
    () => facets.cultures.map((c) => c.value),
    [facets.cultures]
  );

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, a, [role="button"]')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    panDragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      baseX: pan.x,
      baseY: pan.y,
      moved: false,
    };
    if (zoom > 1) setIsPanning(true);
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!prefersReduced && !isPanning) {
      const rect = e.currentTarget.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
      const ny = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
      setParallaxOffset({ x: nx * 10, y: ny * 8 });
    }

    const d = panDragRef.current;
    if (d.pointerId !== e.pointerId || zoom <= 1) return;
    if (Math.abs(e.clientX - d.startX) > 4 || Math.abs(e.clientY - d.startY) > 4) {
      d.moved = true;
    }
    const maxPan = 160 * (zoom - 1);
    setPan({
      x: clamp(d.baseX + (e.clientX - d.startX), -maxPan, maxPan),
      y: clamp(d.baseY + (e.clientY - d.startY), -maxPan, maxPan),
    });
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = panDragRef.current;
    if (d.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const wasClick = !d.moved;
    d.pointerId = null;
    setIsPanning(false);

    if (wasClick && fullMapOpen) {
      const rect = e.currentTarget.getBoundingClientRect();
      const vx = ((e.clientX - rect.left) / rect.width) * MAP_VIEWBOX.width;
      const vy = ((e.clientY - rect.top) / rect.height) * MAP_VIEWBOX.height;
      setWaypoint({
        x: clamp(vx, 40, MAP_VIEWBOX.width - 40),
        y: clamp(vy, 40, MAP_VIEWBOX.height - 40),
      });
    }
  };

  // Native non-passive wheel listener on mapViewportRef (v5 Fix 4 regression-protected)
  useEffect(() => {
    const el = mapViewportRef.current;
    if (!el) return;

    const onNativeWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 1) return;
      e.preventDefault();
      e.stopPropagation();
      setZoom((prev) => {
        const next = computeWheelZoom(prev, e.deltaY);
        if (next <= 1) setPan({ x: 0, y: 0 });
        return next;
      });
    };

    el.addEventListener('wheel', onNativeWheel, { passive: false });
    return () => el.removeEventListener('wheel', onNativeWheel);
  }, []);

  const openRegionInCollection = (region: RegionName) => {
    recordRegion(region);
    runViewTransition(
      () => navigate(`/collection?region=${encodeURIComponent(region)}`),
      'forward'
    );
  };

  const selectCultureFromMarquee = (culture: string) => {
    const first = objects.find((o) => o.culture === culture);
    if (!first) return;
    setSelectedCulture(culture);
    setSelectedPinId(first.id);
    setJourneyArtwork(null);
    setJourneyPlaying(false);
    setJourneyProgress(0);
    setActiveCrowdId(null);
    if (isMacroRegion(first.region)) {
      setSelectedRegion(first.region);
      const [cx, cy] = REGION_CONFIGS[first.region].zoomCenter;
      setOriginPct([(cx / MAP_VIEWBOX.width) * 100, (cy / MAP_VIEWBOX.height) * 100]);
      setZoom(1.6);
      setPan({ x: 0, y: 0 });
      recordRegion(first.region);
    } else {
      setSelectedRegion(null);
      setOriginPct([50, 50]);
      setZoom(1);
      setPan({ x: 0, y: 0 });
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-8">
      {/* Header + Single Reserved Accent CTA ("Ver el viaje") */}
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between border-b border-[var(--color-border)] pb-5">
        <div className="max-w-3xl space-y-2">
          <p className="font-mono-label text-[var(--color-muted)]">
            [ {tr.map.eyebrow} ]
          </p>
          <h1 className="font-display heading-chapter font-medium leading-[1.02] text-[var(--color-ink)]">
            {tr.map.title}
          </h1>
          <p className="text-sm text-[var(--color-muted)]">
            {tr.map.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            data-testid="ver-el-viaje-btn"
            data-target-object={activeJourneyTarget?.id ?? ''}
            data-target-region={activeJourneyTarget?.region ?? ''}
            onClick={() =>
              journeyPlaying ? setJourneyPlaying(false) : startJourneyPlayback()
            }
            className="btn-journey-accent inline-flex h-11 items-center gap-2 rounded-[8px] px-5 text-sm font-medium shadow-sm cursor-pointer"
          >
            {journeyPlaying ? (
              <>
                <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>Detener viaje</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>
                  Ver el viaje
                  {selectedRegion && selectedRegion !== 'Amazonía'
                    ? ` (${selectedRegion})`
                    : ''}
                </span>
              </>
            )}
          </button>

          <button
            type="button"
            data-testid="map-open-tours-btn"
            onClick={() => setToursOpen(true)}
            className="pressable inline-flex h-11 items-center gap-2 rounded-[8px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] px-3.5 font-mono text-xs text-[var(--color-ink)] hover:border-[var(--color-ink)] cursor-pointer"
          >
            <Compass className="h-3.5 w-3.5 text-[var(--color-accent)]" aria-hidden="true" />
            <span>{tr.tours.ctaOpen}</span>
          </button>

          <button
            type="button"
            onClick={() => setFullMapOpen((v) => !v)}
            className="pressable inline-flex h-11 items-center gap-2 rounded-[8px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] px-3.5 font-mono text-xs text-[var(--color-ink)] hover:border-[var(--color-ink)] cursor-pointer"
          >
            <Expand className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{fullMapOpen ? 'Salir de mapa completo' : 'Mapa completo'}</span>
          </button>
        </div>
      </header>

      {/* MAIN MAP STAGE + PINNED 3-STEP CHAPTER RAIL */}
      <section className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <div
          className={cn(
            'card-surface overflow-hidden p-3 sm:p-4',
            fullMapOpen
              ? 'fixed inset-3 z-50 flex flex-col bg-[var(--color-canvas-elevated)] shadow-[var(--shadow-overlay)]'
              : 'lg:col-span-8 lg:sticky lg:top-20'
          )}
        >
          {/* Edge HUD Toolbar */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] text-[var(--color-muted)]">
              <span className="font-semibold text-[var(--color-ink)]">
                {selectedCulture
                  ? `CULTURA: ${selectedCulture.toUpperCase()}`
                  : selectedRegion
                    ? `REGIÓN: ${selectedRegion.toUpperCase()}`
                    : 'VISTA CONTINENTAL'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {loading && objects.length === 0
                  ? 'CARGANDO CATÁLOGO…'
                  : `${museumGroups.length} ${tr.map.museumsOnMapSuffix} · ${objects.length} ${tr.map.worksLabel}`}
              </span>
              <span aria-hidden="true">·</span>
              <span>{museumBreakdown || 'Rietberg · Cleveland · Birmingham'}</span>
            </div>

            <div className="flex items-center gap-1.5">
              {(selectedRegion !== null || zoom > 1 || selectedCulture !== null || waypoint !== null) && (
                <button
                  type="button"
                  onClick={resetMapView}
                  className="pressable inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--color-ink)]/30 bg-[var(--color-surface)] px-2.5 font-mono text-[11px] font-medium text-[var(--color-ink)] hover:bg-[var(--color-ink)] hover:text-[var(--color-canvas)] cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  <span>Volver al mapa completo</span>
                </button>
              )}

              <div className="inline-flex items-center rounded-[6px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)]">
                <button
                  type="button"
                  onClick={() => adjustZoom(-0.3)}
                  disabled={zoom <= 1}
                  aria-label="Alejar mapa"
                  className="inline-flex h-8 w-8 items-center justify-center text-[var(--color-ink)] hover:bg-[var(--color-surface)] disabled:opacity-35 cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span className="tabular-nums px-1.5 font-mono text-[11px] text-[var(--color-muted)]">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => adjustZoom(0.3)}
                  disabled={zoom >= 2.5}
                  aria-label="Acercar mapa"
                  className="inline-flex h-8 w-8 items-center justify-center text-[var(--color-ink)] hover:bg-[var(--color-surface)] disabled:opacity-35 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              {fullMapOpen && (
                <button
                  type="button"
                  onClick={() => setFullMapOpen(false)}
                  aria-label="Cerrar mapa completo"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] text-[var(--color-ink)] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* Museum-clustered Legend + Optional Guardian Toggle HUD */}
          <div
            data-testid="map-expedition-hud"
            className="mb-3 flex flex-wrap items-center justify-between gap-2.5 rounded-[8px] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 font-mono text-[10px]"
          >
            <p className="text-[var(--color-ink-secondary)]">
              [ {tr.map.museumPinHoverHint} · {museumBreakdown || 'Rietberg · Cleveland · Birmingham'} ]
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="toggle-guardian-pins-btn"
                aria-pressed={guardianMode}
                onClick={() => setGuardianMode((v) => !v)}
                className={cn(
                  'rounded-[5px] border px-2.5 py-0.5 text-[10px] font-medium cursor-pointer transition-colors',
                  guardianMode
                    ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-canvas)]'
                    : 'border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-ink-secondary)] hover:border-[var(--color-ink)]'
                )}
              >
                {guardianMode ? tr.map.guardianHide : tr.map.guardianShow}
              </button>
              <div className="hidden sm:flex items-center gap-1.5">
                <span className="font-semibold tracking-wider text-[var(--color-muted)]">
                  SIN SELLO
                </span>
                <div
                  data-testid="map-en-el-museo-bar"
                  role="progressbar"
                  aria-valuenow={enElMuseoPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Obras aún sin sello de expedición"
                  className="h-2 w-16 overflow-hidden rounded-full bg-[var(--color-surface)] border border-[var(--color-border-strong)]"
                >
                  <div
                    className="h-full bg-[#b52f21] transition-all duration-300"
                    style={{ width: `${enElMuseoPct}%` }}
                  />
                </div>
                <span className="tabular-nums text-[var(--color-ink)]">
                  {unresolvedCrowdCount}/{unifiedMarkers.length}
                </span>
              </div>
              <Link
                to="/games#guardian"
                onClick={(e) => {
                  e.preventDefault();
                  runViewTransition(() => navigate('/games#guardian'), 'forward');
                }}
                className="rounded-[5px] border border-[var(--color-accent)]/40 bg-[var(--color-accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--color-accent)] hover:bg-[var(--color-accent)] hover:text-white transition-colors"
              >
                Jugar Guardián →
              </Link>
            </div>
          </div>

          {/* Interactive Expedition Chart Viewport */}
          <div
            ref={mapViewportRef}
            data-testid="map-viewport"
            data-zoom={zoom.toFixed(1)}
            data-selected-region={selectedRegion ?? 'all'}
            onPointerDown={handleStagePointerDown}
            onPointerMove={handleStagePointerMove}
            onPointerUp={handleStagePointerUp}
            onPointerCancel={handleStagePointerUp}
            onPointerLeave={() => setParallaxOffset({ x: 0, y: 0 })}
            className={cn(
              'expedition-grain relative w-full overflow-hidden rounded-[8px] border border-[var(--color-border)] bg-[#e9e4d8] select-none',
              zoom > 1
                ? isPanning
                  ? 'cursor-grabbing'
                  : 'cursor-grab'
                : fullMapOpen
                  ? 'cursor-crosshair'
                  : 'cursor-default',
              fullMapOpen && 'flex-1'
            )}
            style={
              fullMapOpen
                ? { touchAction: zoom > 1 ? 'none' : 'pan-y' }
                : {
                    aspectRatio: `${MAP_VIEWBOX.width} / ${MAP_VIEWBOX.height}`,
                    touchAction: zoom > 1 ? 'none' : 'pan-y',
                  }
            }
          >
            <motion.div
              animate={{
                scale: zoom,
                x: pan.x,
                y: pan.y,
              }}
              transition={
                isPanning || prefersReduced
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 120, damping: 18 }
              }
              style={{
                transformOrigin: `${originPct[0]}% ${originPct[1]}%`,
              }}
              className="relative h-full w-full"
            >
              <svg
                viewBox={`0 0 ${MAP_VIEWBOX.width} ${MAP_VIEWBOX.height}`}
                role="img"
                aria-label={`Carta de expedición de las Américas con costa Natural Earth, ${objects.length} obras catalogadas y arcos hacia Museum Rietberg, Cleveland Museum of Art, Birmingham Museum of Art y Museo Chileno de Arte Precolombino`}
                className="block h-full w-full"
              >
                <defs>
                  <clipPath id="americas-land-clip">
                    {AMERICAS_LAND_PATHS.map((d, i) => (
                      <path key={i} d={d} />
                    ))}
                  </clipPath>

                  <radialGradient id="ocean-vignette" cx="44%" cy="46%" r="62%">
                    <stop offset="0%" stopColor="#f2eee4" />
                    <stop offset="100%" stopColor="#dfd8c7" />
                  </radialGradient>

                  {/* Fix 1: Soft feathered region tint — zero hard polygon borders */}
                  <filter id="region-feather" x="-15%" y="-15%" width="130%" height="130%">
                    <feGaussianBlur stdDeviation="5" />
                  </filter>

                  {/* Soft diagonal hatch for Amazonía Empty Vitrine (no enclosing stroke box) */}
                  <pattern
                    id="amazonia-hatch"
                    width="9"
                    height="9"
                    patternUnits="userSpaceOnUse"
                    patternTransform="rotate(35)"
                  >
                    <rect width="9" height="9" fill="rgba(89, 86, 79, 0.06)" />
                    <line
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="9"
                      stroke="#59564f"
                      strokeWidth="1"
                      strokeOpacity="0.38"
                    />
                  </pattern>
                  <pattern
                    id="amazonia-hatch-active"
                    width="9"
                    height="9"
                    patternUnits="userSpaceOnUse"
                    patternTransform="rotate(35)"
                  >
                    <rect width="9" height="9" fill="rgba(181, 47, 33, 0.1)" />
                    <line
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="9"
                      stroke="#b52f21"
                      strokeWidth="1.2"
                      strokeOpacity="0.52"
                    />
                  </pattern>
                </defs>

                {/* Archival parchment ocean + lat/long graticule */}
                <rect
                  x="0"
                  y="0"
                  width={MAP_VIEWBOX.width}
                  height={MAP_VIEWBOX.height}
                  fill="url(#ocean-vignette)"
                />

                <g stroke="#c6beab" strokeWidth="0.8" strokeDasharray="2 5">
                  {[120, 240, 360, 480, 600].map((y, idx) => (
                    <g key={`lat-${y}`}>
                      <line x1="0" y1={y} x2={MAP_VIEWBOX.width} y2={y} />
                      <text
                        x="10"
                        y={y - 4}
                        fill="#787165"
                        fontSize="9"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        {['24°N', '8°N', '8°S', '24°S', '40°S'][idx]}
                      </text>
                    </g>
                  ))}
                  {[140, 280, 420, 560, 700].map((x) => (
                    <line key={`lon-${x}`} x1={x} y1="0" x2={x} y2={MAP_VIEWBOX.height} />
                  ))}
                </g>

                {/* Expedition Compass Rose */}
                <g transform="translate(88, 636)" opacity="0.68" pointerEvents="none">
                  <circle
                    cx="0"
                    cy="0"
                    r="30"
                    fill="none"
                    stroke="#59564f"
                    strokeWidth="0.9"
                    strokeDasharray="2 3"
                  />
                  <circle cx="0" cy="0" r="22" fill="none" stroke="#59564f" strokeWidth="0.7" />
                  <polygon points="0,-28 4,-4 0,-8 -4,-4" fill="#141413" />
                  <polygon points="0,28 4,4 0,8 -4,4" fill="#59564f" />
                  <polygon points="28,0 4,-4 8,0 4,4" fill="#59564f" />
                  <polygon points="-28,0 -4,-4 -8,0 -4,4" fill="#59564f" />
                  <text
                    x="0"
                    y="-34"
                    textAnchor="middle"
                    fill="#141413"
                    fontSize="9.5"
                    fontWeight="600"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    N
                  </text>
                </g>

                {/* LAYER 1 (1.0x): Natural Earth 1:110m Americas Land Silhouette */}
                <g
                  style={{
                    transform: prefersReduced
                      ? undefined
                      : `translate(${parallaxOffset.x * 1.0}px, ${parallaxOffset.y * 1.0}px)`,
                    transition: 'transform 180ms ease-out',
                  }}
                >
                  {AMERICAS_LAND_PATHS.map((d, idx) => (
                    <path
                      key={idx}
                      d={d}
                      fill="#d7d0bf"
                      stroke="#888070"
                      strokeWidth="1.2"
                      strokeLinejoin="round"
                    />
                  ))}
                </g>

                {/* LAYER 2 (1.15x): Feathered soft cultural region washes — zero hard polygon borders */}
                <g
                  style={{
                    transform: prefersReduced
                      ? undefined
                      : `translate(${parallaxOffset.x * 1.15}px, ${parallaxOffset.y * 1.15}px)`,
                    transition: 'transform 180ms ease-out',
                  }}
                >
                  <g clipPath="url(#americas-land-clip)">
                    {ALL_REGIONS.map((region) => {
                      const cfg = REGION_CONFIGS[region];
                      const isActive = selectedRegion === region;
                      const isHov = hoveredRegion === region;
                      return (
                        <path
                          key={`overlay-${region}`}
                          data-testid={`region-wash-${region}`}
                          d={cfg.overlayPath}
                          fill={isActive || isHov ? cfg.activeFill : cfg.fill}
                          stroke="none"
                          filter={cfg.isEmptyNextExpedition ? undefined : 'url(#region-feather)'}
                          className="transition-opacity duration-300"
                          opacity={selectedRegion && !isActive && !isHov ? 0.45 : 1}
                        />
                      );
                    })}
                  </g>

                  {ALL_REGIONS.map((region) => {
                    const cfg = REGION_CONFIGS[region];
                    const count = countByRegion.get(region) ?? 0;
                    const isActive = selectedRegion === region;
                    const translatedRegion = translateRegionLabel(region, lang);
                    const labelText = cfg.isEmptyNextExpedition
                      ? `${translatedRegion} · 0`
                      : `${translatedRegion} · ${count}`;
                    const badgeW = Math.max(96, labelText.length * 7.2 + 18);
                    const [bx, by] = cfg.badgePos;

                    return (
                      <g
                        key={`region-hit-${region}`}
                        role="button"
                        tabIndex={0}
                        aria-label={`Seleccionar región ${region}, ${count} ${count === 1 ? 'obra' : 'obras'}`}
                        aria-pressed={isActive}
                        onMouseEnter={() => setHoveredRegion(region)}
                        onMouseLeave={() => setHoveredRegion(null)}
                        onClick={() => selectRegion(region)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            selectRegion(region);
                          }
                        }}
                        className="cursor-pointer outline-none"
                      >
                        {/* Hit target with stroke="none" — never draws a hard polygon box */}
                        <path d={cfg.hitPath} fill="transparent" stroke="none" />

                        <g transform={`translate(${bx - badgeW / 2}, ${by - 12})`}>
                          <rect
                            width={badgeW}
                            height="24"
                            rx="5"
                            fill={isActive ? '#141413' : 'rgba(247, 246, 242, 0.94)'}
                            stroke={isActive ? '#b52f21' : '#bdb8aa'}
                            strokeWidth={isActive ? '1.5' : '1'}
                          />
                          <text
                            x={badgeW / 2}
                            y="16"
                            textAnchor="middle"
                            fill={isActive ? '#f7f6f2' : '#141413'}
                            fontSize="10.5"
                            fontWeight="600"
                            fontFamily="IBM Plex Mono, monospace"
                          >
                            {labelText}
                          </text>
                        </g>
                      </g>
                    );
                  })}
                </g>

                {/* LAYER 3 (1.3x): Origin -> Museum curved arcs + active journey line & dot */}
                <g
                  pointerEvents="none"
                  style={{
                    transform: prefersReduced
                      ? undefined
                      : `translate(${parallaxOffset.x * 1.3}px, ${parallaxOffset.y * 1.3}px)`,
                    transition: 'transform 180ms ease-out',
                  }}
                >
                  {arcEntries.map((arc) => {
                    const hoveredForMuseum = hoveredMuseumId !== null && arc.museumId === hoveredMuseumId;
                    const activeForMuseum = activeMuseumId !== null && arc.museumId === activeMuseumId;
                    const highlightedByMuseum = hoveredForMuseum || activeForMuseum;
                    const highlightedByRegion = selectedRegion !== null && arc.isSelected;
                    const showHighlighted = highlightedByMuseum || highlightedByRegion;
                    const dimmedByOtherFocus =
                      (hoveredMuseumId !== null && !hoveredForMuseum) ||
                      (selectedRegion !== null && !highlightedByRegion && !highlightedByMuseum);

                    return (
                      <path
                        key={`${arc.key}-${selectedRegion ?? 'none'}-${hoveredMuseumId ?? 'none'}-${activeChapterIdx}`}
                        d={arc.d}
                        fill="none"
                        stroke={showHighlighted ? '#b52f21' : arc.color}
                        strokeWidth={showHighlighted ? 2.6 : 1.3}
                        strokeOpacity={
                          showHighlighted
                            ? activeChapterIdx >= 1 || highlightedByMuseum
                              ? 0.94
                              : 0.55
                            : dimmedByOtherFocus
                              ? 0.12
                              : 0.28
                        }
                        strokeDasharray={!showHighlighted ? '4 6' : undefined}
                        className={showHighlighted ? 'map-arc-active' : undefined}
                      />
                    );
                  })}

                  {/* Active "Ver el viaje" arc & traveling indicator dot */}
                  {journeyPlaying && journeyArcGeometry && (
                    <g data-testid="journey-arc-active">
                      <path
                        d={journeyArcGeometry.d}
                        fill="none"
                        stroke="#b52f21"
                        strokeWidth="3"
                        strokeOpacity="0.95"
                      />
                      <circle
                        data-testid="journey-dot"
                        cx={journeyArcGeometry.dot[0]}
                        cy={journeyArcGeometry.dot[1]}
                        r="8"
                        fill="#b52f21"
                        stroke="#ffffff"
                        strokeWidth="2.5"
                      />
                      <circle
                        cx={journeyArcGeometry.dot[0]}
                        cy={journeyArcGeometry.dot[1]}
                        r="14"
                        fill="none"
                        stroke="#b52f21"
                        strokeWidth="1.5"
                        strokeOpacity="0.5"
                      />
                    </g>
                  )}

                  {waypoint && (
                    <g>
                      <path
                        d={buildOriginToMuseumArc(
                          selectedRegion
                            ? REGION_CONFIGS[selectedRegion].arcOrigin
                            : [248, 146],
                          [waypoint.x, waypoint.y],
                          48
                        )}
                        fill="none"
                        stroke="#ec4899"
                        strokeWidth="2.4"
                        strokeDasharray="6 4"
                      />
                      <circle
                        cx={waypoint.x}
                        cy={waypoint.y}
                        r="6"
                        fill="#ec4899"
                        stroke="#ffffff"
                        strokeWidth="2"
                      />
                    </g>
                  )}
                </g>

                {/* Museum destination SVG anchor dots (interactive pin cards live cleanly in the HTML button layer) */}
                {(['cleveland', 'birmingham', 'rietberg', 'mchap'] as const).map((mId) => {
                  const m = MUSEUM_DESTINATIONS[mId];
                  const activeForRegion =
                    selectedRegion !== null && museumsByRegion.get(selectedRegion)?.has(mId);
                  const activeForHover = hoveredMuseumId === mId || activeMuseumId === mId;

                  return (
                    <g
                      key={mId}
                      data-testid={`museum-anchor-${mId}`}
                      transform={`translate(${m.x}, ${m.y})`}
                    >
                      {(zoom > 1.25 || activeForHover) && (
                        <circle
                          cx="0"
                          cy="0"
                          r={activeForHover ? 20 : 15}
                          fill={m.color}
                          fillOpacity="0.16"
                          stroke={activeForHover ? '#b52f21' : m.color}
                          strokeWidth="1.2"
                          strokeDasharray="3 3"
                        />
                      )}
                      <circle
                        cx="0"
                        cy="0"
                        r={activeForRegion || activeForHover ? 8 : 6}
                        fill={activeForRegion || activeForHover ? '#b52f21' : m.color}
                        stroke="#f7f6f2"
                        strokeWidth="2.2"
                      />
                    </g>
                  );
                })}
              </svg>

              {/* PRIMARY CLUSTERED MUSEUM PINS LAYER (1 pin per institution, 0 clutter) */}
              <div
                data-testid="map-museum-layer"
                className="pointer-events-none absolute inset-0"
                aria-label={tr.map.museumLayerAria}
              >
                {museumGroups.map((group) => {
                  const isFocused = hoveredMuseumId === group.id || activeMuseumId === group.id;
                  const activeForRegion =
                    selectedRegion !== null && museumsByRegion.get(selectedRegion)?.has(group.id);
                  const tooltip = `${group.name} — ${group.locationLabel} · ${group.count} ${tr.map.worksLabel} · ${getChannelLabel(group.ingestionChannel, lang)}`;

                  return (
                    <button
                      key={group.id}
                      type="button"
                      data-testid={`museum-pin-${group.id}`}
                      aria-label={tooltip}
                      title={tooltip}
                      onMouseEnter={() => setHoveredMuseumId(group.id)}
                      onMouseLeave={() => setHoveredMuseumId(null)}
                      onFocus={() => setHoveredMuseumId(group.id)}
                      onBlur={() => setHoveredMuseumId((prev) => (prev === group.id ? null : prev))}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveCrowdId(null);
                        setActiveMuseumId(group.id);
                      }}
                      style={{
                        left: `${group.xPct}%`,
                        top: `${group.yPct}%`,
                        transform: `translate(-46%, 12px) scale(${(1 / zoom).toFixed(3)})`,
                      }}
                      className={cn(
                        'pointer-events-auto absolute z-30 flex items-center gap-2 rounded-[8px] border px-2.5 py-1.5 text-left shadow-md transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]',
                        isFocused || activeForRegion
                          ? 'border-[var(--color-accent)] bg-[#141413] text-[#f7f6f2]'
                          : 'border-[var(--color-border-strong)] bg-[rgba(247,246,242,0.96)] text-[#141413] hover:border-[var(--color-accent)]'
                      )}
                    >
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/70"
                        style={{ backgroundColor: isFocused ? '#b52f21' : group.color }}
                        aria-hidden="true"
                      />
                      <span className="min-w-0 leading-tight">
                        <span className="block font-sans text-[11px] font-semibold whitespace-nowrap">
                          {group.shortName}
                        </span>
                        <span
                          className={cn(
                            'block font-mono text-[9px] whitespace-nowrap',
                            isFocused || activeForRegion ? 'text-[#d4d1c9]' : 'text-[#59564f]'
                          )}
                        >
                          {group.city || group.locationLabel}
                        </span>
                      </span>
                      <span
                        data-testid={`museum-pin-count-${group.id}`}
                        className={cn(
                          'ml-0.5 inline-flex items-center justify-center rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums',
                          isFocused || activeForRegion
                            ? 'bg-[#b52f21] text-white'
                            : 'bg-[#141413] text-[#f7f6f2]'
                        )}
                      >
                        {group.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* GUARDIAN INDIVIDUAL FIGURES LAYER (only shown when Guardian mode toggled or journey playing) */}
              {(guardianMode || journeyPlaying) && (
                <div
                  data-testid="map-crowd-layer"
                  className="pointer-events-none absolute inset-0"
                  aria-label={`${unifiedMarkers.length} figuras verificadas en el mapa de origen`}
                >
                  {guardianMode &&
                    regionClusters.map((cluster) => (
                      <button
                        key={`cluster-${cluster.region}`}
                        type="button"
                        data-testid={`map-cluster-${cluster.region}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          selectRegion(cluster.region);
                        }}
                        style={{
                          left: `${(cluster.center[0] / MAP_VIEWBOX.width) * 100}%`,
                          top: `${Math.max(8, (cluster.center[1] / MAP_VIEWBOX.height) * 100 - 8)}%`,
                          transform: `translate(-50%, -50%) scale(${(1 / zoom).toFixed(3)})`,
                        }}
                        className="pointer-events-auto absolute z-30 inline-flex items-center gap-1 rounded-full border border-[var(--color-border-strong)] bg-[#141413]/92 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#f7f6f2] shadow-md hover:border-[var(--color-accent)] cursor-pointer"
                      >
                        <span>{translateRegionLabel(cluster.region, lang)}</span>
                        <span className="text-[#f07465] tabular-nums">{cluster.total}</span>
                      </button>
                    ))}
                  {unifiedMarkers
                    .filter(({ isWalkingJourney }) => guardianMode || isWalkingJourney)
                    .map(({ fig, artwork, x, y, isWalkingJourney }, idx) => {
                      const leftPct = (x / MAP_VIEWBOX.width) * 100;
                      const topPct = (y / MAP_VIEWBOX.height) * 100;
                      const isActive = activeCrowdId === fig.id || selectedPinId === fig.objectId;
                      const regionDimmed = selectedRegion !== null && fig.region !== selectedRegion;
                      const cultureDimmed = selectedCulture !== null && fig.culture !== selectedCulture;
                      const dimmed = !isWalkingJourney && (regionDimmed || cultureDimmed);

                      return (
                        <button
                          key={fig.id}
                          type="button"
                          data-testid="map-crowd-figure"
                          data-crowd-state={fig.state}
                          data-object-id={fig.objectId}
                          data-region={fig.region}
                          aria-label={`${fig.title} — ${fig.culture} (${getCrowdStateLabel(fig.state)})`}
                          aria-expanded={activeCrowdId === fig.id}
                          onMouseEnter={() => setActiveCrowdId(fig.id)}
                          onFocus={() => setActiveCrowdId(fig.id)}
                          onClick={(e) => {
                            e.stopPropagation();
                            const isCoarse =
                              typeof window !== 'undefined' &&
                              window.matchMedia?.('(pointer: coarse)').matches;
                            const wasAlreadySelected = activeCrowdId === fig.id;
                            setSelectedPinId(fig.objectId);
                            setActiveCrowdId(fig.id);
                            setJourneyArtwork(null);
                            setJourneyPlaying(false);
                            setJourneyProgress(0);
                            if (artwork && (!isCoarse || wasAlreadySelected)) {
                              setQuickViewItem(artwork);
                            }
                          }}
                          style={{
                            left: `${leftPct}%`,
                            top: `${topPct}%`,
                            transform: `translate(-50%, -50%) scale(${(1 / zoom).toFixed(3)})`,
                            opacity: dimmed ? 0.24 : 1,
                          }}
                          className={cn(
                            'pointer-events-auto absolute flex h-11 w-11 items-center justify-center rounded-full outline-none cursor-pointer transition-opacity focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]',
                            isWalkingJourney ? 'z-40' : isActive ? 'z-30' : 'z-20'
                          )}
                        >
                          <span
                            className={cn(
                              'inline-flex items-center justify-center',
                              !prefersReduced && 'crowd-bob-2frame'
                            )}
                            style={{ animationDelay: `${(idx % 6) * 0.14}s` }}
                          >
                            <CrowdFigureGlyph
                              motif={fig.motif}
                              state={fig.state}
                              size={40}
                              className={cn(
                                'drop-shadow-[0_2px_4px_rgba(20,20,19,0.38)] transition-transform duration-200',
                                (isActive || isWalkingJourney) && 'scale-120'
                              )}
                            />
                          </span>
                        </button>
                      );
                    })}
                </div>
              )}
            </motion.div>

            {/* Bottom-left Guide Card during "Ver el viaje" (sits over Pacific ocean, keeping Mesoamérica & arcs 100% clear) */}
            {journeyPlaying && journeyArtwork && (
              <motion.aside
                data-testid="journey-guide-card"
                data-journey-object={journeyArtwork.id}
                data-journey-region={journeyArtwork.region}
                initial={prefersReduced ? false : { x: -24, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ duration: 0.35 }}
                className="absolute bottom-3 left-3 z-40 w-[min(305px,calc(100%-1.5rem))] rounded-[10px] border border-white/15 bg-[#141413]/94 p-3.5 text-[#f7f6f2] shadow-[var(--shadow-overlay)] backdrop-blur-md space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-[5px] bg-[#b52f21] font-mono text-[11px] font-bold text-white">
                      AM
                    </span>
                    <span className="font-mono text-[10px] tracking-[0.14em] text-[#f07465] uppercase">
                      BITÁCORA · {journeyArtwork.region.toUpperCase()} · {Math.round(journeyProgress * 100)}%
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setJourneyPlaying(false)}
                    aria-label="Cerrar bitácora de viaje"
                    className="text-[#b8b5ad] hover:text-white cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <p className="font-display text-base font-medium leading-snug">
                  {journeyArtwork.title_es}
                </p>

                <p className="min-h-[3.2rem] font-mono text-[11px] leading-relaxed text-[#d4d1c9]">
                  {typedGuideText}
                  {journeyProgress < 1 && (
                    <span className="ml-0.5 inline-block h-3 w-1.5 bg-[#f07465] align-middle animate-pulse" />
                  )}
                </p>

                <div className="grid grid-cols-3 gap-2 border-t border-white/12 pt-2.5 text-center font-mono text-[10px]">
                  <div className="rounded bg-white/5 px-2 py-1.5">
                    <p className="text-[#b8b5ad]">REGIONES</p>
                    <p className="mt-0.5 text-xs font-semibold text-white tabular-nums">
                      {visitedRegions.length}/4
                    </p>
                  </div>
                  <div className="rounded bg-white/5 px-2 py-1.5">
                    <p className="text-[#b8b5ad]">OBRAS</p>
                    <p className="mt-0.5 text-xs font-semibold text-white tabular-nums">
                      {viewedObjects.length}/{unifiedMarkers.length}
                    </p>
                  </div>
                  <div className="rounded bg-white/5 px-2 py-1.5">
                    <p className="text-[#b8b5ad]">SELLOS</p>
                    <p className="mt-0.5 text-xs font-semibold text-[#f07465] tabular-nums">
                      {visitedRegions.length} ✓
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      runViewTransition(
                        () => navigate(`/object/${encodeURIComponent(journeyArtwork.id)}`),
                        'forward'
                      )
                    }
                    className="font-mono text-[11px] text-[#f07465] hover:underline cursor-pointer"
                  >
                    Abrir expediente completo →
                  </button>
                </div>
              </motion.aside>
            )}

            {/* Unified Figure Speech Bubble + Thumbnail Preview */}
            {activeCrowdFigure && activeCrowdArtwork && (
              <aside
                data-testid="crowd-speech-bubble"
                role="region"
                aria-label="Dato verificado de la figura en el mapa"
                className="absolute bottom-3 left-3 z-40 w-[min(370px,calc(100%-1.5rem))] rounded-[10px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)]/98 p-3.5 shadow-[var(--shadow-overlay)] space-y-2.5"
              >
                <div className="flex items-start gap-3">
                  <img
                    src={healWikimediaUrl(activeCrowdArtwork.image_thumb_400)}
                    onError={(e) => {
                      if (activeCrowdArtwork.image_fallback) {
                        e.currentTarget.src = activeCrowdArtwork.image_fallback;
                      }
                    }}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="h-16 w-16 shrink-0 rounded-[6px] object-cover bg-[var(--color-surface)] border border-[var(--color-border)]"
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--color-muted)] truncate">
                        {getCrowdStateLabel(activeCrowdFigure.state)} · {activeCrowdFigure.culture}
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveCrowdId(null)}
                        aria-label="Cerrar globo de dato"
                        className="rounded p-0.5 text-[var(--color-muted)] hover:bg-[var(--color-surface)] hover:text-[var(--color-ink)] cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    <p className="font-display text-sm font-medium text-[var(--color-ink)] leading-snug line-clamp-2">
                      {activeCrowdFigure.title}
                    </p>
                    <p className="font-mono text-[10px] text-[var(--color-muted)]">
                      {activeCrowdArtwork.date_label} · {activeCrowdFigure.museumName}
                    </p>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-[var(--color-ink)]">
                  “{activeCrowdFigure.factBubble}”
                </p>
                <p className="font-mono text-[10px] leading-relaxed text-[var(--color-muted)]">
                  {activeCrowdFigure.gapNote}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border)] pt-2">
                  <button
                    type="button"
                    data-testid="crowd-open-ficha-btn"
                    onClick={() =>
                      runViewTransition(
                        () =>
                          navigate(
                            `/object/${encodeURIComponent(activeCrowdFigure.objectId)}#ficha-transparente`
                          ),
                        'forward'
                      )
                    }
                    className="font-mono text-[11px] font-semibold text-[var(--color-accent)] hover:underline cursor-pointer"
                  >
                    Abrir ficha transparente →
                  </button>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setQuickViewItem(activeCrowdArtwork)}
                      className="font-mono text-[10px] font-medium text-[var(--color-muted)] hover:text-[var(--color-ink)] cursor-pointer"
                    >
                      Vista rápida
                    </button>
                    <button
                      type="button"
                      onClick={() => startJourneyPlayback(activeCrowdArtwork)}
                      className="font-mono text-[10px] font-medium text-[var(--color-ink)] hover:text-[var(--color-accent)] cursor-pointer"
                    >
                      Ver su viaje →
                    </button>
                  </div>
                </div>
              </aside>
            )}

            {/* Edge HUD hint bottom-right */}
            <div className="pointer-events-none absolute bottom-3 right-3 hidden items-center gap-1.5 rounded-[6px] bg-[var(--color-canvas-elevated)]/90 px-2.5 py-1 font-mono text-[10px] text-[var(--color-muted)] sm:inline-flex">
              <MapPin className="h-3 w-3" aria-hidden="true" />
              <span>
                {fullMapOpen
                  ? 'Haz clic en el mapa para fijar un punto de ruta'
                  : zoom > 1
                    ? 'Arrastra para desplazarte'
                    : 'Toca una figurita o región · Ver el viaje'}
              </span>
            </div>
          </div>

          <p
            data-testid="map-wheel-hint"
            className="mt-2 font-mono text-[10px] text-[var(--color-muted)] tracking-[0.04em]"
          >
            [ Rueda sobre el mapa: zoom · Arrastrar: desplazar · Fuera del mapa: scroll de página ]
          </p>

          {/* Origins Marquee at the map base: click filters map */}
          <div
            aria-label="Culturas de origen"
            className="marquee-pause-on-hover mt-3 overflow-hidden border-t border-[var(--color-border)] pt-2.5"
          >
            <div className="marquee-track flex items-center gap-2">
              {[...originCultures, ...originCultures].map((culture, idx) => {
                const active = selectedCulture === culture;
                return (
                  <button
                    key={`${culture}-${idx}`}
                    type="button"
                    onClick={() => selectCultureFromMarquee(culture)}
                    className={cn(
                      'pressable inline-flex items-center gap-2 rounded-[5px] px-2.5 py-1 font-mono text-[11px] whitespace-nowrap cursor-pointer',
                      active
                        ? 'bg-[var(--color-ink)] text-[var(--color-canvas)]'
                        : 'text-[var(--color-muted)] hover:bg-[var(--color-surface)] hover:text-[var(--color-ink)]'
                    )}
                  >
                    <span>{culture}</span>
                    <span aria-hidden="true" className="opacity-35">
                      ●
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT RAIL: 3-Step Chapter + Regions + Amazonía Empty Vitrine */}
        <div className="space-y-4 lg:col-span-4">
          <div className="card-surface p-4 space-y-2">
            <p className="font-mono-label text-[10px] text-[var(--color-muted)]">
              [ LECTURA EN 3 CAPÍTULOS ]
            </p>
            <div className="space-y-1.5">
              {PINNED_CHAPTERS.map((ch, idx) => {
                const open = activeChapterIdx === idx;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      setActiveChapterIdx(idx);
                      if (idx === 1 && !journeyPlaying) startJourneyPlayback();
                    }}
                    aria-expanded={open}
                    className={cn(
                      'w-full rounded-[7px] border px-3 py-2.5 text-left transition-colors cursor-pointer',
                      open
                        ? 'border-[var(--color-ink)] bg-[var(--color-surface)] text-[var(--color-ink)]'
                        : 'border-transparent text-[var(--color-muted)] hover:bg-[var(--color-surface)]/50'
                    )}
                  >
                    <p className="font-mono text-xs font-semibold">{ch.title}</p>
                    {open && (
                      <p className="mt-1 text-xs leading-relaxed text-[var(--color-ink-secondary)]">
                        {ch.summary}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Regions selector */}
          <div className="space-y-2.5" role="group" aria-label="Seleccionar región cultural">
            {facets.regions
              .filter((r): r is { value: RegionName; count: number } => isMacroRegion(r.value))
              .map(({ value, count }) => {
                const active = selectedRegion === value;
                const cfg = REGION_CONFIGS[value];

                if (cfg.isEmptyNextExpedition && count === 0) {
                  return (
                    <div
                      key={value}
                      data-testid="amazonia-empty-vitrine"
                      className={cn(
                        'rounded-[10px] border-2 border-dashed p-4 transition-colors',
                        active
                          ? 'border-[var(--color-accent)] bg-[var(--color-canvas-elevated)]'
                          : 'border-[var(--color-border-strong)] bg-[var(--color-surface)]/45'
                      )}
                    >
                      <button
                        type="button"
                        data-testid={`region-btn-${value}`}
                        onClick={() => selectRegion(value)}
                        aria-pressed={active}
                        className="w-full text-left cursor-pointer space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] tracking-[0.16em] text-[var(--color-muted)] uppercase">
                            VITRINA VACÍA · 0 OBRAS VERIFICADAS
                          </span>
                          <span className="font-mono text-[10px] text-[var(--color-accent)]">
                            {value}
                          </span>
                        </div>
                        <div className="flex h-16 items-center justify-center rounded-[6px] border border-dashed border-[var(--color-border-strong)] bg-[var(--color-canvas)]/75">
                          <span className="font-display text-sm italic text-[var(--color-muted)]">
                            Espacio reservado para patrimonio amazónico CC0
                          </span>
                        </div>
                      </button>
                      <Link
                        to="/museums"
                        onClick={(e) => {
                          e.preventDefault();
                          runViewTransition(() => navigate('/museums'), 'forward');
                        }}
                        className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-ink)] hover:underline"
                      >
                        <span>¿Qué museo debería llenar esta vitrina? Ver Para los museos</span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      </Link>
                    </div>
                  );
                }

                return (
                  <div
                    key={value}
                    className={cn(
                      'rounded-[10px] border transition-colors',
                      active
                        ? 'border-[var(--color-ink)] bg-[var(--color-canvas-elevated)] shadow-[var(--shadow-card)]'
                        : 'border-[var(--color-border)] bg-[var(--color-canvas-elevated)]/75 hover:border-[var(--color-border-strong)]'
                    )}
                  >
                    <button
                      type="button"
                      data-testid={`region-btn-${value}`}
                      onClick={() => selectRegion(value)}
                      aria-pressed={active}
                      className="pressable w-full p-4 text-left cursor-pointer"
                    >
                      <div className="flex items-baseline justify-between gap-3">
                        <h2 className="font-display text-xl font-medium text-[var(--color-ink)]">
                          {value}
                        </h2>
                        <span className="font-mono tabular-nums text-xs text-[var(--color-muted)]">
                          {count} {count === 1 ? 'obra' : 'obras'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--color-muted)]">{cfg.subtitle}</p>
                    </button>
                  </div>
                );
              })}

            {(countByRegion.get('Región por definir') ?? 0) > 0 && (
              <div className="rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface)]/45 p-3.5 text-xs flex items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="font-mono text-[10px] uppercase text-[var(--color-muted)]">
                    SIN REGIÓN DECLARADA EN ORIGEN
                  </p>
                  <p className="text-[var(--color-ink-secondary)]">
                    {countByRegion.get('Región por definir')} piezas catalogadas conservan «Región por definir» sin ubicarse artificialmente en Andes.
                  </p>
                </div>
                <Link
                  to="/collection?region=Regi%C3%B3n+por+definir"
                  onClick={(e) => {
                    e.preventDefault();
                    runViewTransition(
                      () => navigate('/collection?region=Regi%C3%B3n+por+definir'),
                      'forward'
                    );
                  }}
                  className="shrink-0 font-mono text-[11px] font-medium text-[var(--color-accent)] hover:underline whitespace-nowrap"
                >
                  Ver lista →
                </Link>
              </div>
            )}
          </div>

          {selectedRegion && selectedRegion !== 'Amazonía' && (
            <Button
              variant="primary"
              size="lg"
              className="w-full"
              onClick={() => openRegionInCollection(selectedRegion)}
            >
              <span>Explorar {selectedRegion} en la colección</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          )}
        </div>
      </section>

      {/* Horizontal 4-object river preview */}
      <section aria-labelledby="region-preview-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--color-border)] pb-3">
          <div>
            <p className="font-mono-label text-[10px] text-[var(--color-muted)]">
              [ RÍO DE OBRAS · PAUSA AL PASAR EL CURSOR ]
            </p>
            <h2
              id="region-preview-heading"
              className="mt-1 font-display text-2xl font-medium text-[var(--color-ink)] sm:text-3xl"
            >
              {selectedCulture
                ? `Piezas ${selectedCulture}`
                : selectedRegion
                  ? `Obras de ${selectedRegion}`
                  : 'Destacadas en la carta'}
            </h2>
          </div>
          {selectedRegion && previewObjects.length > 0 && (
            <button
              type="button"
              onClick={() => openRegionInCollection(selectedRegion)}
              className="inline-flex items-center gap-1 font-mono text-xs text-[var(--color-ink)] hover:underline cursor-pointer"
            >
              <span>Ver todas ({countByRegion.get(selectedRegion) ?? 0})</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {loading && objects.length === 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="card-surface h-[240px] animate-pulse bg-[var(--color-surface)]/70"
              />
            ))}
          </div>
        ) : previewObjects.length > 0 ? (
          <div className="marquee-pause-on-hover overflow-hidden py-1">
            <div
              className={cn(
                previewObjects.length >= 3 && !prefersReduced
                  ? 'marquee-track-slow flex gap-4'
                  : 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'
              )}
            >
              {(previewObjects.length >= 3 && !prefersReduced
                ? [...previewObjects.slice(0, 4), ...previewObjects.slice(0, 4)]
                : previewObjects.slice(0, 4)
              ).map((item, idx) => (
                <article
                  key={`${item.id}-${idx}`}
                  className="card-surface w-[270px] shrink-0 overflow-hidden sm:w-[290px]"
                >
                  <button
                    type="button"
                    onClick={() => startJourneyPlayback(item)}
                    className="group block w-full text-left cursor-pointer"
                  >
                    <ArtworkImage
                      src={item.image_thumb_400}
                      fullSrc={item.image_full}
                      fallbackSrc={item.image_fallback}
                      alt={item.title_es}
                      dominantTone={item.dominant_tone}
                      variant="card"
                      aspectClassName="aspect-[4/3]"
                      imgClassName="transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                    <div className="p-3.5 space-y-1">
                      <p className="font-mono text-[10px] text-[var(--color-muted)]">
                        {item.culture} · {item.date_label}
                      </p>
                      <h3 className="font-display text-base font-medium text-[var(--color-ink)] line-clamp-1">
                        {item.title_es}
                      </h3>
                      <p className="font-mono text-[10px] text-[var(--color-accent)] flex items-center gap-1 pt-0.5">
                        <Compass className="h-3 w-3" aria-hidden="true" />
                        <span>
                          Trazar viaje → {MUSEUM_DESTINATIONS[item.museum.id]?.city ?? item.museum.country}
                        </span>
                      </p>
                    </div>
                  </button>
                </article>
              ))}
            </div>
          </div>
        ) : (
          (() => {
            const amazoniaCount = countByRegion.get('Amazonía') ?? 0;
            return (
              <div className="rounded-[12px] border-2 border-dashed border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] p-8 text-center space-y-3">
                <p className="font-mono-label text-[var(--color-accent)]">
                  {amazoniaCount === 0
                    ? '[ VITRINA VACÍA · AMAZONÍA · 0 OBRAS VERIFICADAS ]'
                    : `[ VITRINA AMAZÓNICA · ${amazoniaCount} ${amazoniaCount === 1 ? 'OBRA VERIFICADA' : 'OBRAS VERIFICADAS'} ]`}
                </p>
                <p className="mx-auto max-w-xl font-display text-2xl font-medium text-[var(--color-ink)]">
                  {amazoniaCount === 0
                    ? 'Ninguno de los museos aliados publica todavía una pieza amazónica CC0 con inventario verificable.'
                    : 'Explora las piezas amazónicas verificadas en acceso abierto o consulta cómo ampliar esta colección.'}
                </p>
                <p className="mx-auto max-w-xl text-sm text-[var(--color-muted)]">
                  Diseñamos esta vitrina abierta para documentar con honestidad la presencia o ausencia real del patrimonio amazónico en acceso abierto.
                </p>
                <div className="pt-2">
                  <Link
                    to="/museums"
                    onClick={(e) => {
                      e.preventDefault();
                      runViewTransition(() => navigate('/museums'), 'forward');
                    }}
                    className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[var(--color-ink)] underline underline-offset-4"
                  >
                    <span>Ver requisitos de integración en Para los museos</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            );
          })()
        )}
      </section>

      <QuickViewDrawer artwork={quickViewItem} onClose={() => setQuickViewItem(null)} />
      <MuseumCatalogDrawer
        museum={activeMuseumGroup}
        onClose={() => setActiveMuseumId(null)}
      />
      <CuratedToursModal open={toursOpen} onClose={() => setToursOpen(false)} />
    </div>
  );
}
