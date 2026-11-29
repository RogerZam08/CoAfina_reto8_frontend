import { lazy, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Compass, Layers, Map, Search, Sparkles } from 'lucide-react';
import { FEATURED_HERO_STATIC, useCollection } from '../context/CollectionContext';
import { ArtworkCard } from '../components/ArtworkCard';
import { ArtworkImage } from '../components/ui/ArtworkImage';
import { QuickViewDrawer } from '../components/QuickViewDrawer';
import { ExpeditionRoutes } from '../components/ExpeditionRoutes';
import { Passport } from '../components/Passport';
import { RoomModeSwitcher } from '../components/RoomModeSwitcher';
import { ExpeditionThread } from '../components/ExpeditionThread';
import { buildResponsiveImageSources } from '../../lib/images';
import { runViewTransition } from '../../lib/view-transition';
import { useLanguage } from '../context/LanguageContext';
import { catalogStats } from '../../lib/catalog-stats';
import { copyHome } from '../../lib/copy-home';
import { localizedTitle, translateCulture, translateEraSuffix } from '../../lib/i18n-data';
import './home-hero.css';
import type { ArtworkObject } from '../../lib/schema';

const GuidedExpedition = lazy(() => import('../components/GuidedExpedition').then(module => ({ default: module.GuidedExpedition })));

const HERO_CROSSFADE_IDS = [
  'cleveland-1962-32',
  'rietberg-2025-614',
  'rietberg-2025-1172',
] as const;

const QUICK_CULTURES = ['Maya', 'Valdivia', 'Chancay', 'Nasca', 'Taíno', 'Chupícuaro'] as const;

const OSMO_EASE = [0.625, 0.05, 0, 1] as const;
const MAGIC_EASE = [0.33, 0, 0, 1] as const;

export function HomePage() {
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();
  const { objects, loading } = useCollection();
  const { tr, lang } = useLanguage();
  const copy = copyHome(lang);

  const [params, setParams] = useSearchParams();
  const guided = params.get('visita') === 'guiada';
  const opener = useRef('hero-guided');
  const wasGuided = useRef(guided);
  useLayoutEffect(() => {
    if (wasGuided.current && !guided) {
      document.querySelector<HTMLButtonElement>(`[data-testid="${opener.current}"]`)?.focus();
    }
    wasGuided.current = guided;
  }, [guided]);

  function openGuided(id: string) {
    opener.current = id;
    const next = new URLSearchParams(params);
    next.set('visita', 'guiada');
    setParams(next, { replace: true });
  }
  function exitGuided() {
    const next = new URLSearchParams(params);
    next.delete('visita');
    setParams(next, { replace: true });
  }
  const [heroIndex, setHeroIndex] = useState(0);
  const [heroQuery, setHeroQuery] = useState('');
  const [quickViewItem, setQuickViewItem] = useState<ArtworkObject | null>(null);
  // 3 real artworks for Huxley hero crossfade (1280w desktop / 960w mobile)
  const heroArtworks = useMemo(() => {
    const resolved = HERO_CROSSFADE_IDS.map((id) => objects.find((o) => o.id === id)).filter(
      (o): o is ArtworkObject => Boolean(o)
    );
    if (resolved.length === 0) return [FEATURED_HERO_STATIC];
    return resolved;
  }, [objects]);

  // Sin pase automático: la pieza cambia solo cuando la persona elige otra pestaña (T-051).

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

  if (guided) {
    return (
      <GuidedExpedition
        objects={objects}
        onExitGuided={exitGuided}
      />
    );
  }

  return (
    <div className="bg-[var(--color-canvas)] text-[var(--color-ink)]">
      <HomeHeroSection
        activeHero={activeHero}
        activeHeroSpec={activeHeroSpec}
        heroArtworks={heroArtworks}
        heroIndex={heroIndex}
        onSelectHero={setHeroIndex}
        onNavigate={(target) => runViewTransition(() => navigate(target), 'forward')}
        onGuided={() => openGuided('hero-guided')}
      />

      {/* =====================================================================
          SECOND ROW (PRÄGEN DISCIPLINE): DEMOTED SEARCH + QUICK CULTURE CHIPS
         ===================================================================== */}
      <section
        aria-label={copy.search.rowAria}
        className="border-b border-[var(--color-border)] bg-[var(--color-canvas)] py-6"
      >
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <form
            onSubmit={handleHeroSearch}
            role="search"
            aria-label={copy.search.formAria}
            className="flex w-full max-w-xl items-center gap-2 rounded-[8px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] p-1.5 transition-colors focus-within:border-[var(--color-primary)] focus-within:ring-2 focus-within:ring-[var(--color-primary)]/30"
          >
            <Search className="ml-2.5 h-4 w-4 shrink-0 text-[var(--color-muted)]" aria-hidden="true" />
            <input
              type="search"
              value={heroQuery}
              onChange={(e) => setHeroQuery(e.target.value)}
              placeholder={copy.search.placeholder}
              aria-label={copy.search.inputAria}
              className="h-9 w-full bg-transparent text-sm text-[var(--color-ink)] placeholder:text-[var(--color-muted)] focus:outline-none"
            />
            <button
              type="submit"
              className="pressable h-9 shrink-0 rounded-[6px] bg-[var(--color-ink)] px-4 text-xs font-medium text-[var(--color-canvas)] hover:bg-[var(--color-primary-hover)] cursor-pointer"
            >
              {copy.search.submit}
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono-label text-[10px] text-[var(--color-muted)] mr-1">
              {copy.search.quickAccess}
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
                {translateCulture(culture, lang)}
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
          <div className="mb-8 flex justify-end">
            <button
              type="button"
              data-testid="toggle-guided-mode"
              onClick={() => openGuided('toggle-guided-mode')}
              className="pressable inline-flex min-h-11 items-center gap-2 rounded-full border border-[#f4f3ee]/40 px-5 text-sm font-semibold text-[#f4f3ee] hover:border-[#f4f3ee] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f07465] cursor-pointer"
            >
              {tr.homeHero.guided}
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
          <ExpeditionRoutes objects={objects} />
        </div>
      </div>

      {/* =====================================================================
          FIX 6 (v8): "VOCES DEL ARCHIVO" — QUIET READING-ROOM SECTION (PAPER)
          3 objects speaking in verified first person (1 per route: Maya, Valdivia, Textil)
         ===================================================================== */}
      <section
        aria-labelledby="voces-archivo-heading"
        data-testid="home-voces-section"
        className="border-b border-[var(--color-border)] bg-[var(--color-canvas)] py-16 sm:py-22 text-[var(--color-ink)]"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono-label text-[var(--color-muted)]">
                {copy.voices.kicker}
              </p>
              <h2
                id="voces-archivo-heading"
                className="mt-2 font-display heading-chapter font-medium leading-[1.02] text-[var(--color-ink)]"
              >
                {copy.voices.heading}
              </h2>
            </div>
            <p className="max-w-md text-sm text-[var(--color-muted)]">
              {copy.voices.intro}
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {copy.voices.items.map((entry, idx) => {
              const art = objects.find((o) => o.id === entry.id);
              if (!art) return null;
              const title = localizedTitle(art, lang).text;
              const date = translateEraSuffix(art.date_label, lang);
              return (
                <motion.article
                  key={entry.id}
                  data-testid={`voces-card-${entry.id}`}
                  initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: prefersReduced ? 0.15 : 0.45,
                    delay: prefersReduced ? 0 : idx * 0.32,
                    ease: MAGIC_EASE,
                  }}
                  className="card-surface flex flex-col overflow-hidden"
                >
                  <ArtworkImage
                    src={art.image_thumb_400}
                    fullSrc={art.image_full}
                    fallbackSrc={art.image_fallback}
                    alt={title}
                    dominantTone={art.dominant_tone}
                    variant="card"
                    aspectClassName="aspect-[4/3]"
                  />
                  <div className="flex flex-1 flex-col justify-between p-5 space-y-4">
                    <div className="space-y-2.5">
                      <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--color-accent)]">
                        {entry.routeLabel}
                      </p>
                      <blockquote className="font-display text-lg italic leading-snug text-[var(--color-ink)]">
                        {entry.voice}
                      </blockquote>
                    </div>

                    <div className="space-y-3 border-t border-[var(--color-border)] pt-3">
                      <p className="font-mono text-[11px] leading-snug text-[var(--color-muted)]">
                        <strong className="font-semibold text-[var(--color-ink)]">
                          {title}
                        </strong>{' '}
                        · {date} · {art.museum.name}
                      </p>
                      <Link
                        to={`/object/${encodeURIComponent(art.id)}`}
                        onClick={(e) => {
                          e.preventDefault();
                          runViewTransition(
                            () => navigate(`/object/${encodeURIComponent(art.id)}`),
                            'forward'
                          );
                        }}
                        className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[var(--color-ink)] hover:text-[var(--color-accent)] hover:underline"
                      >
                        <span>{copy.voices.openRecord}</span>
                      </Link>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </div>
      </section>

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
                {copy.steps.kicker}
              </p>
              <h2
                id="how-expedition-works"
                className="mt-2 font-display heading-chapter font-medium leading-[1.02] text-[var(--color-ink)]"
              >
                {copy.steps.heading}
              </h2>
            </div>
            <p className="max-w-md text-sm text-[var(--color-muted)]">
              {copy.steps.intro}
            </p>
          </div>

          <div className="grid gap-8 border-t border-[var(--color-border)] pt-10 md:grid-cols-3">
            {copy.steps.items.map((step, idx) => (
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
                  {copy.curation.kicker}
                </p>
                <h2
                  id="featured-six-heading"
                  className="mt-2 font-display heading-chapter font-medium leading-[1.04] text-[#141413]"
                >
                  {copy.curation.heading}
                </h2>
              </div>
              <span className="font-mono text-xs text-[#524b42]">
                {copy.curation.counter(featuredSix.length, objects.length)}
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
                <span>{copy.curation.teasingLine}</span>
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
                {copy.curation.kitKicker}
              </p>
              <RoomModeSwitcher compact />
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <button
                type="button"
                onClick={() => runViewTransition(() => navigate('/games#geografia'), 'forward')}
                className="pressable flex flex-col justify-between gap-4 rounded-[10px] border border-[#b52f21]/35 bg-[#f7f6f2] p-5 text-left hover:border-[#b52f21] cursor-pointer"
              >
                <Sparkles className="h-5 w-5 text-[#b52f21]" aria-hidden="true" />
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#b52f21]">
                    {copy.curation.cards.expedition.tag}
                  </p>
                  <p className="mt-1 font-display text-lg font-medium text-[#141413]">
                    {copy.curation.cards.expedition.title}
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
                    {copy.curation.cards.challenge.tag}
                  </p>
                  <p className="mt-1 font-display text-lg font-medium text-[#141413]">
                    {copy.curation.cards.challenge.title}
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
                    {copy.curation.cards.curation.tag}
                  </p>
                  <p className="mt-1 font-display text-lg font-medium text-[#141413]">
                    {copy.curation.cards.curation.title}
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
                    {copy.curation.cards.timeline.tag}
                  </p>
                  <p className="mt-1 font-display text-lg font-medium text-[#141413]">
                    {copy.curation.cards.timeline.title}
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
              {copy.museums.kicker}
            </p>
            <h2 className="font-display heading-chapter font-medium leading-[1.04]">
              {copy.museums.heading}
            </h2>
            <p className="text-sm leading-relaxed text-[#b8b5ad] sm:text-base">
              {copy.museums.summary(objects.length, new Set(objects.map(o => o.museum.id)).size)}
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
            <span>{copy.museums.cta}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <QuickViewDrawer artwork={quickViewItem} onClose={() => setQuickViewItem(null)} />
    </div>
  );
}

interface HomeHeroSectionProps {
  activeHero: ArtworkObject;
  activeHeroSpec: ReturnType<typeof buildResponsiveImageSources>;
  heroArtworks: ArtworkObject[];
  heroIndex: number;
  onSelectHero: (index: number) => void;
  onNavigate: (target: string) => void;
  onGuided: () => void;
}

/**
 * Héroe del Inicio (T-051): mismo lenguaje que la portada (papel, Newsreader, rótulos en mono).
 * Una sola acción primaria; la pieza en portada con su cartela; cifras que salen de los datos y no
 * cambian de sitio mientras se sincroniza el catálogo.
 */
function HomeHeroSection({ activeHero, activeHeroSpec, heroArtworks, heroIndex, onSelectHero, onNavigate, onGuided }: HomeHeroSectionProps) {
  const location = useLocation();
  const { tr, lang } = useLanguage();
  const t = tr.homeHero;
  const copy = copyHome(lang);
  const heroNumber = useMemo(() => new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'es-MX'), [lang]);
  const { objects, curatedObjects, syncing, syncFailed } = useCollection();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  useEffect(() => {
    if (location.state?.fromDoor) titleRef.current?.focus({ preventScroll: true });
  }, [location.key, location.state]);

  const curatedCount = curatedObjects?.length ?? 0;
  // El catálogo solo se cuenta cuando la API respondió: mientras tanto la cifra no salta de 19 a 751.
  const catalogReady = Boolean(curatedObjects) && !syncing && !syncFailed && objects !== curatedObjects;
  const catalog = useMemo(() => catalogStats(objects), [objects]);

  const onTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, i: number) => {
    const n = heroArtworks.length;
    const next =
      e.key === 'ArrowRight' || e.key === 'ArrowDown' ? (i + 1) % n
      : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? (i - 1 + n) % n
      : e.key === 'Home' ? 0
      : e.key === 'End' ? n - 1
      : null;
    if (next === null) return;
    e.preventDefault();
    onSelectHero(next);
    tabRefs.current[next]?.focus();
  };

  const activeHeroTitle = localizedTitle(activeHero, lang).text;
  const activeHeroCulture = translateCulture(activeHero.culture, lang);
  const activeHeroDate = translateEraSuffix(activeHero.date_label, lang);
  const place = [activeHeroCulture, activeHeroDate].filter(Boolean).join(' · ');

  return (
    <section aria-labelledby="home-hero-title" className="home-hero">
      <div className="home-hero__copy">
        <p className="home-hero__kicker">{t.kicker}</p>
        <h1 id="home-hero-title" ref={titleRef} tabIndex={-1} className="home-hero__title">
          {t.title}
        </h1>
        <p className="home-hero__sub">{t.subtitle}</p>
        <div className="home-hero__actions">
          <button type="button" className="home-hero__cta" onClick={() => onNavigate('/map')}>
            {t.cta}
            <ArrowRight size={18} aria-hidden="true" />
          </button>
          <button type="button" className="home-hero__ghost" data-testid="hero-guided" onClick={onGuided}>
            {t.guided}
          </button>
        </div>
        {/* T-073: las cifras van con el texto (no al pie del héroe) y salen del catálogo cargado. */}
        <dl className="home-hero__stats" aria-busy={syncing || !curatedObjects}>
          <div>
            <dt>{t.curated}</dt>
            <dd>
              <b>{curatedCount ? heroNumber.format(curatedCount) : '—'}</b>
              <span>{curatedCount ? t.pieces(curatedCount) : t.syncing}</span>
            </dd>
          </div>
          <div>
            <dt>{t.catalog}</dt>
            <dd>
              <b>{catalogReady ? heroNumber.format(catalog.total) : '—'}</b>
              <span>
                {catalogReady
                  ? `${t.pieces(catalog.total)} ${t.fromMuseums(catalog.museums)}`
                  : syncFailed
                    ? t.syncFailed
                    : t.syncing}
              </span>
            </dd>
          </div>
        </dl>
      </div>

      <div className="home-hero__work">
        <figure
          className="home-hero__plate"
          id="home-hero-panel"
          role={heroArtworks.length > 1 ? 'tabpanel' : undefined}
          aria-labelledby={heroArtworks.length > 1 ? `home-hero-tab-${heroIndex}` : undefined}
        >
          <div className="home-hero__frame">
            <img
              key={activeHero.id}
              data-testid="home-hero-img"
              src={activeHeroSpec.src}
              srcSet={activeHeroSpec.srcSet}
              sizes="(max-width: 899px) 92vw, 40vw"
              fetchPriority="high"
              loading="eager"
              decoding="async"
              onError={(e) => {
                if (activeHeroSpec.fallbackSrc && e.currentTarget.src !== activeHeroSpec.fallbackSrc) {
                  e.currentTarget.src = activeHeroSpec.fallbackSrc;
                  e.currentTarget.removeAttribute('srcset');
                }
              }}
              alt={copy.hero.artworkAlt(activeHeroTitle, activeHeroCulture, activeHero.museum.name)}
              referrerPolicy="no-referrer"
            />
          </div>
          <figcaption className="home-hero__label">
            <span className="home-hero__label-text">
              <span className="home-hero__label-place">{place}</span>
              <span className="home-hero__label-title">{activeHeroTitle}</span>
              <span className="home-hero__label-museum">{activeHero.museum.name}</span>
            </span>
            <Link className="home-hero__record" to={`/object/${activeHero.id}`}>
              {t.openRecord}
              <span className="sr-only">{copy.hero.openRecordAria(activeHeroTitle)}</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </figcaption>
        </figure>

        {heroArtworks.length > 1 && (
          <div className="home-hero__tabs" role="tablist" aria-label={t.selectorLabel}>
            {heroArtworks.map((art, i) => (
              <button
                key={art.id}
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                id={`home-hero-tab-${i}`}
                type="button"
                role="tab"
                aria-selected={i === heroIndex}
                aria-controls="home-hero-panel"
                tabIndex={i === heroIndex ? 0 : -1}
                onClick={() => onSelectHero(i)}
                onKeyDown={(e) => onTabKeyDown(e, i)}
                className="home-hero__tab"
              >
                <span className="home-hero__tab-num">0{i + 1}</span>
                <span>{translateCulture(art.culture, lang)}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
