import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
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
} from 'lucide-react';
import { useCollection } from '../context/CollectionContext';
import { getRelatedObjects } from '../../lib/collection';
import { buildResponsiveImageSources } from '../../lib/images';
import { runViewTransition } from '../../lib/view-transition';
import {
  INGESTION_CHANNEL_LABELS,
  getMuseumCity,
  hasRealDimensions,
  inferIngestionChannel,
  isMacroRegion,
} from '../../lib/schema';
import {
  computeDisplayedImageRect,
  getFocalPreset,
  getFocalPresetsForAspect,
  mapImageBoxToStagePct,
  mapImageOriginToStagePct,
  type FocalLayerId,
} from '../../lib/focal';
import { ArtworkCard } from '../components/ArtworkCard';
import { Passport, usePassport } from '../components/Passport';
import { PassingBarTitle, ScrollPaintedText } from '../components/motion/ScrollPaintedText';
import { ExpeditionThread } from '../components/ExpeditionThread';
import { LookingRoomZoom } from '../components/LookingRoomZoom';
import { PluralVoicesPanel } from '../components/detail/PluralVoicesPanel';
import { CiteSharePanel } from '../components/detail/CiteSharePanel';
import { AudioNarrationButton } from '../components/detail/AudioNarrationButton';
import { safeExternalUrl, type ContributionItem } from '../../lib/api';
import {
  buildFirstPersonDetailChapters,
  buildTransparentCardData,
} from '../../lib/detail-journey';
import { useLanguage } from '../context/LanguageContext';
import { cn } from '../../lib/utils';

const PARALLAX_EASE = [0.7, 0.05, 0.13, 1] as const;

export function ObjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();
  const { objects, savedIds, toggleSave, loading, isSyncing } = useCollection();
  const { lang, tr } = useLanguage();
  const { recordObject } = usePassport();

  const [activeLayer, setActiveLayer] = useState<FocalLayerId>('superficie');
  const [zoomOpen, setZoomOpen] = useState(false);
  const [copiedCitation, setCopiedCitation] = useState(false);
  const [indigenousNames, setIndigenousNames] = useState<ContributionItem[]>([]);
  const [fichaFace, setFichaFace] = useState<'known' | 'redactions'>('redactions');

  // Fix 6: Measure stage & natural image dimensions to compute exact object-contain displayed rect
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState({ width: 680, height: 470 });
  const [naturalSize, setNaturalSize] = useState({ width: 0, height: 0 });
  const [imgSrcOverride, setImgSrcOverride] = useState<string | null>(null);

  const artwork = useMemo(
    () => objects.find((o) => o.id === id) ?? null,
    [objects, id]
  );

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
    setActiveLayer('superficie');
    setZoomOpen(false);
    setNaturalSize({ width: 0, height: 0 });
    setImgSrcOverride(null);
    setIndigenousNames([]);
    setFichaFace('redactions');
    if (artwork) {
      recordObject(
        artwork.id,
        isMacroRegion(artwork.region) ? artwork.region : undefined
      );
    }
  }, [artwork, recordObject]);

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

  const layerPresets = useMemo(
    () => getFocalPresetsForAspect(naturalSize.width, naturalSize.height),
    [naturalSize.width, naturalSize.height]
  );

  const currentPreset = useMemo(
    () => getFocalPreset(activeLayer, naturalSize.width, naturalSize.height),
    [activeLayer, naturalSize.width, naturalSize.height]
  );

  const focalBoxStyle = useMemo(
    () =>
      mapImageBoxToStagePct(
        currentPreset.boxFrac,
        displayedRect,
        stageSize.width,
        stageSize.height
      ),
    [currentPreset.boxFrac, displayedRect, stageSize.width, stageSize.height]
  );

  const focalOriginStyle = useMemo(
    () =>
      mapImageOriginToStagePct(
        currentPreset.originFrac,
        displayedRect,
        stageSize.width,
        stageSize.height
      ),
    [currentPreset.originFrac, displayedRect, stageSize.width, stageSize.height]
  );

  if (loading || (isSyncing && !artwork)) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-[520px] animate-pulse rounded-[12px] bg-[var(--color-surface)]" />
      </div>
    );
  }

  if (!artwork || !detailSpec) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center space-y-4">
        <p className="font-mono-label text-[var(--color-muted)]">[ EXPEDIENTE NO ENCONTRADO ]</p>
        <h1 className="font-display text-3xl font-medium">No encontramos esta obra en la muestra</h1>
        <button
          type="button"
          onClick={() => runViewTransition(() => navigate('/collection'), 'back')}
          className="pressable inline-flex h-11 items-center gap-2 rounded-[8px] bg-[var(--color-ink)] px-5 text-sm font-medium text-[var(--color-canvas)] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Volver a la colección</span>
        </button>
      </div>
    );
  }

  const isSaved = savedIds.has(artwork.id);
  const activeImgSrc = imgSrcOverride ?? detailSpec.src;
  const ingestionChannel =
    artwork.ingestion_channel ?? inferIngestionChannel(artwork.museum.id);
  const channelLabel = INGESTION_CHANNEL_LABELS[ingestionChannel];
  const completeness = artwork.completeness_score ?? 80;
  const dimensionsAvailable = hasRealDimensions(artwork.dimensions);

  const museumCity = getMuseumCity(artwork.museum);
  const safeSourceUrl = safeExternalUrl(artwork.source_url);
  const wikidataUrl = artwork.wikidata_qid
    ? safeExternalUrl(`https://www.wikidata.org/wiki/${artwork.wikidata_qid}`)
    : null;

  // Verified per-layer facts (also powers Fix 10a "El taller de la pieza")
  const layerFacts: Record<
    FocalLayerId,
    { step: string; title: string; field: string; detail: string; workshopNote: string }
  > = {
    superficie: {
      step: '01',
      title: 'Superficie y forma general',
      field: `${artwork.object_type} · ${artwork.culture}`,
      detail: `Fotografía abierta con licencia ${artwork.license} (${channelLabel}).`,
      workshopNote: `Silueta completa de «${artwork.title_es}» en proporción real sin recortes ni barras negras sólidas.`,
    },
    material: {
      step: '02',
      title: 'Materia prima documentada',
      field: artwork.material,
      detail: dimensionsAvailable
        ? `Dimensiones registradas por el museo: ${artwork.dimensions}.`
        : 'Dimensiones exactas no publicadas en el registro abierto.',
      workshopNote: `La ficha institucional identifica el soporte como ${artwork.material}${dimensionsAvailable ? ` con medidas ${artwork.dimensions}` : ' (sin medidas publicadas)'}.`,
    },
    tecnica: {
      step: '03',
      title: 'Contexto de taller y horizonte',
      field: `${artwork.era} · ${artwork.date_label}`,
      detail: `Región cultural: ${artwork.region} (${artwork.place_of_origin}).`,
      workshopNote: `Producida dentro de la tradición ${artwork.culture} (${artwork.date_label}) en ${artwork.place_of_origin}.`,
    },
    inscripcion: {
      step: '04',
      title: 'Inscripción, detalle y registro',
      field: artwork.title_original
        ? `Título original (${artwork.title_original_lang.toUpperCase()}): «${artwork.title_original}»`
        : `Registro original: «${artwork.title_es}»`,
      detail: `Número de inventario ${artwork.inventory_number}${artwork.wikidata_qid ? ` · Wikidata ${artwork.wikidata_qid}` : ''}.`,
      workshopNote: `Conservada hoy en ${artwork.museum.name} (${museumCity}) bajo el inventario ${artwork.inventory_number}.`,
    },
  };

  const isValdivia = artwork.id === 'rietberg-2025-614' || artwork.id === 'rietberg-2025-616';
  const isChimu = artwork.id === 'rietberg-2025-424';
  const unknownItems: string[] = [
    'Coordenadas exactas de excavación o sitio arqueológico: no publicadas por el museo (se indica únicamente región de origen).',
    ...(dimensionsAvailable
      ? []
      : ['Dimensiones físicas exactas: ausentes en el registro público enlazado.']),
    ...(artwork.metadata_gaps ?? [])
      .filter((g) => !/dimensiones|coordenadas/i.test(g))
      .map((g) => `${g}.`),
    ...(isValdivia
      ? [
          'Corrección cronológica aplicada: Wikidata registraba "2300 a. C. – 2000 d. C." (error de signo que la situaba en el siglo XXI); corregido a c. 2300–2000 a. C. (Formativo temprano).',
        ]
      : []),
    ...(isChimu
      ? [
          'Corrección cronológica aplicada: Wikidata mostraba "100 – 1470 d. C."; afinado al horizonte Chimú documentado (900 – 1470 d. C.).',
        ]
      : []),
    ...(artwork.title_original_lang === 'de' && artwork.title_original && artwork.title_original !== artwork.title_es
      ? [
          `Traducción curatorial: el registro original en alemán («${artwork.title_original}») se traduce al español conservando el título original visible.`,
        ]
      : []),
  ];

  const marqueeFacts = [
    artwork.museum.name.toUpperCase(),
    `INV. ${artwork.inventory_number}`,
    artwork.date_label.toUpperCase(),
    artwork.license.toUpperCase(),
    artwork.wikidata_qid ? `WIKIDATA ${artwork.wikidata_qid}` : `CULTURA ${artwork.culture.toUpperCase()}`,
  ];

  const handleCopyCitation = () => {
    const citation = `${artwork.title_es} (${artwork.culture}, ${artwork.date_label}). ${artwork.museum.name}, inv. ${artwork.inventory_number}. ${artwork.source_url}`;
    navigator.clipboard?.writeText(citation).catch(() => undefined);
    setCopiedCitation(true);
    window.setTimeout(() => setCopiedCitation(false), 2200);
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
      <section aria-label="Obra en sala" className="relative bg-[#141413] text-[#f7f6f2]">
        {/* Top Edge HUD */}
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8 border-b border-white/10">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => runViewTransition(() => navigate('/collection'), 'back')}
              className="pressable inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-white/20 bg-white/5 px-3 font-mono text-[11px] text-[#f7f6f2] hover:bg-white/15 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Colección</span>
            </button>
            <span className="font-mono text-[11px] text-[#b8b5ad]">
              {artwork.museum.name} · INV. {artwork.inventory_number}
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
              <span>{isSaved ? 'Guardada' : 'Guardar'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyCitation}
              className="pressable inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-white/20 bg-white/5 px-3 font-mono text-[11px] text-[#f7f6f2] hover:bg-white/15 cursor-pointer"
            >
              {copiedCitation ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedCitation ? 'Cita copiada' : 'Citar'}</span>
            </button>

            <button
              type="button"
              data-testid="detail-zoom-open-btn"
              onClick={() => setZoomOpen(true)}
              className="btn-journey-accent inline-flex h-9 items-center gap-1.5 rounded-[6px] px-3 font-mono text-[11px] font-medium cursor-pointer"
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Ampliar</span>
            </button>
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

                {/* Sharp artwork scaled around exact image-space focal origin */}
                <div
                  className={cn(
                    'relative z-10 h-full w-full overflow-hidden',
                    !prefersReduced && 'curtain-image-settle'
                  )}
                >
                  <img
                    data-testid="detail-main-image"
                    src={activeImgSrc}
                    srcSet={!imgSrcOverride ? detailSpec.srcSet : undefined}
                    sizes={detailSpec.sizes}
                    alt={`${artwork.title_es} — ${artwork.culture}, ${artwork.museum.name}`}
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
                    className="h-full w-full object-contain transition-transform duration-700 ease-[var(--ease-osmo)] drop-shadow-[0_10px_28px_rgba(0,0,0,0.42)]"
                    style={{
                      transform: `scale(${currentPreset.scale})`,
                      transformOrigin: focalOriginStyle,
                    }}
                  />
                </div>

                {/* Image-rect clamped Focal-Zone Box (strictly inside displayedRect, 0 px matte overlap) */}
                {activeLayer !== 'superficie' && (
                  <div
                    data-testid="detail-focal-box"
                    data-focal-layer={activeLayer}
                    aria-hidden="true"
                    className="pointer-events-none absolute z-20 border-2 border-[#f07465] bg-[#f07465]/12 transition-all duration-500"
                    style={focalBoxStyle}
                  >
                    <span className="absolute -top-5 left-0 whitespace-nowrap rounded-xs bg-[#141413]/92 px-1.5 py-0.5 font-mono text-[9px] text-[#f07465]">
                      ZONA · {currentPreset.label}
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

              {/* 4-step interactive anatomy selector */}
              <div
                data-testid="detail-layers"
                className="mt-4 rounded-[10px] border border-white/12 bg-white/[0.04] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono-label text-[10px] text-[#b8b5ad]">
                    [ CAPAS DE LA PIEZA · INSPECCIÓN 1280W ]
                  </span>
                  <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Capas de inspección">
                    {layerPresets.map((layer) => (
                      <button
                        key={layer.id}
                        type="button"
                        role="tab"
                        data-testid={`layer-tab-${layer.id}`}
                        aria-selected={activeLayer === layer.id}
                        onClick={() => setActiveLayer(layer.id)}
                        className={cn(
                          'pressable rounded-[5px] px-2.5 py-1 font-mono text-[10px] cursor-pointer',
                          activeLayer === layer.id
                            ? 'bg-[#f7f6f2] text-[#141413] font-semibold'
                            : 'bg-white/8 text-[#b8b5ad] hover:bg-white/15 hover:text-white'
                        )}
                      >
                        {layer.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-t border-white/10 pt-2.5 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                  <p className="font-mono text-xs font-medium text-[#f7f6f2]">
                    {layerFacts[activeLayer].field}
                  </p>
                  <p className="text-xs text-[#b8b5ad]">
                    {layerFacts[activeLayer].detail}
                  </p>
                </div>
              </div>
            </div>

            {/* Expediente headline column */}
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: prefersReduced ? 0 : 0.25, ease: PARALLAX_EASE }}
              className="lg:col-span-5 space-y-5"
            >
              <p className="font-mono-label text-[#f07465]">
                [ {artwork.region} · {artwork.culture} · {artwork.date_label} ]
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <span
                  data-testid="detail-ingestion-badge"
                  className="inline-flex items-center rounded-[5px] border border-white/20 bg-white/10 px-2.5 py-0.5 font-mono text-[10px] text-[#f7f6f2]"
                >
                  {channelLabel}
                </span>
                <span
                  data-testid="detail-completeness-badge"
                  className="inline-flex items-center rounded-[5px] border border-[#f07465]/40 bg-[#f07465]/15 px-2.5 py-0.5 font-mono text-[10px] text-[#f07465] tabular-nums"
                >
                  {completeness}% completitud de ficha
                </span>
              </div>

              <h1 className="font-display text-[clamp(2.2rem,4.5vw,3.8rem)] font-medium leading-[1.0] tracking-[-0.035em] text-[#f7f6f2]">
                {artwork.title_es}
              </h1>

              {indigenousNames.length > 0 && (
                <div
                  data-testid="indigenous-name-banner"
                  className="rounded-[9px] border border-[#f07465]/45 bg-[#f07465]/12 px-3.5 py-2.5 space-y-1"
                >
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#f07465]">
                    {tr.detail.indigenousTitle}
                  </p>
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    {indigenousNames.map((entry) => (
                      <p
                        key={entry.id}
                        lang={entry.idioma || 'und'}
                        className="font-display text-lg font-medium text-[#f7f6f2]"
                      >
                        «{entry.contenido}»{' '}
                        <span className="font-mono text-[10px] uppercase text-[#d4d1c9]">
                          ({entry.idioma || 'und'})
                        </span>
                      </p>
                    ))}
                  </div>
                </div>
              )}

              {artwork.title_original && artwork.title_original !== artwork.title_es && (
                <p className="font-mono text-xs text-[#b8b5ad]">
                  Título original ({artwork.title_original_lang.toUpperCase()}):{' '}
                  <span lang={artwork.title_original_lang}>«{artwork.title_original}»</span>
                </p>
              )}

              <dl className="grid grid-cols-2 gap-3 border-y border-white/12 py-4 text-xs">
                <div>
                  <dt className="font-mono text-[10px] text-[#b8b5ad] uppercase">Material</dt>
                  <dd className="mt-1 text-[#f7f6f2]">{artwork.material}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] text-[#b8b5ad] uppercase">Dimensiones</dt>
                  <dd className="mt-1 text-[#f7f6f2]">
                    {dimensionsAvailable ? artwork.dimensions : 'No publicadas por el museo'}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] text-[#b8b5ad] uppercase">Época</dt>
                  <dd className="mt-1 text-[#f7f6f2]">{artwork.era}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] text-[#b8b5ad] uppercase">Licencia</dt>
                  <dd className="mt-1 text-[#f7f6f2]">{artwork.license}</dd>
                </div>
              </dl>

              <div className="flex flex-wrap items-center gap-3">
                {safeSourceUrl && (
                  <a
                    href={safeSourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pressable inline-flex h-11 items-center gap-2 rounded-[8px] bg-[#f7f6f2] px-5 text-sm font-medium text-[#141413] hover:bg-[#e3dfd4]"
                  >
                    <span>Ver catálogo oficial</span>
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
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
                <AudioNarrationButton artwork={artwork} indigenousNames={indigenousNames} />
              </div>

              <CiteSharePanel artwork={artwork} />

              <Passport
                variant="detail"
                currentRegion={isMacroRegion(artwork.region) ? artwork.region : undefined}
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
        {/* 4-Chapter Journey Line */}
        <section
          aria-labelledby="journey-chapters-heading"
          data-testid="detail-journey-line"
          className="space-y-5"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-mono-label text-[var(--color-muted)]">
                [ EL VIAJE DE ESTA PIEZA · 4 CAPÍTULOS ]
              </p>
              <PassingBarTitle
                as="h2"
                className="mt-1 font-display text-3xl font-medium text-[var(--color-ink)]"
              >
                Origen → Viaje → Museo → Hoy
              </PassingBarTitle>
            </div>
            <Link
              to={
                isMacroRegion(artwork.region)
                  ? `/map?region=${encodeURIComponent(artwork.region)}`
                  : '/map'
              }
              onClick={(e) => {
                e.preventDefault();
                runViewTransition(
                  () =>
                    navigate(
                      isMacroRegion(artwork.region)
                        ? `/map?region=${encodeURIComponent(artwork.region)}`
                        : '/map'
                    ),
                  'forward'
                );
              }}
              className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--color-accent)] hover:underline"
            >
              <span>Ver este arco en el mapa</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <ExpeditionThread variant="journey" activeStep={3} />

          <div className="grid gap-4 md:grid-cols-4">
            {buildFirstPersonDetailChapters(artwork, lang).map((ch) => (
              <div
                key={ch.code}
                data-testid={`detail-journey-chapter-${ch.index}`}
                className="card-surface p-5 space-y-2.5 flex flex-col justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between font-mono text-[11px] text-[var(--color-muted)]">
                    <span>[ {ch.code} ]</span>
                    <span className="uppercase">{ch.label}</span>
                  </div>
                  <p className="font-display text-lg font-medium leading-snug text-[var(--color-ink)]">
                    {ch.heading}
                  </p>
                  <p className="text-xs leading-relaxed text-[var(--color-ink-secondary)]">
                    {ch.firstPersonLine}
                  </p>
                </div>
                <p className="border-t border-[var(--color-border)] pt-2 font-mono text-[10px] text-[var(--color-muted)]">
                  {ch.meta}
                </p>
              </div>
            ))}
          </div>
        </section>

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
                <span>[ TALLER · EL TALLER DE LA PIEZA ]</span>
              </p>
              <h2
                id="taller-pieza-heading"
                className="font-display text-3xl font-medium text-[var(--color-ink)]"
              >
                Cómo leer esta pieza capa por capa
              </h2>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-[var(--color-muted)]">
              Cada paso selecciona únicamente hechos registrados en la fuente primaria y enfoca la fotografía superior en la zona correspondiente de la obra.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {layerPresets.map((preset) => {
              const info = layerFacts[preset.id];
              const isCurrent = activeLayer === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`taller-step-${preset.id}`}
                  onClick={() => focusWorkshopLayer(preset.id)}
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
                        CAPA {info.step}
                      </span>
                      <span className="opacity-70">{preset.scale.toFixed(1)}×</span>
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
                    <span>{isCurrent ? 'Enfocada en sala ↑' : 'Enfocar zona en la obra ↑'}</span>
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
              [ DESCRIPCIÓN EDITORIAL ]
            </p>
            <ScrollPaintedText className="font-display text-2xl leading-[1.45] sm:text-[28px]">
              {artwork.description_es}
            </ScrollPaintedText>
            <ScrollPaintedText className="text-base leading-relaxed">
              Esta ficha armoniza el registro institucional de {artwork.museum.name} bajo un esquema bilingüe verificable. Ningún dato de datación, procedencia o iconografía se completa mediante suposiciones: cuando el archivo abierto calla un detalle, la ficha lo declara explícitamente.
            </ScrollPaintedText>
          </div>

          {(() => {
            const cardData = buildTransparentCardData(artwork, lang);
            return (
              <aside
                id="ficha-transparente"
                data-testid="transparent-file"
                data-ficha-face={fichaFace}
                aria-label="Ficha transparente"
                className="lg:col-span-5 card-surface scroll-mt-24 p-6 space-y-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono-label text-[var(--color-accent)]">
                      [ FICHA TRANSPARENTE · UNESCO ]
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-medium text-[var(--color-ink)]">
                      {lang === 'en' ? 'Verified & missing facts' : 'Qué sabemos y qué no consta'}
                    </h2>
                  </div>

                  <div
                    role="group"
                    aria-label={lang === 'en' ? 'Transparent file view' : 'Cara de ficha transparente'}
                    className="inline-flex rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] p-0.5 font-mono text-[10px]"
                  >
                    <button
                      type="button"
                      data-testid="ficha-tab-redactions"
                      aria-pressed={fichaFace === 'redactions'}
                      onClick={() => setFichaFace('redactions')}
                      className={cn(
                        'rounded-[5px] px-2.5 py-1 cursor-pointer transition-colors',
                        fichaFace === 'redactions'
                          ? 'bg-[var(--color-accent)] text-white font-semibold'
                          : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
                      )}
                    >
                      {lang === 'en' ? 'Stamps' : 'Sellos'} ({cardData.redactions.length})
                    </button>
                    <button
                      type="button"
                      data-testid="ficha-tab-known"
                      aria-pressed={fichaFace === 'known'}
                      onClick={() => setFichaFace('known')}
                      className={cn(
                        'rounded-[5px] px-2.5 py-1 cursor-pointer transition-colors',
                        fichaFace === 'known'
                          ? 'bg-[var(--color-ink)] text-[var(--color-canvas)] font-semibold'
                          : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
                      )}
                    >
                      {lang === 'en' ? 'Verified' : 'Verificado'} ({cardData.known.length})
                    </button>
                  </div>
                </div>

                {fichaFace === 'redactions' ? (
                  <div className="space-y-2.5">
                    <p className="font-mono text-[11px] font-semibold uppercase text-[var(--color-accent)]">
                      {lang === 'en'
                        ? 'Documented gaps & chronological normalizations'
                        : 'Ausencias y correcciones documentadas'}
                    </p>
                    <ul className="space-y-2.5">
                      {cardData.redactions.map((red) => (
                        <li
                          key={red.label}
                          className="rounded-[8px] border border-dashed border-[var(--color-border-strong)] bg-[var(--color-canvas)] p-3 space-y-1"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-medium text-xs text-[var(--color-ink)]">
                              {red.label}
                            </span>
                            <span
                              className={cn(
                                'rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold',
                                red.stamp === 'CORREGIDO'
                                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                  : red.stamp === 'INCOMPLETO'
                                    ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                                    : 'bg-[var(--color-accent)]/12 text-[var(--color-accent)]'
                              )}
                            >
                              [ {red.stamp} ]
                            </span>
                          </div>
                          <p className="text-xs leading-relaxed text-[var(--color-ink-secondary)]">
                            {red.reason}
                          </p>
                        </li>
                      ))}
                    </ul>
                    <p className="pt-1 font-mono text-[10px] text-[var(--color-muted)]">
                      {lang === 'en' ? 'Source credit:' : 'Crédito institucional:'} {artwork.credits}
                    </p>
                  </div>
                ) : (
                  <dl className="space-y-2.5 text-xs">
                    {cardData.known.map((field) => (
                      <div
                        key={field.label}
                        className="border-b border-[var(--color-border)]/70 pb-2 last:border-b-0 last:pb-0"
                      >
                        <dt className="font-mono text-[10px] uppercase text-[var(--color-muted)]">
                          {field.label}
                        </dt>
                        <dd className="mt-0.5 font-medium text-[var(--color-ink)]">
                          {field.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
              </aside>
            );
          })()}
        </section>

        {/* Voces Plurales / Repatriación Digital (Variante 3) */}
        <PluralVoicesPanel artwork={artwork} onIndigenousNamesChange={setIndigenousNames} />

        {/* Related objects */}
        {related.length > 0 && (
          <section
            aria-labelledby="related-heading"
            className="deferred-section space-y-5 border-t border-[var(--color-border)] pt-10"
          >
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="font-mono-label text-[var(--color-muted)]">
                  [ CONTINUAR LA EXPLORACIÓN ]
                </p>
                <h2
                  id="related-heading"
                  className="mt-1 font-display text-3xl font-medium text-[var(--color-ink)]"
                >
                  Obras en diálogo
                </h2>
              </div>
              <Link
                to="/collection"
                onClick={(e) => {
                  e.preventDefault();
                  runViewTransition(() => navigate('/collection'), 'back');
                }}
                className="font-mono text-xs text-[var(--color-ink)] hover:underline"
              >
                Ver toda la colección →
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

      {zoomOpen && (
        <LookingRoomZoom
          artwork={artwork}
          unknownItems={unknownItems}
          onClose={() => setZoomOpen(false)}
        />
      )}
    </div>
  );
}
