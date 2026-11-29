import './timeline-route.css';
import { TimelineRouteInk, useRouteClock, useEncounter } from './TimelineRouteInk';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type Variants,
  type MotionValue,
} from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { useCollection } from '../context/CollectionContext';
import { ERAS, classifyEra } from '../../lib/dates';
import { localizedEra, localizedTitle, translateEraSuffix } from '../../lib/i18n-data';
import { ERA_EDITORIAL_COPY, bubbleText, timelineCopy } from '../../lib/copy-timeline';
import { useLanguage } from '../context/LanguageContext';
import { runViewTransition } from '../../lib/view-transition';
import {
  applyScrollEraReading,
  beginTimelineJump,
  endTimelineJump,
  type TimelineJumpState,
} from '../../lib/timeline-jump';
import { ArtworkImage } from '../components/ui/ArtworkImage';
import { ArtworkCard } from '../components/ArtworkCard';
import { QuickViewDrawer } from '../components/QuickViewDrawer';
import { ScrollPaintedText } from '../components/motion/ScrollPaintedText';
import { FIGURINE_SOURCES, figurineSrc, figurineBox } from '../components/procession/Figurine';
import type { ArtworkObject, EraBucketId } from '../../lib/schema';
import {
  BOOM_EASE,
  BOOM_TIMING,
  BUBBLE_DRIFT_PX,
  LINE_EASE,
  PILL_EASE,
  SCRUB_SPRING,
  STROKE_EASE,
  TRIGGER_TOP_70_MARGIN,
} from '../../lib/timeline-boom';

const ERA_TONE: Record<EraBucketId, { chapterTone: string; dark?: boolean }> = {
  'formativo-temprano': { chapterTone: 'bg-[#ede5db] text-[#141413]' },
  'preclasico-tardio': { chapterTone: 'bg-[#f7f6f2] text-[#141413]' },
  'intermedio-temprano': { chapterTone: 'bg-[#ede5db] text-[#141413]' },
  clasico: { chapterTone: 'bg-[#171c24] text-[#f4f3ee]', dark: true },
  'posclasico-tardio': { chapterTone: 'bg-[#f7f6f2] text-[#141413]' },
  'fecha-desconocida': { chapterTone: 'bg-[#141413] text-[#f7f6f2]', dark: true },
};

const OSMO_EASE = [0.625, 0.05, 0, 1] as const;
const MAGIC_EASE = [0.33, 0, 0, 1] as const;

const ERA_FIGURINE = {
  'formativo-temprano': 'valdivia',
  'preclasico-tardio': 'chupicuaro',
  'intermedio-temprano': 'jalisco',
  clasico: 'rietberg-2025-531',
  'posclasico-tardio': 'chancay',
  'fecha-desconocida': 'rietberg-2025-485',
} as const satisfies Record<EraBucketId, string>;

const STATION_SOURCES = {
  'rietberg-2025-531': { culture: 'Veracruz', ratio: 335 / 898 },
  'rietberg-2025-485': { culture: 'Michoacán', ratio: 399 / 886 },
};

function EraStation({ clock, index, id, reduced }: {
  clock: MotionValue<number>; index: number; id: EraBucketId; reduced: boolean | null;
}) {
  const { lang } = useLanguage();
  const encounter = useEncounter(clock, index, ERAS.length, index === 0 ? -0.14 : 0);
  const kind = ERA_FIGURINE[id];
  const source = kind === 'rietberg-2025-531' || kind === 'rietberg-2025-485'
    ? { ...STATION_SOURCES[kind], id: kind, height: 64 }
    : { ...FIGURINE_SOURCES[kind], height: figurineBox(kind, 64).height };
  const width = Math.round(source.height * source.ratio);
  const alt = lang === 'es'
    ? `Figurilla de la cultura ${source.culture}. Museum Rietberg, CC0 1.0.`
    : `${source.culture} figurine. Museum Rietberg, CC0 1.0.`;
  return (
    <motion.span
      data-testid={`era-glyph-frame-${id}`}
      data-figurine={kind}
      data-artwork-id={source.id}
      style={reduced ? undefined : encounter}
      className="timeline-station"
    >
      <span className="pz-fig is-still" style={{ width, height: source.height }}>
        <span className="pz-shadow" />
        <span className="pz-squash">
          <img
            src={figurineSrc(kind, 160)}
            srcSet={`${figurineSrc(kind, 160)} ${Math.round(160 * source.ratio)}w, ${figurineSrc(kind, 480)} ${Math.round(480 * source.ratio)}w`}
            sizes={`${Math.ceil(width * 1.2)}px`}
            width={width}
            height={Math.round(source.height)}
            alt={alt}
            loading="lazy"
            decoding="async"
          />
        </span>
      </span>
    </motion.span>
  );
}

/** Props de entrada: una sola vez en `top 70%`; con movimiento reducido, estado final sin animar. */
function revealOnce(prefersReduced: boolean | null) {
  return prefersReduced
    ? ({ initial: false, animate: 'shown' } as const)
    : ({
        initial: 'hidden',
        whileInView: 'shown',
        viewport: { once: true, margin: TRIGGER_TOP_70_MARGIN },
      } as const);
}

const GROUP: Variants = { hidden: {}, shown: {} };

/** Etiqueta de capítulo: línea que sube dentro de su máscara (H1 de Two26). */
const LABEL_LINE: Variants = {
  hidden: { y: '115%', opacity: 0 },
  shown: {
    y: '0%',
    opacity: 1,
    transition: { duration: BOOM_TIMING.lineS, delay: BOOM_TIMING.lineStaggerS, ease: LINE_EASE },
  },
};

/** Botón de capítulo: pastilla del héroe de Two26. */
const PILL_POP: Variants = {
  hidden: { scale: 0.4, y: 20, opacity: 0 },
  shown: {
    scale: 1,
    y: 0,
    opacity: 1,
    transition: { duration: BOOM_TIMING.pillS, ease: PILL_EASE },
  },
};

/** Chispa (el dibujito del globo): aparece con el boom y sus trazos se dibujan. */
const SPARK_POP: Variants = {
  hidden: { scale: 0, opacity: 0 },
  shown: {
    scale: 1,
    opacity: 1,
    transition: { duration: BOOM_TIMING.boomS, ease: BOOM_EASE },
  },
};
const SPARK_RAY: Variants = {
  hidden: { pathLength: 0, opacity: 0 },
  shown: (i: number) => ({
    pathLength: 1,
    opacity: 1,
    transition: {
      pathLength: { duration: BOOM_TIMING.strokeS, delay: i * 0.04, ease: STROKE_EASE },
      opacity: { duration: 0.12, delay: i * 0.04, ease: STROKE_EASE },
    },
  }),
};

// 8 trazos a mano alrededor de (22, 22): largos en los ejes, cortos en diagonal.
const SPARK_RAYS = [0, 45, 90, 135, 180, 225, 270, 315].map((deg, i) => {
  const rad = (deg * Math.PI) / 180;
  const r0 = i % 2 === 0 ? 8 : 10;
  const r1 = i % 2 === 0 ? 19 : 15.5;
  const p = (r: number) =>
    `${(22 + Math.cos(rad) * r).toFixed(1)} ${(22 + Math.sin(rad) * r).toFixed(1)}`;
  return `M ${p(r0)} L ${p(r1)}`;
});

function WhyItMattersBubble({
  clock, index, eraId,
  text,
  dark,
  prefersReduced,
}: {
  clock: MotionValue<number>; index: number; eraId: string;
  text: string;
  dark?: boolean;
  prefersReduced: boolean | null;
}) {
  const encounter = useEncounter(clock, index, ERAS.length, index === 0 ? -0.12 : 0.02);
  const rotate = useTransform(encounter.scale, k => -5 * k);
  const { lang } = useLanguage();
  const copy = timelineCopy(lang);
  const driftRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: driftRef,
    offset: ['start end', 'end start'],
  });
  // Más movimiento al bajar: deriva ±20 px a lo largo del paso por la ventana, con el muelle ≈ scrub 1.2.
  const driftRaw = useTransform(scrollYProgress, [0, 1], [BUBBLE_DRIFT_PX, -BUBBLE_DRIFT_PX]);
  const drift = useSpring(driftRaw, SCRUB_SPRING);

  return (
    <div ref={driftRef} className="timeline-bubble relative max-w-[28rem]">
      <motion.div
        data-testid={`era-speech-bubble-wrap-${eraId}`}
        style={{ y: prefersReduced ? 0 : drift }}
        variants={GROUP}
        {...revealOnce(prefersReduced)}
        className="relative"
      >
        <motion.aside
          data-testid={`era-speech-bubble-${eraId}`}
          data-dark={dark ? 'true' : undefined}
          aria-label={copy.bubbleAria}
          style={prefersReduced ? { rotate: -5 } : { ...encounter, rotate }}
          className="timeline-globe"
        >
          <p className="timeline-globe__label font-mono-label font-semibold">{copy.bubbleLabel}</p>
          <p>
            {text}
          </p>
        </motion.aside>
        <motion.span
          aria-hidden="true"
          variants={SPARK_POP}
          className="timeline-spark pointer-events-none absolute -right-6 -top-7 h-11 w-11 lg:-right-8"
        >
          <svg viewBox="0 0 44 44" width="44" height="44" fill="none" className="block overflow-visible">
            {SPARK_RAYS.map((d, i) => (
              <motion.path
                key={d}
                d={d}
                custom={i}
                variants={SPARK_RAY}
                // Bermellón claro/oscuro de la Dirección A (#B52F21 / #F07465), como la etiqueta del capítulo
                stroke={dark ? '#F07465' : '#B52F21'}
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            ))}
          </svg>
        </motion.span>
      </motion.div>
    </div>
  );
}

export function TimelinePage() {
  const navigate = useNavigate();
  const { lang } = useLanguage();
  const copy = timelineCopy(lang);
  const editorialCopy = ERA_EDITORIAL_COPY[lang];
  const prefersReduced = useReducedMotion();
  const { objects, loading } = useCollection();
  const [quickViewItem, setQuickViewItem] = useState<ArtworkObject | null>(null);
  const [activeEraIdx, setActiveEraIdx] = useState(0);

  const chaptersRef = useRef<HTMLDivElement | null>(null);
  const { visual, furthest } = useRouteClock(chaptersRef, prefersReduced);
  const jumpStateRef = useRef<TimelineJumpState>({
    activeIdx: 0,
    jumping: false,
    targetIdx: null,
  });
  const jumpTimerRef = useRef<number | null>(null);

  const grouped = useMemo(() => {
    const map = new Map<EraBucketId, ArtworkObject[]>();
    for (const b of ERAS) map.set(b.id, []);
    for (const obj of objects) {
      const bucket = classifyEra(obj);
      map.get(bucket)?.push(obj);
    }
    for (const list of map.values()) {
      list.sort((a, b) => (a.date_start ?? 9999) - (b.date_start ?? 9999));
    }
    return map;
  }, [objects]);

  const releaseJumpLock = useCallback(() => {
    if (jumpTimerRef.current !== null) {
      window.clearTimeout(jumpTimerRef.current);
      jumpTimerRef.current = null;
    }
    if (jumpStateRef.current.jumping) {
      jumpStateRef.current = endTimelineJump(jumpStateRef.current);
      setActiveEraIdx(jumpStateRef.current.activeIdx);
    }
  }, []);

  useEffect(() => {
    const onScroll = () => {
      if (jumpStateRef.current.jumping) return;

      const sections = ERAS.map((b) => document.getElementById(`era-${b.id}`));
      const vh = window.innerHeight * 0.4;
      let current = 0;
      sections.forEach((el, idx) => {
        if (el && el.getBoundingClientRect().top <= vh) {
          current = idx;
        }
      });

      const nextState = applyScrollEraReading(jumpStateRef.current, current);
      if (nextState.activeIdx !== jumpStateRef.current.activeIdx) {
        jumpStateRef.current = nextState;
        setActiveEraIdx(nextState.activeIdx);
      }
    };

    const onScrollEnd = () => {
      releaseJumpLock();
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('scrollend', onScrollEnd, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('scrollend', onScrollEnd);
      if (jumpTimerRef.current !== null) {
        window.clearTimeout(jumpTimerRef.current);
      }
    };
  }, [releaseJumpLock]);

  const jumpToEra = useCallback(
    (nextIdx: number) => {
      const clamped = Math.max(0, Math.min(ERAS.length - 1, nextIdx));
      jumpStateRef.current = beginTimelineJump(ERAS.length, clamped);
      setActiveEraIdx(clamped);

      if (jumpTimerRef.current !== null) {
        window.clearTimeout(jumpTimerRef.current);
      }
      jumpTimerRef.current = window.setTimeout(() => {
        releaseJumpLock();
      }, 900);

      const target = document.getElementById(`era-${ERAS[clamped].id}`);
      if (target) {
        target.scrollIntoView({
          behavior: prefersReduced ? 'auto' : 'smooth',
          block: 'start',
        });
      }
    },
    [prefersReduced, releaseJumpLock]
  );

  return (
    <div className="relative bg-[var(--color-canvas)] text-[var(--color-ink)]">
      {/* Intro header */}
      <header className="timeline-head mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl space-y-3">
          <p className="font-mono-label text-[var(--color-muted)]">
            {copy.eyebrow}
          </p>
          <h1 className="type-display text-[var(--color-ink)]">
            {copy.title}
          </h1>
          <p className="text-base text-[var(--color-muted)]">
            {copy.intro}
          </p>
          <p
            data-testid="timeline-methodology-note"
            className="border-l-2 border-[var(--color-border-strong)] pl-3 text-sm leading-relaxed text-[var(--color-ink-secondary)] text-pretty"
          >
            {copy.methodologyNote}
          </p>
        </div>
      </header>

      <nav aria-label={copy.navAria} className="sticky top-16 z-30 bg-[var(--color-canvas-elevated)] shadow-xs">
        <div className="mx-auto grid max-w-7xl grid-cols-3 px-4 py-1 sm:grid-cols-6 sm:px-6 lg:px-8">
          {ERAS.map((era, idx) => (
            <button
              key={era.id}
              type="button"
              data-testid={`timeline-era-btn-${idx}`}
              aria-label={era.id === 'fecha-desconocida' ? copy.undatedNavAria : localizedEra(era, lang).label}
              aria-controls={`era-${era.id}`}
              aria-current={idx === activeEraIdx ? 'location' : undefined}
              onClick={() => jumpToEra(idx)}
              className="min-h-11 cursor-pointer rounded px-1 text-sm text-[var(--color-ink)] hover:bg-[var(--color-canvas)] focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] aria-[current=location]:font-bold aria-[current=location]:text-[var(--color-accent)]"
            >
              {editorialCopy[era.id].navLabel}
            </button>
          ))}
        </div>
      </nav>

      {/* El recorrido ilustrado comparte las anclas de los capítulos. */}
      <div ref={chaptersRef} className="relative">
        <TimelineRouteInk clock={visual} reduced={prefersReduced} />
        {ERAS.map((bucket, idx) => {
          const eraItems = grouped.get(bucket.id) ?? [];
          const editorial = { ...ERA_TONE[bucket.id], ...editorialCopy[bucket.id] };
          const eraText = localizedEra(bucket, lang);
          // V8-S2: Prefer featured canonical work as era hero (e.g. Maya limestone relief in Clásico)
          const heroPiece = eraItems.find((item) => item.featured) ?? eraItems[0];
          const supportingItems = heroPiece
            ? eraItems.filter((item) => item.id !== heroPiece.id)
            : [];
          const heroTitle = heroPiece ? localizedTitle(heroPiece, lang) : null;

          return (
            <section
              key={bucket.id}
              id={`era-${bucket.id}`}
              data-testid={`era-chapter-${bucket.id}`}
              aria-labelledby={`era-title-${bucket.id}`}
              data-ink={editorial.dark ? '#F07465' : '#B52F21'}
              className={`timeline-chapter ${idx % 2 ? 'timeline-reverse' : ''} relative overflow-x-clip scroll-mt-40 sm:scroll-mt-32 border-b border-black/10 ${editorial.chapterTone}`}
            >
              <EraStation clock={furthest} index={idx} id={bucket.id} reduced={prefersReduced} />
              <div className="timeline-spread space-y-10">
                <div className="timeline-lead grid gap-y-8">
                  {/* Entrada del capítulo (una vez, en top 70 %): dibujito boom → etiqueta que sube; h2 sin animar */}
                  <motion.div
                    data-testid={`era-boom-title-${bucket.id}`}
                    variants={GROUP}
                    {...revealOnce(prefersReduced)}
                    className="timeline-title min-w-0 space-y-3"
                  >
                    <span className="block overflow-hidden pb-0.5">
                      <motion.span
                        variants={LABEL_LINE}
                        className={`block font-mono-label ${
                          editorial.dark ? 'text-[#f07465]' : 'text-[var(--color-accent)]'
                        }`}
                      >
                        {copy.chapterTag(idx + 1, eraText.rangeLabel, eraItems.length)}
                      </motion.span>
                    </span>
                    <div>
                      <h2
                        id={`era-title-${bucket.id}`}
                        className="type-section"
                      >
                        {eraText.label}
                      </h2>
                    </div>
                  </motion.div>

                  {/* Pieza clave: pop de 300 ms --ease-osmo (sin cambios en T-017) */}
                  {heroPiece && (
                    <motion.div
                      data-testid={`era-boom-hero-${bucket.id}`}
                      initial={prefersReduced ? false : { opacity: 0, scale: 0.86, rotate: -2 }}
                      animate={prefersReduced ? { opacity: 1, scale: 1, rotate: 0 } : undefined}
                      whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
                      viewport={{ once: true, amount: 0.18 }}
                      transition={{
                        duration: prefersReduced ? 0.15 : 0.3,
                        delay: prefersReduced ? 0 : 0.06,
                        ease: OSMO_EASE,
                      }}
                      className="timeline-piece min-w-0"
                    >
                      <Link
                        to={`/object/${encodeURIComponent(heroPiece.id)}`}
                        onClick={(e) => {
                          e.preventDefault();
                          runViewTransition(
                            () => navigate(`/object/${encodeURIComponent(heroPiece.id)}`),
                            'forward'
                          );
                        }}
                        className="group block overflow-hidden rounded-[12px] border border-current/15 shadow-[var(--shadow-card)]"
                      >
                        <ArtworkImage
                          src={heroPiece.image_thumb_400}
                          fullSrc={heroPiece.image_full}
                          fallbackSrc={heroPiece.image_fallback}
                          alt={heroTitle?.text ?? heroPiece.title_es}
                          dominantTone={heroPiece.dominant_tone}
                          variant="cover"
                          aspectClassName="aspect-[16/11]"
                          imgClassName="transition-transform duration-700 group-hover:scale-[1.03]"
                        />
                        <div className="flex items-start justify-between gap-2 px-4 py-3 font-mono text-[11px] bg-black/10">
                          <span className="line-clamp-2" lang={heroTitle?.spanishFallback ? 'es' : undefined}>{heroTitle?.text ?? heroPiece.title_es}</span>
                          <span className="shrink-0 opacity-80">{translateEraSuffix(heroPiece.date_label, lang)}</span>
                        </div>
                      </Link>
                    </motion.div>
                  )}

                  <div className="timeline-copy min-w-0 space-y-5">
                    {/* ScrollPaintedText editorial highlight */}
                    <div className="max-w-2xl">
                      <ScrollPaintedText
                        className="text-base font-medium leading-relaxed sm:text-lg"
                        once
                      >
                        {editorial.highlight}
                      </ScrollPaintedText>
                    </div>

                    {/* Globo «Por qué importa»: dibujito → globo inclinado (boom Two26) + deriva con el scroll */}
                    <WhyItMattersBubble
                      clock={furthest} index={idx} eraId={bucket.id}
                      dark={editorial.dark}
                      text={bubbleText(editorial.significance)}
                      prefersReduced={prefersReduced}
                    />

                    {eraItems.length > 0 && (
                      <motion.div
                        variants={PILL_POP}
                        {...revealOnce(prefersReduced)}
                        style={{ transformOrigin: '0% 50%' }}
                        className="w-fit pt-1"
                      >
                        <Link
                          to={`/collection?era=${encodeURIComponent(bucket.id)}`}
                          onClick={(e) => {
                            e.preventDefault();
                            runViewTransition(
                              () => navigate(`/collection?era=${encodeURIComponent(bucket.id)}`),
                              'forward'
                            );
                          }}
                          className={`pressable inline-flex h-11 items-center gap-2 rounded-[8px] px-5 text-sm font-medium ${
                            editorial.dark
                              ? 'bg-[#f7f6f2] text-[#141413] hover:bg-[#e3dfd4]'
                              : 'bg-[#141413] text-[#f7f6f2] hover:bg-[#2d2c28]'
                          }`}
                        >
                          <span>{copy.filterCollection(eraItems.length)}</span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      </motion.div>
                    )}
                  </div>
                </div>

                {/* Supporting works */}
                {!loading && supportingItems.length > 0 ? (
                  <details className="timeline-works rounded-xl border border-current/20 p-4">
                    <summary className="cursor-pointer font-medium">{copy.moreWorks(supportingItems.length)}</summary>
                    <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                      {supportingItems.slice(0, 6).map((item, cardIdx) => (
                        <motion.div
                          key={item.id}
                          initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ once: true, amount: 0.15 }}
                          transition={{
                            duration: 0.4,
                            delay: prefersReduced ? 0 : cardIdx * 0.06,
                            ease: MAGIC_EASE,
                          }}
                        >
                          <ArtworkCard
                            artwork={item}
                            onQuickView={(art) => setQuickViewItem(art)}
                          />
                        </motion.div>
                      ))}
                    </div>
                    {supportingItems.length > 6 ? (
                      <Link to={`/collection?era=${encodeURIComponent(bucket.id)}`} className="mt-4 inline-block font-mono text-xs underline underline-offset-4">
                        {copy.seeAllInCollection(eraItems.length)}
                      </Link>
                    ) : null}
                  </details>
                ) : !loading && eraItems.length === 1 ? (
                  <p
                    className={`timeline-note font-mono text-xs ${
                      editorial.dark ? 'text-[#b8b5ad]' : 'text-[#524b42]'
                    }`}
                  >
                    {copy.singleNote}
                  </p>
                ) : (
                  <div className="timeline-note rounded-[10px] border border-dashed border-white/25 p-6 text-sm text-[#b8b5ad]">
                    {copy.emptyNote}
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>

      <QuickViewDrawer artwork={quickViewItem} onClose={() => setQuickViewItem(null)} />
    </div>
  );
}
