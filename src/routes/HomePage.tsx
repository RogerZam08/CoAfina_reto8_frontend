import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { ArrowRight, Compass, Layers, Map, Search, Sparkles } from 'lucide-react';
import { FEATURED_HERO_STATIC, useCollection } from '../context/CollectionContext';
import { ArtworkCard } from '../components/ArtworkCard';
import { QuickViewDrawer } from '../components/QuickViewDrawer';
import { ExpeditionRoutes } from '../components/ExpeditionRoutes';
import { GuidedExpedition } from '../components/GuidedExpedition';
import { CuratedToursModal } from '../components/tours/CuratedToursModal';
import { useLanguage } from '../context/LanguageContext';
import { Passport } from '../components/Passport';
import { RoomModeSwitcher } from '../components/RoomModeSwitcher';
import { ExpeditionThread } from '../components/ExpeditionThread';
import { buildResponsiveImageSources } from '../../lib/images';
import { runViewTransition } from '../../lib/view-transition';
import { DOOR_OPENED_EVENT, shouldWaitForDoorSignal } from '../../lib/door-events';
import type { ArtworkObject } from '../../lib/schema';

const HERO_CROSSFADE_IDS = [
  'cleveland-1962-32',
  'rietberg-2025-614',
  'rietberg-2025-1172',
] as const;

const BRAND_LETTERS = 'AMATOHTLI'.split('');
const QUICK_CULTURES = ['Maya', 'Valdivia', 'Chancay', 'Nasca', 'Taíno', 'Chupícuaro'] as const;

const SPLIT_WORD_STEPS = [
  {
    num: '01',
    top: 'Elige',
    bottom: 'tu ruta',
    body: 'Empieza por región, por el recorrido cartográfico o por una de las tres puertas temáticas de la muestra.',
  },
  {
    num: '02',
    top: 'Sigue',
    bottom: 'el mapa',
    body: 'Observa el arco que une la región de origen en las Américas con el museo que hoy conserva la pieza.',
  },
  {
    num: '03',
    top: 'Abre',
    bottom: 'el expediente',
    body: 'Inspecciona capas fotográficas, ficha transparente de lo conocido y desconocido, y enlace permanente al catálogo.',
  },
] as const;

const OSMO_EASE = [0.625, 0.05, 0, 1] as const;
const MAGIC_EASE = [0.33, 0, 0, 1] as const;

export function HomePage() {
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();
  const { objects, loading } = useCollection();
  const { tr } = useLanguage();

  const [mode, setMode] = useState<'free' | 'guided'>('free');
  const [heroIndex, setHeroIndex] = useState(0);
  const [heroQuery, setHeroQuery] = useState('');
  const [quickViewItem, setQuickViewItem] = useState<ArtworkObject | null>(null);
  const [toursOpen, setToursOpen] = useState(false);
  const [doorReady, setDoorReady] = useState<boolean>(() => !shouldWaitForDoorSignal());

  useEffect(() => {
    if (doorReady) return;
    const onOpened = () => setDoorReady(true);
    window.addEventListener(DOOR_OPENED_EVENT, onOpened, { once: true });
    return () => window.removeEventListener(DOOR_OPENED_EVENT, onOpened);
  }, [doorReady]);

  const heroSectionRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroSectionRef,
    offset: ['start start', 'end start'],
  });

  // Agrumea / Phase 3: Hero parallax 0.2x scroll, capped at 40px
  const heroImageY = useTransform(heroScrollProgress, [0, 1], [0, prefersReduced ? 0 : 40]);
  // Polpharma: Hero question subtle scale/label transition on scroll
  const pinnedLabelOpacity = useTransform(heroScrollProgress, [0.18, 0.42], [0, 1]);

  // 3 real artworks for Huxley hero crossfade (1280w desktop / 960w mobile)
  const heroArtworks = useMemo(() => {
    const resolved = HERO_CROSSFADE_IDS.map((id) => objects.find((o) => o.id === id)).filter(
      (o): o is ArtworkObject => Boolean(o)
    );
    if (resolved.length === 0) return [FEATURED_HERO_STATIC];
    return resolved;
  }, [objects]);

  useEffect(() => {
    if (prefersReduced || mode !== 'free' || heroArtworks.length < 2) return;
    const timer = window.setInterval(() => {
      setHeroIndex((i) => (i + 1) % heroArtworks.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [prefersReduced, mode, heroArtworks.length]);

  const activeHero = heroArtworks[heroIndex % heroArtworks.length] ?? FEATURED_HERO_STATIC;
  const activeHeroSpec = useMemo(
    () =>
      buildResponsiveImageSources({
        thumbUrl: activeHero.image_thumb_400,
        fullUrl: activeHero.image_full,
        fallbackUrl: activeHero.image_fallback,
        variant: 'hero',
      }),
    [activeHero]
  );

  // Two26 discipline: exactly 6 featured works on Home + teasing line to /collection
  const featuredSix = useMemo(() => {
    const f = objects.filter((o) => o.featured);
    const rest = objects.filter((o) => !o.featured);
    return [...f, ...rest].slice(0, 6);
  }, [objects]);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = heroQuery.trim();
    const target = q ? `/collection?q=${encodeURIComponent(q)}` : '/collection';
    runViewTransition(() => navigate(target), 'forward');
  };

  if (mode === 'guided') {
    return (
      <GuidedExpedition
        objects={objects}
        onExitGuided={() => setMode('free')}
      />
    );
  }

  return (
    <div className="bg-[var(--color-canvas)] text-[var(--color-ink)]">
      {/* =====================================================================
          ACT 0 (OBSIDIAN CHAPTER): HUXLEY TITLE SEQUENCE + AUGE LOW-ANCHORED
          GIANT ITALIC + AGRUMEA PARALLAX HERO (NO STATS STRIP ABOVE THE FOLD)
         ===================================================================== */}
      <section
        ref={heroSectionRef}
        aria-label="Sala principal"
        className="relative min-h-[calc(100svh-4rem)] w-full overflow-hidden bg-[#141413] text-[#f7f6f2]"
      >
        {/* Fix 6: Blurred darkened copy of same artwork behind sharp scale-1.0 protagonist (no 1.04 upscale, no black bars) */}
        <motion.div
          style={{ y: heroImageY }}
          className="absolute inset-0 overflow-hidden"
        >
          <img
            key={`blur-${activeHero.id}`}
            src={activeHeroSpec.src}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="artwork-blurred-matte pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
          />
          <img
            key={activeHero.id}
            data-testid="home-hero-img"
            src={activeHeroSpec.src}
            srcSet={activeHeroSpec.srcSet}
            sizes={activeHeroSpec.sizes}
            fetchPriority="high"
            loading="eager"
            decoding="sync"
            onError={(e) => {
              if (activeHeroSpec.fallbackSrc && e.currentTarget.src !== activeHeroSpec.fallbackSrc) {
                e.currentTarget.src = activeHeroSpec.fallbackSrc;
                e.currentTarget.removeAttribute('srcset');
              }
            }}
            alt={`${activeHero.title_es} — ${activeHero.culture}, ${activeHero.museum.name}`}
            referrerPolicy="no-referrer"
            className="relative z-[1] h-full w-full object-cover object-center transition-opacity duration-700"
          />
          <div className="absolute inset-0 z-[2] bg-gradient-to-t from-[#141413] via-[#141413]/42 to-[#141413]/34" />
        </motion.div>

        <div className="relative z-10 mx-auto flex min-h-[calc(100svh-4rem)] max-w-7xl flex-col justify-between px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          {/* Top row: Huxley letter-by-letter AMATOHTLI + Lumen Guided/Free mode toggle */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div
                aria-label="Amatohtli"
                className="flex items-baseline gap-[0.06em] font-mono text-xs font-medium tracking-[0.26em] text-[#f7f6f2]/88 sm:text-sm"
              >
                {BRAND_LETTERS.map((ch, idx) => (
                  <motion.span
                    key={`${ch}-${idx}`}
                    initial={prefersReduced ? false : { opacity: 0, y: -8 }}
                    animate={doorReady ? { opacity: 1, y: 0 } : { opacity: 0, y: -8 }}
                    transition={{
                      duration: 0.35,
                      delay: prefersReduced ? 0 : idx * 0.06,
                      ease: MAGIC_EASE,
                    }}
                  >
                    {ch}
                  </motion.span>
                ))}
              </div>
              <motion.p
                style={{ opacity: prefersReduced ? 0 : pinnedLabelOpacity }}
                className="font-mono text-[10px] tracking-[0.18em] text-[#f07465] uppercase"
              >
                [ 00 · SALA PRINCIPAL ]
              </motion.p>
            </div>

            {/* Lumen Artspace literal dual-mode toggle */}
            <div
              role="group"
              aria-label="Modo de recorrido"
              className="inline-flex items-center rounded-[8px] border border-white/20 bg-black/50 p-1 backdrop-blur-md"
            >
              <button
                type="button"
                onClick={() => setMode('free')}
                aria-pressed={mode === 'free'}
                className="rounded-[6px] bg-[#f7f6f2] px-3 py-1.5 font-mono text-[11px] font-medium text-[#141413] cursor-pointer"
              >
                Exploración libre
              </button>
              <button
                type="button"
                data-testid="toggle-guided-mode"
                onClick={() => setMode('guided')}
                aria-pressed={false}
                className="rounded-[6px] px-3 py-1.5 font-mono text-[11px] font-medium text-[#f7f6f2] hover:bg-white/12 cursor-pointer"
              >
                Visita guiada (5 paradas)
              </button>
            </div>
          </div>

          {/* Bottom-anchored AUGE giant display italic + Prägen single focus CTA */}
          <div className="space-y-6 pb-2 pt-16 sm:pt-24">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-4xl space-y-4">
                <p className="font-mono-label text-[#b8b5ad]">
                  [ {activeHero.culture} · {activeHero.date_label} · {activeHero.museum.name} ]
                </p>
                <motion.h1
                  initial={prefersReduced ? false : { opacity: 0, y: 22 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.65, ease: OSMO_EASE }}
                  className="font-display heading-hero font-medium italic leading-[0.94] tracking-[-0.04em] text-[#f7f6f2]"
                >
                  ¿Qué quieres descubrir hoy?
                </motion.h1>
                <motion.p
                  initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.08, ease: OSMO_EASE }}
                  className="max-w-xl text-sm leading-relaxed text-[#f7f6f2]/82 sm:text-base"
                >
                  Obras precolombinas verificadas del Museum Rietberg, Cleveland Museum of Art, Birmingham Museum of Art y el Museo Chileno de Arte Precolombino, reunidas en una sola exploración con metadatos honestos.
                </motion.p>
              </div>

              {/* Single clear primary CTA + curated tours trigger + secondary link */}
              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.16, ease: OSMO_EASE }}
                className="flex flex-col items-start gap-2.5 sm:flex-row sm:items-center lg:flex-col lg:items-end"
              >
                <button
                  type="button"
                  onClick={() => runViewTransition(() => navigate('/map'), 'forward')}
                  className="btn-journey-accent inline-flex h-12 items-center gap-2.5 rounded-[8px] px-6 text-sm font-medium shadow-[var(--shadow-overlay)] cursor-pointer"
                >
                  <Map className="h-4 w-4" aria-hidden="true" />
                  <span>Ver el viaje en el mapa</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  data-testid="home-open-tours-btn"
                  onClick={() => setToursOpen(true)}
                  className="pressable inline-flex h-10 items-center gap-1.5 rounded-[7px] border border-white/25 bg-white/10 px-4 font-mono text-xs text-[#f7f6f2] hover:bg-white/20 cursor-pointer"
                >
                  <Compass className="h-3.5 w-3.5 text-[#f07465]" aria-hidden="true" />
                  <span>{tr.tours.ctaOpen}</span>
                </button>
                <Link
                  to={`/object/${encodeURIComponent(activeHero.id)}`}
                  onClick={(e) => {
                    e.preventDefault();
                    runViewTransition(
                      () => navigate(`/object/${encodeURIComponent(activeHero.id)}`),
                      'forward'
                    );
                  }}
                  className="font-mono text-[11px] text-[#f7f6f2]/80 hover:text-[#f7f6f2] hover:underline"
                >
                  Abrir ficha: {activeHero.title_es} →
                </Link>
              </motion.div>
            </div>

            {/* Bottom bar: 3-artwork crossfade switcher + Two26 tiny looping scribe/potter motif */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-4">
              <div className="flex items-center gap-2" role="tablist" aria-label="Obras en portada">
                {heroArtworks.map((art, i) => (
                  <button
                    key={art.id}
                    type="button"
                    role="tab"
                    aria-selected={i === heroIndex}
                    onClick={() => setHeroIndex(i)}
                    className={`pressable rounded-[4px] px-2.5 py-1 font-mono text-[11px] cursor-pointer ${
                      i === heroIndex
                        ? 'bg-[#f7f6f2] text-[#141413]'
                        : 'bg-white/8 text-[#b8b5ad] hover:bg-white/16 hover:text-[#f7f6f2]'
                    }`}
                  >
                    0{i + 1} · {art.culture}
                  </button>
                ))}
              </div>

              {/* Two26 subtle looping line-drawn museum figures motif (small, below headline) */}
              <div
                aria-hidden="true"
                className="hidden md:flex items-center gap-4 text-[#b8b5ad]/85"
              >
                <div className="walking-figure flex items-center gap-1.5">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
                    <circle cx="9" cy="5" r="2.2" />
                    <path d="M9 7.5v7m0-4 5-1.5M9 14.5 6.5 21M9 14.5l2.5 6.5" strokeLinecap="round" />
                    <rect x="14" y="4" width="8" height="6" rx="1" />
                  </svg>
                  <span className="font-mono text-[10px] tracking-[0.14em]">RIETBERG</span>
                </div>
                <div className="walking-figure flex items-center gap-1.5" style={{ animationDelay: '0.35s' }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
                    <circle cx="9" cy="5" r="2.2" />
                    <path d="M9 7.5v7m0-4 5-1.5M9 14.5 6.5 21M9 14.5l2.5 6.5" strokeLinecap="round" />
                    <rect x="14" y="4" width="8" height="6" rx="1" />
                  </svg>
                  <span className="font-mono text-[10px] tracking-[0.14em]">CLEVELAND</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECOND ROW (PRÄGEN DISCIPLINE): DEMOTED SEARCH + QUICK CULTURE CHIPS
         ===================================================================== */}
      <section
        aria-label="Búsqueda rápida"
        className="border-b border-[var(--color-border)] bg-[var(--color-canvas)] py-6"
      >
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <form
            onSubmit={handleHeroSearch}
            role="search"
            aria-label="Buscar en el catálogo"
            className="flex w-full max-w-xl items-center gap-2 rounded-[8px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] p-1.5"
          >
            <Search className="ml-2.5 h-4 w-4 shrink-0 text-[var(--color-muted)]" aria-hidden="true" />
            <input
              type="search"
              value={heroQuery}
              onChange={(e) => setHeroQuery(e.target.value)}
              placeholder="Busca cultura, material, museo o inventario (p. ej. Valdivia, oro, 1962.32)…"
              aria-label="Buscar obras"
              className="h-9 w-full bg-transparent text-sm text-[var(--color-ink)] placeholder:text-[var(--color-muted)] focus:outline-none"
            />
            <button
              type="submit"
              className="pressable h-9 shrink-0 rounded-[6px] bg-[var(--color-ink)] px-4 text-xs font-medium text-[var(--color-canvas)] hover:bg-[var(--color-primary-hover)] cursor-pointer"
            >
              Buscar
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono-label text-[10px] text-[var(--color-muted)] mr-1">
              Accesos:
            </span>
            {QUICK_CULTURES.map((culture) => (
              <button
                key={culture}
                type="button"
                onClick={() =>
                  runViewTransition(
                    () => navigate(`/collection?culture=${encodeURIComponent(culture)}`),
                    'forward'
                  )
                }
                className="pressable rounded-[6px] border border-[var(--color-border)] bg-[var(--color-canvas-elevated)] px-2.5 py-1 font-mono text-[11px] text-[var(--color-ink-secondary)] hover:border-[var(--color-ink)] hover:text-[var(--color-ink)] cursor-pointer"
              >
                {culture}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ONE-THREAD MOTIF (v5 Fix 8 — Dot's Two26 Audit): Curved textPath ribbon Hero -> Routes */}
      <div className="bg-[#171c24] pt-4">
        <ExpeditionThread variant="ribbon" />
      </div>

      {/* =====================================================================
          ACT 1 (DEEP INDIGO-SLATE CHAPTER): HUXLEY DRAGGABLE ROUTE SLIDER
         ===================================================================== */}
      <div className="bg-[#171c24] py-12 text-[#f4f3ee] sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ExpeditionRoutes objects={objects} />
        </div>
      </div>

      {/* =====================================================================
          ACT 2 (CALIZA CHAPTER): TWO26 SPLIT-WORD STEPS
         ===================================================================== */}
      <section
        aria-labelledby="how-expedition-works"
        className="bg-[var(--color-canvas)] py-18 sm:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono-label text-[var(--color-muted)]">
                [ ACTO 02 · CÓMO FUNCIONA LA EXPEDICIÓN ]
              </p>
              <h2
                id="how-expedition-works"
                className="mt-2 font-display heading-chapter font-medium leading-[1.02] text-[var(--color-ink)]"
              >
                Tres pasos sin barreras
              </h2>
            </div>
            <p className="max-w-md text-sm text-[var(--color-muted)]">
              Sin cuentas, sin muros de registro y con cada pieza enlazada a su catálogo institucional original.
            </p>
          </div>

          <div className="grid gap-8 border-t border-[var(--color-border)] pt-10 md:grid-cols-3">
            {SPLIT_WORD_STEPS.map((step, idx) => (
              <motion.div
                key={step.num}
                initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.4, delay: idx * 0.08, ease: MAGIC_EASE }}
                className="space-y-4"
              >
                <span className="font-mono text-xs text-[var(--color-muted)]">
                  [ {step.num} ]
                </span>
                <h3 className="font-display text-4xl font-medium leading-[0.96] tracking-[-0.035em] text-[var(--color-ink)] sm:text-5xl">
                  <span className="block">{step.top}</span>
                  <span className="block italic text-[var(--color-ink-secondary)]">
                    {step.bottom}
                  </span>
                </h3>
                <p className="text-sm leading-relaxed text-[var(--color-ink-secondary)]">
                  {step.body}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          ACT 3 (WARM CLAY CHAPTER): TWO26 6 FEATURED + TEASING LINE + KIT
         ===================================================================== */}
      <section
        aria-labelledby="featured-six-heading"
        className="border-y border-[var(--color-border)] bg-[#ede5db] py-18 text-[#141413] sm:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="space-y-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="font-mono-label text-[#524b42]">
                  [ ACTO 03 · SELECCIÓN CURATORIAL ]
                </p>
                <h2
                  id="featured-six-heading"
                  className="mt-2 font-display heading-chapter font-medium leading-[1.04] text-[#141413]"
                >
                  Seis piezas para abrir la conversación
                </h2>
              </div>
              <span className="font-mono text-xs text-[#524b42]">
                {featuredSix.length} DE {objects.length || 19} OBRAS VERIFICADAS
              </span>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-72 animate-pulse rounded-[10px] bg-black/8" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {featuredSix.map((item, idx) => (
                  <motion.div
                    key={item.id}
                    initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: 0.4, delay: idx * 0.04, ease: MAGIC_EASE }}
                  >
                    <ArtworkCard
                      artwork={item}
                      onQuickView={(art) => setQuickViewItem(art)}
                    />
                  </motion.div>
                ))}
              </div>
            )}

            {/* Two26 teasing line killing duplicate grids */}
            <div className="pt-4 text-center">
              <Link
                to="/collection"
                onClick={(e) => {
                  e.preventDefault();
                  runViewTransition(() => navigate('/collection'), 'forward');
                }}
                className="group inline-flex items-center gap-2 font-display text-2xl font-medium italic text-[#141413] underline decoration-[#141413]/35 underline-offset-8 transition-colors hover:decoration-[#b52f21] sm:text-3xl"
              >
                <span>Podríamos seguir, pero hay una colección entera para eso</span>
                <ArrowRight
                  className="h-6 w-6 transition-transform duration-300 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>

          {/* Explorer Kit strip (reachable new functions + Passport + Modo de sala) */}
          <div className="space-y-5 border-t border-[#141413]/15 pt-10">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="font-mono-label text-[#524b42]">
                [ KIT DEL EXPLORADOR · HERRAMIENTAS DE SALA ]
              </p>
              <RoomModeSwitcher compact />
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <button
                type="button"
                onClick={() => runViewTransition(() => navigate('/games#guardian'), 'forward')}
                className="pressable flex flex-col justify-between gap-4 rounded-[10px] border border-[#b52f21]/35 bg-[#f7f6f2] p-5 text-left hover:border-[#b52f21] cursor-pointer"
              >
                <Sparkles className="h-5 w-5 text-[#b52f21]" aria-hidden="true" />
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#b52f21]">
                    NUEVO · 90 SEGUNDOS
                  </p>
                  <p className="mt-1 font-display text-lg font-medium text-[#141413]">
                    Guardián de la colección
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => runViewTransition(() => navigate('/games'), 'forward')}
                className="pressable flex flex-col justify-between gap-4 rounded-[10px] border border-[#141413]/15 bg-[#f7f6f2] p-5 text-left hover:border-[#141413] cursor-pointer"
              >
                <Compass className="h-5 w-5 text-[#141413]" aria-hidden="true" />
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#524b42]">
                    RETO GEOGRÁFICO + PERFIL
                  </p>
                  <p className="mt-1 font-display text-lg font-medium text-[#141413]">
                    ¿De dónde viene? ¿Dónde está hoy?
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => runViewTransition(() => navigate('/collection?create=1'), 'forward')}
                className="pressable flex flex-col justify-between gap-4 rounded-[10px] border border-[#141413]/15 bg-[#f7f6f2] p-5 text-left hover:border-[#141413] cursor-pointer"
              >
                <Layers className="h-5 w-5 text-[#141413]" aria-hidden="true" />
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#524b42]">
                    CURADURÍA PROPIA
                  </p>
                  <p className="mt-1 font-display text-lg font-medium text-[#141413]">
                    Crea y comparte tu galería
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => runViewTransition(() => navigate('/timeline'), 'forward')}
                className="pressable flex flex-col justify-between gap-4 rounded-[10px] border border-[#141413]/15 bg-[#f7f6f2] p-5 text-left hover:border-[#141413] cursor-pointer"
              >
                <Map className="h-5 w-5 text-[#141413]" aria-hidden="true" />
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#524b42]">
                    4 000 AÑOS EN CAPÍTULOS
                  </p>
                  <p className="mt-1 font-display text-lg font-medium text-[#141413]">
                    Línea de tiempo viva
                  </p>
                </div>
              </button>
            </div>

            <Passport variant="collection" />
          </div>
        </div>
      </section>

      {/* =====================================================================
          ACT 4 (OBSIDIAN CHAPTER): MUSEUM REPATRIATION INVITATION
         ===================================================================== */}
      <section className="bg-[#141413] py-18 text-[#f7f6f2] sm:py-22">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:px-8">
          <div className="max-w-2xl space-y-3">
            <p className="font-mono-label text-[#b8b5ad]">
              [ ACTO 04 · PARA LOS MUSEOS ]
            </p>
            <h2 className="font-display heading-chapter font-medium leading-[1.04]">
              La repatriación digital empieza con metadatos legibles.
            </h2>
            <p className="text-sm leading-relaxed text-[#b8b5ad] sm:text-base">
              {objects.length || 19} obras verificadas · {new Set(objects.map((o) => o.museum.id)).size || 3} museos · 0 datos inventados · 100% con enlace permanente de catálogo. Consulta la tabla de equivalencias, el portal Open Data y las recomendaciones técnicas.
            </p>
          </div>

          <Link
            to="/museums"
            onClick={(e) => {
              e.preventDefault();
              runViewTransition(() => navigate('/museums'), 'forward');
            }}
            className="pressable inline-flex h-12 shrink-0 items-center gap-2 rounded-[8px] bg-[#f7f6f2] px-6 text-sm font-medium text-[#141413] hover:bg-[#e3dfd4]"
          >
            <span>Abrir Para los museos</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <QuickViewDrawer artwork={quickViewItem} onClose={() => setQuickViewItem(null)} />
      <CuratedToursModal open={toursOpen} onClose={() => setToursOpen(false)} />
    </div>
  );
}
