import { detailDescription, dimensionsLang, dimensionsMissing } from '../../lib/copy-detail-data';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@ui-sdk/react/tabs';
import { Dialog, DialogTrigger } from '@ui-sdk/react/dialog';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  Layers,
  Maximize2,
  Share2,
  RotateCw,
} from 'lucide-react';
import { useCollection } from '../context/CollectionContext';
import { getRelatedObjects } from '../../lib/collection';
import { buildResponsiveImageSources } from '../../lib/images';
import { runViewTransition } from '../../lib/view-transition';
import { museumProfile } from '../../lib/museums';
import {
  computeDisplayedImageRect,
  studioLayerPreset,
  objectLayerView,
  objectBoxFor,
  isStudioPhoto,
  focalLayers,
  mapImageBoxToStagePct,
  mapImageOriginToStagePct,
  type FocalLayerId,
} from '../../lib/focal';
import { ArtworkCard } from '../components/ArtworkCard';
import { Passport, usePassport } from '../components/Passport';
import { PassingBarTitle, ScrollPaintedText } from '../components/motion/ScrollPaintedText';
import { ExpeditionThread, JourneyArrivalFoot } from '../components/ExpeditionThread';
import { LookingRoomZoom } from '../components/LookingRoomZoom';
import {
  buildFirstPersonDetailChapters,
  buildTransparentCardData,
  computeDetailJourneyState,
} from '../../lib/detail-journey';
import { cn } from '../../lib/utils';
import { AudioNarrationButton } from '../components/detail/AudioNarrationButton';
import { CommunityVoices } from '../components/detail/CommunityVoices';
import { buildTransparencySeals, transparencySealsCopy } from '../../lib/transparency-seals';
import { hasInventory, isPublicDomainLicense, photoSourceLink, primarySourceLink } from '../../lib/attribution';
import { useLanguage } from '../context/LanguageContext';
import {
  detailCopy,
  inventoryClauseLang,
  inventoryTagLang,
  layerLabel,
  licenseStatementLang,
  journeyArrivalPlace,
  museumPlaceLang,
  sourceLinkLabel,
} from '../../lib/copy-detail';
import { translateCulture,
  localizedTitle,
  translateObjectType,
  translateCultureRegion,
  translateEraName,
  translateEraSuffix,
  translateMaterial,
  translatePlace,
} from '../../lib/i18n-data';

const PARALLAX_EASE = [0.7, 0.05, 0.13, 1] as const;

export function ObjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { state } = useLocation();
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();
  const { objects, savedIds, toggleSave, loading, syncing, syncFailed, retrySync } = useCollection();
  const { recordObject } = usePassport();
  const { lang } = useLanguage();
  const k = detailCopy(lang);

  const [activeLayer, setActiveLayer] = useState<FocalLayerId>('superficie');
  const [zoomOpen, setZoomOpen] = useState(false);
  const [copiedCitation, setCopiedCitation] = useState(false);
  const [sharedLink, setSharedLink] = useState(false);
  const [fichaFlipped, setFichaFlipped] = useState(false);
  const [journeyProgress, setJourneyProgress] = useState(0.05);
  const fichaFrontButtonRef = useRef<HTMLButtonElement>(null);
  const fichaBackButtonRef = useRef<HTMLButtonElement>(null);
  const fichaFocusPending = useRef(false);

  // Fix 4 (v7): Ref for whole journey section
  const journeySectionRef = useRef<HTMLElement | null>(null);

  // Fix 6: Measure stage & natural image dimensions to compute exact object-contain displayed rect
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState({ width: 680, height: 470 });
  const [naturalSize, setNaturalSize] = useState({ width: 0, height: 0 });
  const mainImageRef = useRef<HTMLImageElement>(null);
  const [imgSrcOverride, setImgSrcOverride] = useState<string | null>(null);

  const artwork = useMemo(
    () => objects.find((o) => o.id === id) ?? null,
    [objects, id]
  );

  // Q14: al aparecer un estado de error, el foco va a su título para que se anuncie.
  const focusOnMount = useCallback((el: HTMLElement | null) => { el?.focus(); }, []);

  useLayoutEffect(() => {
    if (!fichaFocusPending.current) return;
    fichaFocusPending.current = false;
    const visibleButton = fichaFlipped ? fichaBackButtonRef : fichaFrontButtonRef;
    visibleButton.current?.focus({ preventScroll: true });
  }, [fichaFlipped]);

  const flipFicha = () => {
    fichaFocusPending.current = true;
    setFichaFlipped(!fichaFlipped);
  };

  // Fix 4 (v7): Measure whole journey section directly against viewport geometry (re-attaches after artwork loads)
  // for strictly monotonic scroll-driven pathLength (0->1) and activeStep (0->1->2->3).
  useEffect(() => {
    let rafId = 0;
    const syncJourney = () => {
      rafId = 0;
      const el = journeySectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const startY = vh * 0.88;
      const endY = vh * 0.45 - rect.height;
      const raw = (startY - rect.top) / Math.max(1, startY - endY);
      setJourneyProgress(Math.max(0, Math.min(1, raw)));
    };
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(syncJourney);
    };
    syncJourney();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [artwork?.id]);

  const related = useMemo(
    () => (artwork ? getRelatedObjects(artwork, objects, 4) : []),
    [artwork, objects]
  );

  const detailSpec = useMemo(() => {
    if (!artwork) return null;
    return buildResponsiveImageSources({
      thumbUrl: artwork.image_thumb_400,
      fullUrl: artwork.image_full,
      fallbackUrl: artwork.image_fallback,
      variant: 'detail',
    });
  }, [artwork]);

  useEffect(() => {
    setZoomOpen(false);
  }, [id]);

  useEffect(() => {
    setActiveLayer('superficie');
    setFichaFlipped(false);
    setJourneyProgress(0.05);
    // Una foto ya en caché dispara `load` antes de este efecto: se lee su tamaño aquí para no
    // perder las zonas de lectura al volver a una pieza (T-083).
    const img = mainImageRef.current;
    setNaturalSize(
      img?.complete && img.naturalWidth > 0
        ? { width: img.naturalWidth, height: img.naturalHeight }
        : { width: 0, height: 0 }
    );
    setImgSrcOverride(null);
  }, [id]);

  const region = artwork?.region;
  useEffect(() => {
    if (id && region) recordObject(id, region);
  }, [id, region, recordObject]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const sync = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        setStageSize({ width: r.width, height: r.height });
      }
    };
    sync();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(sync);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', sync);
    return () => window.removeEventListener('resize', sync);
  }, [artwork?.id]);

  // Exact displayed image rect & strictly clamped focal zone box + zoom origin
  const displayedRect = useMemo(
    () =>
      computeDisplayedImageRect(
        stageSize.width,
        stageSize.height,
        naturalSize.width,
        naturalSize.height
      ),
    [stageSize.width, stageSize.height, naturalSize.width, naturalSize.height]
  );

  // Dos vías, ambas rotuladas «zona de lectura» (lib/focal.ts):
  //  1. foto de estudio (lista blanca): presets genéricos de la capa;
  //  2. foto de escena con recuadro de objeto dibujado a mano (data/photo-object-boxes.json):
  //     las zonas caen dentro de ese recuadro.
  // Las zonas dependen de la foto oficial de la pieza (`image_full`), no de la copia que se esté
  // mostrando: si la original no carga y entra la copia de respaldo (el mismo retrato del museo en
  // Wikimedia Commons), las capas siguen funcionando. Las zonas son fracciones de la imagen mostrada.
  const zoneImage = artwork ? artwork.image_full : undefined;
  const studioPreset = artwork
    ? studioLayerPreset(artwork.museum.id, zoneImage, activeLayer, naturalSize.width, naturalSize.height)
    : undefined;
  const objectView =
    artwork && !studioPreset && naturalSize.width > 0
      ? objectLayerView(artwork.id, zoneImage, activeLayer, displayedRect, stageSize.width, stageSize.height)
      : undefined;
  const hasZone = Boolean(studioPreset || objectView);
  const zonesAvailable = artwork
    ? isStudioPhoto(artwork.museum.id, zoneImage) || Boolean(objectBoxFor(artwork.id, zoneImage))
    : false;
  const focalBoxStyle = studioPreset
    ? mapImageBoxToStagePct(studioPreset.boxFrac, displayedRect, stageSize.width, stageSize.height)
    : objectView?.boxStagePct;
  const focalImageStyle = studioPreset
    ? {
        transform: `scale(${studioPreset.scale})`,
        transformOrigin: mapImageOriginToStagePct(studioPreset.originFrac, displayedRect, stageSize.width, stageSize.height),
      }
    : objectView
      ? { transform: `scale(${objectView.scale})`, transformOrigin: objectView.originPct }
      : undefined;

  if (loading || (!artwork && syncing)) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-[520px] animate-pulse rounded-[12px] bg-[var(--color-surface)]" />
      </div>
    );
  }

  if (!artwork && syncFailed) {
    // La API falló: la ficha puede existir. No se afirma que no exista.
    return (
      <div role="alert" className="mx-auto max-w-3xl px-4 py-20 text-center space-y-4">
        <p className="font-mono-label text-[var(--color-muted)]">{k.states.catalogUnavailable}</p>
        <h1 ref={focusOnMount} tabIndex={-1} className="font-display text-3xl font-medium outline-none">
          {k.states.catalogFailTitle}
        </h1>
        <p className="text-sm text-[var(--color-muted)]">
          {k.states.catalogFailBody(objects.length)}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={retrySync}
            className="pressable inline-flex h-11 items-center gap-2 rounded-[8px] bg-[var(--color-ink)] px-5 text-sm font-medium text-[var(--color-canvas)] cursor-pointer"
          >
            <span>{k.states.retry}</span>
          </button>
          <button
            type="button"
            onClick={() => runViewTransition(() => navigate('/collection'), 'back')}
            className="pressable inline-flex h-11 items-center gap-2 rounded-[8px] border border-[var(--color-border-strong)] px-5 text-sm font-medium text-[var(--color-ink)] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{k.states.backToCollection}</span>
          </button>
        </div>
      </div>
    );
  }

  if (!artwork || !detailSpec) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center space-y-4">
        <p className="font-mono-label text-[var(--color-muted)]">{k.states.notFoundEyebrow}</p>
        <h1 className="font-display text-3xl font-medium">{k.states.notFoundTitle}</h1>
        <button
          type="button"
          onClick={() => runViewTransition(() => navigate('/collection'), 'back')}
          className="pressable inline-flex h-11 items-center gap-2 rounded-[8px] bg-[var(--color-ink)] px-5 text-sm font-medium text-[var(--color-canvas)] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{k.states.backToCollection}</span>
        </button>
      </div>
    );
  }

  const isSaved = savedIds.has(artwork.id);
  const activeImgSrc = imgSrcOverride ?? detailSpec.src;

  const museumCity = museumPlaceLang(artwork.museum, lang);
  const wikidataUrl = artwork.wikidata_qid
    ? `https://www.wikidata.org/wiki/${artwork.wikidata_qid}`
    : null;

  // T-053: título y vocabulario controlado según idioma; los datos de museo van tal cual.
  const titleInfo = localizedTitle(artwork, lang);
  const dateLabel = translateEraSuffix(artwork.date_label, lang);
  const regionLabel = translateCultureRegion(artwork.region, lang);
  const cultureLabel = translateCulture(artwork.culture, lang);
  const eraLabel = translateEraName(artwork.era, lang);
  const dimensions = dimensionsLang(artwork.dimensions, lang);
  const measured = !dimensionsMissing(artwork.dimensions);
  const materialLabel = translateMaterial(artwork.material, lang);
  const placeLabel = translatePlace(artwork.place_of_origin, lang);
  const invTag = inventoryTagLang(artwork, lang);
  const invClause = inventoryClauseLang(artwork, lang);
  const licenseStmt = licenseStatementLang(artwork, lang);
  const description = detailDescription(artwork, lang);
  const originalCode = artwork.title_original_lang.toUpperCase();

  // Verified per-layer facts (also powers Fix 10a "El taller de la pieza")
  const t = k.taller;
  const layerFacts: Record<
    FocalLayerId,
    { step: string; title: string; field: string; detail: string; workshopNote: string }
  > = {
    superficie: {
      step: '01',
      title: t.titles.superficie,
      field: `${translateObjectType(artwork.object_type, lang)} · ${cultureLabel}`,
      detail: t.surfaceDetail(licenseStmt),
      workshopNote: t.surfaceNote(titleInfo.text),
    },
    material: {
      step: '02',
      title: t.titles.material,
      field: materialLabel,
      detail: measured ? t.dimensionsRecorded(dimensions) : dimensions || t.dimensionsAbsent,
      workshopNote: t.materialNote(materialLabel, measured ? dimensions : null),
    },
    tecnica: {
      step: '03',
      title: t.titles.tecnica,
      field: eraLabel === dateLabel ? dateLabel : `${eraLabel} · ${dateLabel}`,
      detail: t.techniqueDetail(regionLabel, placeLabel),
      workshopNote: t.techniqueNote(cultureLabel, dateLabel, placeLabel),
    },
    inscripcion: {
      step: '04',
      title: t.titles.inscripcion,
      field: t.inscriptionField(originalCode, artwork.title_original),
      detail: t.inscriptionDetail(hasInventory(artwork), artwork.inventory_number, artwork.wikidata_qid),
      workshopNote: t.inscriptionNote(artwork.museum.name, museumCity, invClause),
    },
  };

  const isValdivia = artwork.id === 'rietberg-2025-614' || artwork.id === 'rietberg-2025-616';
  const isChimu = artwork.id === 'rietberg-2025-424';
  const unknownItems: string[] = [
    k.unknown.coordinates,
    ...(measured ? [] : [k.unknown.dimensions]),
    ...(isValdivia ? [k.unknown.valdivia] : []),
    ...(isChimu ? [k.unknown.chimu] : []),
    ...(artwork.title_original_lang === 'de' ? [k.unknown.germanTitle(artwork.title_original)] : []),
  ];

  const marqueeFacts = [
    artwork.museum.name.toUpperCase(),
    invTag.toUpperCase(),
    dateLabel.toUpperCase(),
    artwork.license.toUpperCase(),
    artwork.wikidata_qid ? `WIKIDATA ${artwork.wikidata_qid}` : k.head.marqueeCulture(cultureLabel.toUpperCase()),
  ];

  const sourceLink = primarySourceLink(artwork);
  const photoLink = photoSourceLink(artwork);

  const handleCopyCitation = () => {
    const citation = k.citation(
      titleInfo.text,
      cultureLabel,
      dateLabel,
      artwork.museum.name,
      hasInventory(artwork) ? artwork.inventory_number : '',
      artwork.source_url
    );
    navigator.clipboard?.writeText(citation).catch(() => undefined);
    setCopiedCitation(true);
    window.setTimeout(() => setCopiedCitation(false), 2200);
  };

  // Idea de cita/compartir del equipo (Anghelo, f54e985): Web Share si existe; si no, copia el enlace de la ficha.
  const handleShare = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : artwork.source_url;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: `${titleInfo.text} · Amatohtli`, url });
        return;
      } catch (err) {
        if ((err as DOMException)?.name === 'AbortError') return;
      }
    }
    navigator.clipboard?.writeText(url).catch(() => undefined);
    setSharedLink(true);
    window.setTimeout(() => setSharedLink(false), 2200);
  };

  const focusWorkshopLayer = (layerId: FocalLayerId) => {
    setActiveLayer(layerId);
    stageRef.current?.scrollIntoView({
      behavior: prefersReduced ? 'auto' : 'smooth',
      block: 'center',
    });
  };

  const displayedRectAttr = `${Math.round(displayedRect.x)},${Math.round(displayedRect.y)},${Math.round(displayedRect.width)},${Math.round(displayedRect.height)}`;

  return (
    <div className="bg-[var(--color-canvas)] text-[var(--color-ink)]">
      {/* =====================================================================
          HERO STAGE + IMAGE-RECT FOCAL ENGINE + BLURRED ARTWORK MATTE (Fix 6)
         ===================================================================== */}
      <section aria-label={k.hud.roomAria} className="relative bg-[#141413] text-[#f7f6f2]">
        {/* Top Edge HUD */}
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8 border-b border-white/10">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => runViewTransition(() => {
                if (state?.fromCollection?.key) navigate(-1);
                else navigate('/collection');
              }, 'back')}
              className="pressable inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-white/20 bg-white/5 px-3 font-mono text-[11px] text-[#f7f6f2] hover:bg-white/15 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{k.hud.collection}</span>
            </button>
            <span className="font-mono text-[11px] text-[#b8b5ad]">
              {artwork.museum.name} · {invTag.toUpperCase()}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => toggleSave(artwork.id)}
              aria-pressed={isSaved}
              className={cn(
                'pressable inline-flex h-9 items-center gap-1.5 rounded-[6px] border px-3 font-mono text-[11px] cursor-pointer',
                isSaved
                  ? 'border-[#f7f6f2] bg-[#f7f6f2] text-[#141413]'
                  : 'border-white/20 bg-white/5 text-[#f7f6f2] hover:bg-white/15'
              )}
            >
              <Bookmark className={cn('h-3.5 w-3.5', isSaved && 'fill-current')} aria-hidden="true" />
              <span>{isSaved ? k.hud.saved : k.hud.save}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyCitation}
              className="pressable inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-white/20 bg-white/5 px-3 font-mono text-[11px] text-[#f7f6f2] hover:bg-white/15 cursor-pointer"
            >
              {copiedCitation ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedCitation ? k.hud.cited : k.hud.cite}</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              aria-label={sharedLink ? k.hud.shared : k.hud.shareAria}
              className="pressable inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-white/20 bg-white/5 px-3 font-mono text-[11px] text-[#f7f6f2] hover:bg-white/15 cursor-pointer"
            >
              {sharedLink ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Share2 className="h-3.5 w-3.5" aria-hidden="true" />}
              <span className="sr-only sm:not-sr-only">{sharedLink ? k.hud.shared : k.hud.share}</span>
            </button>
            <span className="sr-only" role="status" aria-live="polite">{sharedLink ? k.hud.shared : ''}</span>

            <Dialog open={zoomOpen} onOpenChange={setZoomOpen}>
              <DialogTrigger
                data-testid="detail-zoom-open-btn"
                className="btn-journey-accent inline-flex h-9 items-center gap-1.5 rounded-[6px] px-3 font-mono text-[11px] font-medium cursor-pointer"
              >
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{k.hud.zoom}</span>
              </DialogTrigger>
              <LookingRoomZoom artwork={artwork} unknownItems={unknownItems} />
            </Dialog>
          </div>
        </div>

        {/* Hero Artwork Stage */}
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <motion.div
                ref={stageRef}
                data-testid="detail-image-stage"
                data-displayed-rect={displayedRectAttr}
                data-natural-aspect={
                  naturalSize.height > 0
                    ? (naturalSize.width / naturalSize.height).toFixed(3)
                    : 'loading'
                }
                layoutId={`artwork-frame-${artwork.id}`}
                style={{ backgroundColor: artwork.dominant_tone }}
                className="relative aspect-[4/3] sm:aspect-[16/11] overflow-hidden rounded-[10px] border border-white/15"
              >
                {/* Blurred darkened copy of the same artwork — zero pure-black matte bars */}
                <img
                  src={activeImgSrc}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="artwork-blurred-matte"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[#141413]/36"
                />

                {/* Full photograph in its original proportions */}
                <div
                  className={cn(
                    'relative z-10 h-full w-full overflow-hidden',
                    !prefersReduced && 'curtain-image-settle'
                  )}
                >
                  <img
                    ref={mainImageRef}
                    data-testid="detail-main-image"
                    src={activeImgSrc}
                    srcSet={!imgSrcOverride ? detailSpec.srcSet : undefined}
                    sizes={detailSpec.sizes}
                    alt={`${titleInfo.text} — ${cultureLabel}, ${artwork.museum.name}`}
                    decoding="async"
                    fetchPriority="high"
                    referrerPolicy="no-referrer"
                    onLoad={(e) => {
                      setNaturalSize({
                        width: e.currentTarget.naturalWidth,
                        height: e.currentTarget.naturalHeight,
                      });
                    }}
                    onError={() => {
                      if (detailSpec.fallbackSrc && activeImgSrc !== detailSpec.fallbackSrc) {
                        setImgSrcOverride(detailSpec.fallbackSrc);
                      }
                    }}
                    className="h-full w-full object-contain transition-transform duration-700 ease-[var(--ease-osmo)] motion-reduce:transition-none drop-shadow-[0_10px_28px_rgba(0,0,0,0.42)]"
                    style={focalImageStyle}
                  />
                </div>

                {/* Image-rect clamped Focal-Zone Box (strictly inside displayedRect, 0 px matte overlap) */}
                {focalBoxStyle && (
                  <div
                    data-testid="detail-focal-box"
                    data-focal-layer={activeLayer}
                    aria-hidden="true"
                    className="pointer-events-none absolute z-20 border-2 border-[#f07465] bg-[#f07465]/12 transition-all duration-500"
                    style={focalBoxStyle}
                  >
                    <span className="absolute -top-5 left-0 whitespace-nowrap rounded-xs bg-[#141413]/92 px-1.5 py-0.5 font-mono text-[9px] text-[#f07465]">
                      {k.stage.zone(layerLabel(activeLayer, lang))}
                    </span>
                  </div>
                )}

                {/* 197 Two-curtain reveal pulling right */}
                {!prefersReduced && (
                  <>
                    <div
                      aria-hidden="true"
                      className="curtain-reveal-a pointer-events-none absolute inset-0 z-30 bg-[#141413]"
                    />
                    <div
                      aria-hidden="true"
                      className="curtain-reveal-b pointer-events-none absolute inset-0 z-20 bg-[#272522]"
                    />
                  </>
                )}
              </motion.div>

              {/* T-059: cartela móvil de una línea junto al visor (cultura · título oficial).
                  Solo < lg: en escritorio el H1 ya está en el primer viewport. Repite el H1,
                  por eso queda fuera del árbol accesible. */}
              <p
                data-testid="detail-mobile-cartela"
                aria-hidden="true"
                className="mt-2.5 flex min-w-0 items-baseline gap-2 lg:hidden"
              >
                <span className="shrink-0 font-mono text-[11px] uppercase tracking-[0.08em] text-[#f07465]">
                  {cultureLabel}
                </span>
                <span aria-hidden="true" className="shrink-0 font-mono text-[11px] text-[#b8b5ad]">·</span>
                <span className="min-w-0 truncate font-display text-[17px] font-medium leading-tight text-[#f7f6f2]">
                  {titleInfo.text}
                </span>
              </p>

              {/* 4-step interactive anatomy selector */}
              <Tabs
                value={activeLayer}
                onValueChange={(next: FocalLayerId | null) => { if (next) setActiveLayer(next); }}
                data-testid="detail-layers"
                className="mt-4 rounded-[10px] border border-white/12 bg-white/[0.04] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono-label text-[10px] text-[#b8b5ad]">
                    {hasZone ? k.stage.layersEyebrow : k.stage.layersFullPhoto}
                  </span>
                  <TabsList className="flex flex-wrap gap-1.5" aria-label={k.stage.layersAria}>
                    {focalLayers.map((layer) => (
                      <TabsTab
                        value={layer}
                        key={layer}
                        type="button"
                        data-testid={`layer-tab-${layer}`}
                        className={cn(
                          'pressable min-h-8 rounded-[5px] px-2.5 py-1 font-mono text-xs cursor-pointer',
                          activeLayer === layer
                            ? 'bg-[#f7f6f2] text-[#141413] font-semibold'
                            : 'bg-white/8 text-[#b8b5ad] hover:bg-white/15 hover:text-white'
                        )}
                      >
                        {layerLabel(layer, lang)}
                      </TabsTab>
                    ))}
                  </TabsList>
                </div>

                {focalLayers.map((layer) => (
                  <TabsPanel key={layer} value={layer} className="border-t border-white/10 pt-2.5 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                    <p className="font-mono text-xs font-medium text-[#f7f6f2]">{layerFacts[layer].field}</p>
                    <p className="text-xs text-[#b8b5ad]">{layerFacts[layer].detail}</p>
                  </TabsPanel>
                ))}
              </Tabs>
            </div>

            {/* Expediente headline column */}
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: prefersReduced ? 0 : 0.25, ease: PARALLAX_EASE }}
              className="lg:col-span-5 space-y-5"
            >
              <p className="font-mono-label text-[#f07465]">
                [ {regionLabel} · {cultureLabel} · {dateLabel} ]
              </p>

              <h1 className="font-display text-[clamp(2.2rem,4.5vw,3.8rem)] font-medium leading-[1.0] tracking-[-0.035em] text-[#f7f6f2]">
                {titleInfo.spanishFallback ? (
                  <>
                    <span lang="es">{titleInfo.text}</span>
                    <span className="ml-2 whitespace-nowrap align-middle font-mono text-[11px] font-normal tracking-normal text-[#b8b5ad]">
                      · {k.head.spanishTitleMark}
                    </span>
                  </>
                ) : (
                  titleInfo.text
                )}
              </h1>

              {lang === 'es' ? (
                artwork.title_original && artwork.title_original !== artwork.title_es && (
                  <p className="font-mono text-xs text-[#b8b5ad]">
                    {k.head.originalTitle(originalCode, artwork.title_original)}
                  </p>
                )
              ) : titleInfo.spanishFallback ? (
                artwork.title_original && artwork.title_original !== titleInfo.text && (
                  <p className="font-mono text-xs text-[#b8b5ad]">
                    {k.head.originalTitle(originalCode, artwork.title_original)}
                  </p>
                )
              ) : (
                artwork.title_es !== titleInfo.text && (
                  <p className="font-mono text-xs text-[#b8b5ad]">
                    {k.head.spanishTitleLine(artwork.title_es)}
                  </p>
                )
              )}

              <dl className="grid grid-cols-2 gap-3 border-y border-white/12 py-4 text-xs">
                <div>
                  <dt className="font-mono text-[10px] text-[#b8b5ad] uppercase">{k.head.material}</dt>
                  <dd className="mt-1 text-[#f7f6f2]">{materialLabel}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] text-[#b8b5ad] uppercase">{k.head.dimensions}</dt>
                  <dd className="mt-1 text-[#f7f6f2]">
                    {dimensions || k.head.dimensionsAbsent}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] text-[#b8b5ad] uppercase">{k.head.era}</dt>
                  <dd className="mt-1 text-[#f7f6f2]">{eraLabel}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] text-[#b8b5ad] uppercase">{k.head.license}</dt>
                  <dd className="mt-1 text-[#f7f6f2]">
                    {artwork.license}
                    {!isPublicDomainLicense(artwork.license) && (
                      <span className="mt-0.5 block text-[11px] text-[#b8b5ad]">{k.head.photoCredit(artwork.credits)}</span>
                    )}
                  </dd>
                </div>
              </dl>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={sourceLink.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pressable inline-flex h-11 items-center gap-2 rounded-[8px] bg-[#f7f6f2] px-5 text-sm font-medium text-[#141413] hover:bg-[#e3dfd4]"
                >
                  <span>{sourceLinkLabel(sourceLink, 'primary', lang)}</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
                {photoLink && (
                  <a
                    href={photoLink.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pressable inline-flex h-11 items-center gap-2 rounded-[8px] border border-white/25 px-4 font-mono text-xs text-[#f7f6f2] hover:bg-white/10"
                  >
                    <span>{sourceLinkLabel(photoLink, 'photo', lang)}</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
                {wikidataUrl && (
                  <a
                    href={wikidataUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pressable inline-flex h-11 items-center gap-2 rounded-[8px] border border-white/25 px-4 font-mono text-xs text-[#f7f6f2] hover:bg-white/10"
                  >
                    <span>Wikidata {artwork.wikidata_qid}</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
                {/* T-033 · lectura en voz alta de la ficha (Anghelo), mismo estilo de botón secundario */}
                <AudioNarrationButton artwork={artwork} />
              </div>

              <Passport
                variant="detail"
                currentRegion={artwork.region}
                currentObjectId={artwork.id}
                justStamped
              />
            </motion.div>
          </div>
        </div>

        {/* Repeating facts marquee */}
        <div className="overflow-hidden border-t border-white/12 bg-[#1c1b19] py-2.5">
          <div className="marquee-track flex items-center gap-6 font-mono text-[11px] tracking-[0.14em] text-[#b8b5ad]">
            {[...marqueeFacts, ...marqueeFacts, ...marqueeFacts].map((fact, idx) => (
              <span key={idx} className="inline-flex items-center gap-6 whitespace-nowrap">
                <span>{fact}</span>
                <span aria-hidden="true" className="text-[#f07465]">
                  ●
                </span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          EDITORIAL BODY: 4-CHAPTER JOURNEY + FIX 10a "EL TALLER DE LA PIEZA"
          + SCROLL-PAINTED PROSE + TRANSPARENT FILE + RELATED WORKS
         ===================================================================== */}
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-14">
        {/* FIX 4 (v7): Scroll-Driven 4-Chapter Journey Line + Idea #2 First-Person Voice */}
        {(() => {
          const journeyState = computeDetailJourneyState(prefersReduced ? 1 : journeyProgress);
          const firstPersonChapters = buildFirstPersonDetailChapters(artwork, lang);
          return (
            <section
              ref={journeySectionRef}
              aria-labelledby="journey-chapters-heading"
              data-testid="detail-journey-line"
              data-journey-step={journeyState.activeStep}
              data-journey-path-length={journeyState.pathLength.toFixed(3)}
              className="space-y-5 py-4"
            >
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="font-mono-label text-[var(--color-muted)]">
                    {k.journey.eyebrow(journeyState.activeStep + 1)}
                  </p>
                  <PassingBarTitle
                    as="h2"
                    id="journey-chapters-heading"
                    className="mt-1 font-display text-3xl font-medium text-[var(--color-ink)]"
                  >
                    {k.journey.heading}
                  </PassingBarTitle>
                </div>
                <Link
                  to={`/map?region=${encodeURIComponent(artwork.region)}`}
                  onClick={(e) => {
                    e.preventDefault();
                    runViewTransition(
                      () => navigate(`/map?region=${encodeURIComponent(artwork.region)}`),
                      'forward'
                    );
                  }}
                  className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--color-accent)] hover:underline"
                >
                  <span>{k.journey.mapLink}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              <ExpeditionThread
                variant="journey"
                journeyProgress={journeyState.pathLength}
                activeStep={journeyState.activeStep}
                arrival={{
                  museum: artwork.museum.name,
                  place: journeyArrivalPlace(artwork.museum, lang),
                }}
              />

              <div className="grid gap-4 md:grid-cols-4">
                {firstPersonChapters.map((ch, idx) => {
                  const reached = idx <= journeyState.activeStep;
                  const isCurrent = idx === journeyState.activeStep;
                  return (
                    <div
                      key={ch.code}
                      data-testid={`detail-journey-chapter-${idx}`}
                      data-chapter-reached={reached ? 'true' : 'false'}
                      aria-current={isCurrent ? 'step' : undefined}
                      style={{
                        transitionDelay: prefersReduced ? '0ms' : `${idx * 60}ms`,
                      }}
                      className="card-surface journey-chapter p-5 space-y-2.5 flex flex-col justify-between transition-all duration-300"
                    >
                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span
                          className={
                            reached
                              ? 'font-semibold text-[var(--color-accent)]'
                              : 'text-[var(--color-muted)]'
                          }
                        >
                          [ {ch.code} ]
                        </span>
                        <span className={cn(
                          'uppercase text-[var(--color-muted)]',
                          isCurrent && 'font-semibold underline underline-offset-4'
                        )}>
                          {ch.label}
                        </span>
                      </div>
                      <p className="font-display text-lg font-medium leading-snug text-[var(--color-ink)]">
                        {ch.heading}
                      </p>
                      <p className="text-xs leading-relaxed text-[var(--color-ink-secondary)]">
                        “{ch.firstPersonLine}”
                      </p>
                      <p className="font-mono text-[10px] text-[var(--color-muted)] pt-1 border-t border-[var(--color-border)]">
                        {ch.meta}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* T-059: en móvil la barra queda arriba y fuera de vista al llegar;
                  el trazo termina aquí, al pie, en el sello del museo. */}
              <JourneyArrivalFoot
                arrival={{
                  museum: artwork.museum.name,
                  place: journeyArrivalPlace(artwork.museum, lang),
                }}
                journeyProgress={journeyState.pathLength}
              />
            </section>
          );
        })()}

        {/* FIX 10a (NEW SECTION): "EL TALLER DE LA PIEZA" — Interactive 4-layer material & craft walkthrough */}
        <section
          id="taller-de-la-pieza"
          data-testid="detail-taller"
          aria-labelledby="taller-pieza-heading"
          className="rounded-[14px] border border-[var(--color-border-strong)] bg-[var(--color-surface)]/70 p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--color-border)] pb-4">
            <div className="space-y-1">
              <p className="inline-flex items-center gap-1.5 font-mono-label text-[var(--color-accent)]">
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{k.taller.eyebrow}</span>
              </p>
              <h2
                id="taller-pieza-heading"
                className="font-display text-3xl font-medium text-[var(--color-ink)]"
              >
                {k.taller.heading}
              </h2>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-[var(--color-muted)]">
              {zonesAvailable ? k.taller.introZones : k.taller.intro}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {focalLayers.map((preset) => {
              const info = layerFacts[preset];
              const isCurrent = activeLayer === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  data-testid={`taller-step-${preset}`}
                  onClick={() => focusWorkshopLayer(preset)}
                  aria-pressed={isCurrent}
                  className={cn(
                    'pressable flex flex-col justify-between gap-3 rounded-[10px] border p-4 text-left transition-colors cursor-pointer',
                    isCurrent
                      ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-canvas)] shadow-[var(--shadow-card)]'
                      : 'border-[var(--color-border)] bg-[var(--color-canvas-elevated)] text-[var(--color-ink)] hover:border-[var(--color-ink)]'
                  )}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between font-mono text-[10px]">
                      <span className={isCurrent ? 'text-[#f07465]' : 'text-[var(--color-accent)]'}>
                        {k.taller.layer(info.step)}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-medium leading-snug">
                      {info.title}
                    </h3>
                    <p
                      className={cn(
                        'font-mono text-[11px] font-medium',
                        isCurrent ? 'text-[#f7f6f2]' : 'text-[var(--color-ink-secondary)]'
                      )}
                    >
                      {info.field}
                    </p>
                    <p
                      className={cn(
                        'text-xs leading-relaxed',
                        isCurrent ? 'text-[#d4d1c9]' : 'text-[var(--color-muted)]'
                      )}
                    >
                      {info.workshopNote}
                    </p>
                  </div>
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 font-mono text-[10px] font-semibold',
                      isCurrent ? 'text-[#f07465]' : 'text-[var(--color-accent)]'
                    )}
                  >
                    <span>{isCurrent ? k.taller.focused : k.taller.focus}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Scroll-Painted Descripción + UNESCO Transparent File */}
        <section className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-5">
            <p className="font-mono-label text-[var(--color-muted)]">
              {k.description.eyebrow}
            </p>
            {!description && (
              <p className="font-mono text-[11px] text-[var(--color-muted)]">{k.description.sourceLanguage}</p>
            )}
            <div lang={description ? lang : 'und'}>
              <ScrollPaintedText className="font-display text-2xl leading-[1.45] sm:text-[28px]">
                {description || artwork.description_es}
              </ScrollPaintedText>
            </div>
            <ScrollPaintedText className="text-base leading-relaxed">
              {k.description.colophon(artwork.museum.name)}
            </ScrollPaintedText>
          </div>

          {/* Idea #4 (v7): Tactile "Ficha transparente" Flip Card with literal [ SIN REGISTRO ] redactions */}
          {(() => {
            const cardData = buildTransparentCardData(artwork, lang);
            return (
              <aside
                id="ficha-transparente"
                data-testid="transparent-file"
                data-ficha-flipped={fichaFlipped ? 'true' : 'false'}
                aria-label={k.card.aria}
                className="lg:col-span-5 scroll-mt-24 ficha-flip-scene"
              >
                <div
                  className={cn(
                    'ficha-flip-inner min-h-[390px]',
                    fichaFlipped && 'is-flipped'
                  )}
                >
                  {/* FRONT FACE: Verified Known Facts */}
                  <div
                    inert={fichaFlipped}
                    className={cn(
                      'ficha-flip-face card-surface p-6 space-y-4',
                      fichaFlipped ? 'absolute inset-0' : 'relative'
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-mono-label text-[var(--color-accent)]">
                          {k.card.sideA}
                        </p>
                        <h2 className="mt-1 font-display text-2xl font-medium text-[var(--color-ink)]">
                          {k.card.sideAHeading}
                        </h2>
                      </div>
                      <button
                        ref={fichaFrontButtonRef}
                        type="button"
                        data-testid="ficha-flip-btn"
                        onClick={flipFicha}
                        className="pressable inline-flex shrink-0 items-center gap-1.5 rounded-[6px] border border-[var(--color-ink)] bg-[var(--color-ink)] px-3 py-1.5 font-mono text-[10px] font-semibold text-[var(--color-canvas)] hover:bg-[#2d2c28] cursor-pointer"
                      >
                        <RotateCw className="h-3 w-3" aria-hidden="true" />
                        <span>{k.card.flip(cardData.redactions.length)}</span>
                      </button>
                    </div>

                    {/* T-066 · sellos de transparencia (Anghelo, 377ba39) */}
                    <ul
                      aria-label={transparencySealsCopy(lang).group}
                      data-testid="transparency-seals"
                      className="flex flex-wrap gap-x-3 gap-y-2 border-y border-[var(--color-border)] py-2.5"
                    >
                      {buildTransparencySeals(artwork, lang).map((seal) => (
                        <li
                          key={seal.id}
                          data-seal={seal.id}
                          data-verified={seal.verified ? 'true' : 'false'}
                          title={seal.detail}
                          className={cn(
                            'inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em]',
                            seal.verified ? 'text-[#B52F21]' : 'text-[var(--color-muted)]'
                          )}
                        >
                          <span
                            aria-hidden="true"
                            className={cn(
                              'inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border-2',
                              seal.verified ? 'border-[#B52F21]' : 'border-dashed border-[var(--color-muted)]'
                            )}
                          >
                            {seal.verified && <span className="h-1.5 w-1.5 rounded-full bg-[#B52F21]" />}
                          </span>
                          <span>{seal.label}</span>
                          <span className="sr-only">
                            {' · '}
                            {seal.verified ? transparencySealsCopy(lang).legendVerified : transparencySealsCopy(lang).legendAbsent}
                            {'. '}
                            {seal.detail}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <dl className="divide-y divide-[var(--color-border)] text-xs">
                      {cardData.known.map((item) => (
                        <div key={item.label} className="flex justify-between gap-3 py-2">
                          <dt className="font-mono text-[10px] uppercase text-[var(--color-muted)] shrink-0">
                            {item.label}
                          </dt>
                          <dd className="text-right font-medium text-[var(--color-ink)]">
                            {item.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>

                  {/* BACK FACE: Redacted Gaps ([ SIN REGISTRO ] / [ CORREGIDO ] / [ INCOMPLETO ]) */}
                  <div
                    inert={!fichaFlipped}
                    data-testid="transparent-file-back"
                    className={cn(
                      'ficha-flip-face ficha-flip-back rounded-[12px] border border-white/18 bg-[#141413] p-6 text-[#f7f6f2] shadow-[var(--shadow-card)] space-y-4',
                      fichaFlipped ? 'relative' : 'absolute inset-0'
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-mono-label text-[#f07465]">
                          {k.card.sideB}
                        </p>
                        <h2 className="mt-1 font-display text-2xl font-medium text-[#f7f6f2]">
                          {k.card.sideBHeading}
                        </h2>
                      </div>
                      <button
                        ref={fichaBackButtonRef}
                        type="button"
                        data-testid="ficha-unflip-btn"
                        onClick={flipFicha}
                        className="pressable inline-flex shrink-0 items-center gap-1.5 rounded-[6px] border border-white/30 bg-white/10 px-3 py-1.5 font-mono text-[10px] font-semibold text-[#f7f6f2] hover:bg-white/20 focus-visible:outline-[var(--color-accent-on-dark)] cursor-pointer"
                      >
                        <RotateCw className="h-3 w-3" aria-hidden="true" />
                        <span>{k.card.viewSideA}</span>
                      </button>
                    </div>

                    <ul className="space-y-3 text-xs">
                      {cardData.redactions.map((red) => (
                        <li
                          key={red.label}
                          className="rounded-[8px] border border-white/14 bg-white/[0.04] p-3 space-y-1.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono text-[10px] uppercase text-[#d4d1c9]">
                              {red.label}
                            </span>
                            <span
                              className={cn(
                                'rounded px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-wider',
                                red.stamp === 'CORREGIDO'
                                  ? 'bg-[#2563eb] text-white'
                                  : 'bg-[#b52f21] text-white'
                              )}
                            >
                              [ {k.card.stamps[red.stamp]} ]
                            </span>
                          </div>
                          {/* Literal black redaction bar */}
                          <div
                            aria-hidden="true"
                            className="h-2.5 w-3/4 rounded-[2px] bg-[#0a0a09] border border-white/10"
                          />
                          <p className="text-[11px] leading-relaxed text-[#d4d1c9]">
                            {red.reason}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </aside>
            );
          })()}
        </section>

        {/* T-066 · Voces plurales (Anghelo, f54e985/daa612b): aportes recibidos por el backend */}
        <CommunityVoices artworkId={artwork.id} />

        {/* Related objects */}
        {related.length > 0 && (
          <section
            aria-labelledby="related-heading"
            className="space-y-5 border-t border-[var(--color-border)] pt-10"
          >
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="font-mono-label text-[var(--color-muted)]">
                  {k.related.eyebrow}
                </p>
                <h2
                  id="related-heading"
                  className="mt-1 font-display text-3xl font-medium text-[var(--color-ink)]"
                >
                  {k.related.heading}
                </h2>
              </div>
              <Link
                to="/collection"
                onClick={(e) => {
                  e.preventDefault();
                  runViewTransition(() => navigate('/collection'), 'forward');
                }}
                className="font-mono text-xs text-[var(--color-ink)] hover:underline"
              >
                {k.related.all}
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((item) => (
                <ArtworkCard key={item.id} artwork={item} />
              ))}
            </div>
          </section>
        )}
      </div>

    </div>
  );
}
