import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useCollection } from '../context/CollectionContext';
import { ERAS, classifyEra } from '../../lib/dates';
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
import { MUSEUM_META, type ArtworkObject, type EraBucketId, type MuseumId } from '../../lib/schema';

// 4 AA-verified chapter tones + editorial highlight + significance
const ERA_EDITORIAL: Record<
  EraBucketId,
  { highlight: string; significance: string; chapterTone: string; dark?: boolean; yearLabel: string }
> = {
  'formativo-temprano': {
    highlight:
      'Las figurillas Valdivia (c. 2300–2000 a. C.) inauguran la tradición escultórica cerámica de la costa ecuatoriana.',
    significance:
      'Por qué importa: corregir la fecha errónea de Wikidata en Valdivia devuelve más de 4 000 años de contexto al inicio del archivo.',
    chapterTone: 'bg-[#ede5db] text-[#141413]',
    yearLabel: '2300 a. C.',
  },
  'preclasico-tardio': {
    highlight:
      'Vasijas polícromas Chupícuaro y estatuillas líticas Mezcala consolidan lenguajes regionales en el occidente mesoamericano.',
    significance:
      'Por qué importa: muestra la diversidad estilística anterior al esplendor clásico en formatos portátiles hoy dispersos en museos.',
    chapterTone: 'bg-[#f7f6f2] text-[#141413]',
    yearLabel: '700 a. C.',
  },
  'intermedio-temprano': {
    highlight:
      'La orfebrería Nasca en oro martillado evidencia un dominio temprano del metal en la costa sur andina.',
    significance:
      'Por qué importa: documenta tecnologías metalúrgicas prehispánicas con trazabilidad institucional y licencia abierta.',
    chapterTone: 'bg-[#ede5db] text-[#141413]',
    yearLabel: '200 a. C.',
  },
  clasico: {
    highlight:
      'Relieves mayas en piedra caliza, vasos Chocholá y orfebrería Sinú muestran cortes dinásticas y dominio técnico.',
    significance:
      'Por qué importa: aquí se concentra la mayor densidad epigráfica e iconográfica repartida hoy entre Cleveland y Zúrich.',
    chapterTone: 'bg-[#171c24] text-[#f4f3ee]',
    dark: true,
    yearLabel: '795 d. C.',
  },
  'posclasico-tardio': {
    highlight:
      'Tejidos Chancay, vasos chimúes, arte ritual taíno y fajas incas conectan costas, sierras y Antillas hasta 1533.',
    significance:
      'Por qué importa: los textiles conservados en clima árido andino documentan técnicas y simbolismos casi ausentes en piedra.',
    chapterTone: 'bg-[#f7f6f2] text-[#141413]',
    yearLabel: '1533 d. C.',
  },
  'fecha-desconocida': {
    highlight:
      'Espacio honesto reservado para obras del catálogo ampliado que no cuentan con rango cronológico verificado.',
    significance:
      'Por qué importa: ninguna pieza sin fecha se fuerza dentro de un siglo inventado ni desaparece del índice.',
    chapterTone: 'bg-[#141413] text-[#f7f6f2]',
    dark: true,
    yearLabel: 'Sin fecha',
  },
};

const MAGIC_EASE = [0.33, 0, 0, 1] as const;

/**
 * FIX 3 (v6): Timeline — Eliminate Jump-Back + Elevate Into the Showpiece
 *  1. Pure linear vertical scroll rail (`useTransform(scrollYProgress, [0, 1], [0.08, 1])` — zero spring overshoot).
 *  2. Programmatic jump lock (`jumpStateRef` + `scrollend` + 900ms fallback) so intermediate scroll
 *     frames NEVER pull the range thumb or active era backwards.
 *  3. Range scrubber shows live drag preview while sliding and commits `jumpToEra` on release
 *     (and directly on keyboard/programmatic change).
 *  4. Showpiece chapter choreography: title scale 0.96->1 + fade, hero artwork crossfade,
 *     60ms card stagger, 4 AA chapter tones, one ScrollPaintedText (--paint) paragraph per era,
 *     sticky left era badge, and subtle archival fragment accent.
 */
export function TimelinePage() {
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();
  const { objects, loading } = useCollection();
  const [quickViewItem, setQuickViewItem] = useState<ArtworkObject | null>(null);
  const [activeEraIdx, setActiveEraIdx] = useState(0);
  const [dragPreviewIdx, setDragPreviewIdx] = useState<number | null>(null);
  const [eraDirection, setEraDirection] = useState<'forward' | 'back'>('forward');
  const [museumFilter, setMuseumFilter] = useState<MuseumId | 'all'>('all');
  const [cultureFilter, setCultureFilter] = useState<string>('all');
  const [comparativeMode, setComparativeMode] = useState(true);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const pointerDraggingRangeRef = useRef(false);
  const jumpStateRef = useRef<TimelineJumpState>({
    activeIdx: 0,
    jumping: false,
    targetIdx: null,
  });
  const jumpTimerRef = useRef<number | null>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  // Fix 3 (Decision Log #2): Strictly monotonic linear rail, zero useSpring overshoot
  const lineScaleY = useTransform(scrollYProgress, [0, 1], [0.08, 1]);

  const availableMuseums = useMemo(() => {
    const counts = new Map<MuseumId, number>();
    for (const o of objects) {
      counts.set(o.museum.id, (counts.get(o.museum.id) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([id, count]) => ({
      id,
      label: MUSEUM_META[id]?.shortName ?? id,
      count,
    }));
  }, [objects]);

  const availableCultures = useMemo(() => {
    const counts = new Map<string, number>();
    for (const o of objects) {
      if (museumFilter !== 'all' && o.museum.id !== museumFilter) continue;
      counts.set(o.culture, (counts.get(o.culture) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .toSorted((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es'))
      .slice(0, 10)
      .map(([culture, count]) => ({ culture, count }));
  }, [objects, museumFilter]);

  const filteredObjects = useMemo(
    () =>
      objects.filter((o) => {
        if (museumFilter !== 'all' && o.museum.id !== museumFilter) return false;
        if (cultureFilter !== 'all' && o.culture !== cultureFilter) return false;
        return true;
      }),
    [objects, museumFilter, cultureFilter]
  );

  const grouped = useMemo(() => {
    const map = new Map<EraBucketId, ArtworkObject[]>();
    for (const b of ERAS) map.set(b.id, []);
    for (const obj of filteredObjects) {
      const bucket = classifyEra(obj);
      map.get(bucket)?.push(obj);
    }
    for (const [eraId, list] of map.entries()) {
      map.set(
        eraId,
        list.toSorted((a, b) => (a.date_start ?? 9999) - (b.date_start ?? 9999))
      );
    }
    return map;
  }, [filteredObjects]);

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
        setEraDirection(
          nextState.activeIdx > jumpStateRef.current.activeIdx ? 'forward' : 'back'
        );
        jumpStateRef.current = nextState;
        setActiveEraIdx(nextState.activeIdx);
      }
    };

    const onScrollEnd = () => {
      releaseJumpLock();
    };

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
      setEraDirection(clamped >= jumpStateRef.current.activeIdx ? 'forward' : 'back');
      jumpStateRef.current = beginTimelineJump(ERAS.length, clamped);
      setActiveEraIdx(clamped);
      setDragPreviewIdx(null);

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

  const displayEraIdx = dragPreviewIdx ?? activeEraIdx;

  return (
    <div ref={containerRef} className="relative bg-[var(--color-canvas)] text-[var(--color-ink)]">
      {/* Intro header + "Línea de tiempo viva" monotonic scrubber */}
      <header className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 border-b border-[var(--color-border)] space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl space-y-2">
            <p className="font-mono-label text-[var(--color-muted)]">
              [ LÍNEA DE TIEMPO VIVA EN CAPÍTULOS · c. 2300 A. C. → 1533 D. C. ]
            </p>
            <h1 className="font-display heading-hero font-medium leading-[0.96] tracking-[-0.04em] text-[var(--color-ink)]">
              Cuatro mil años en capítulos
            </h1>
            <p className="text-sm text-[var(--color-muted)] sm:text-base">
              Arrastra el selector cronológico o desplázate para recorrer cada época verificada, con su hallazgo central y por qué importa hoy.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => jumpToEra(activeEraIdx - 1)}
              disabled={activeEraIdx <= 0}
              aria-label="Época anterior"
              className="pressable inline-flex h-10 w-10 items-center justify-center rounded-[8px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] text-[var(--color-ink)] disabled:opacity-35 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2.5 rounded-[8px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] px-3.5 py-2 font-mono text-xs">
              <span className="text-[var(--color-accent)] font-semibold tabular-nums">
                0{displayEraIdx + 1} / 0{ERAS.length}
              </span>
              <span className="text-[var(--color-ink)]">{ERAS[displayEraIdx]?.label}</span>
            </div>
            <button
              type="button"
              onClick={() => jumpToEra(activeEraIdx + 1)}
              disabled={activeEraIdx >= ERAS.length - 1}
              aria-label="Época siguiente"
              className="pressable inline-flex h-10 w-10 items-center justify-center rounded-[8px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] text-[var(--color-ink)] disabled:opacity-35 cursor-pointer"
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Interactive Scrubber with drag-preview + monotonic jump lock */}
        <div
          data-testid="timeline-scrubber"
          className="card-surface p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
            <span className="text-[var(--color-muted)]">
              [ SELECTOR CRONOLÓGICO · AVANCE LINEAL ]
            </span>
            <span className="text-[var(--color-accent)] font-medium">
              {ERAS[displayEraIdx]?.rangeLabel} · {(grouped.get(ERAS[displayEraIdx].id) ?? []).length} obras
            </span>
          </div>
          <input
            type="range"
            data-testid="timeline-range"
            min={0}
            max={ERAS.length - 1}
            step={1}
            value={displayEraIdx}
            aria-label="Deslizar entre épocas de la línea de tiempo (2300 a. C. a 1533 d. C.)"
            onPointerDown={() => {
              pointerDraggingRangeRef.current = true;
            }}
            onChange={(e) => {
              const idx = Number(e.target.value);
              if (pointerDraggingRangeRef.current) {
                setDragPreviewIdx(idx);
              } else {
                jumpToEra(idx);
              }
            }}
            onPointerUp={(e) => {
              pointerDraggingRangeRef.current = false;
              const idx = Number((e.currentTarget as HTMLInputElement).value);
              jumpToEra(idx);
            }}
            onPointerCancel={() => {
              pointerDraggingRangeRef.current = false;
              setDragPreviewIdx(null);
            }}
            className="h-2 w-full cursor-pointer accent-[#b52f21]"
          />
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
            {ERAS.map((bucket, idx) => {
              const active = idx === displayEraIdx;
              return (
                <button
                  key={bucket.id}
                  type="button"
                  data-testid={`timeline-era-btn-${idx}`}
                  onClick={() => jumpToEra(idx)}
                  aria-current={active ? 'step' : undefined}
                  className={`rounded-[6px] border px-2 py-1.5 text-left font-mono text-[10px] transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--color-accent)] bg-[var(--color-ink)] text-[var(--color-canvas)]'
                      : 'border-[var(--color-border)] bg-[var(--color-canvas)] text-[var(--color-muted)] hover:border-[var(--color-ink)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  <span className="block font-semibold">{ERA_EDITORIAL[bucket.id].yearLabel}</span>
                  <span className="block truncate opacity-80">{bucket.label}</span>
                </button>
              );
            })}
          </div>

          {/* Museum, Culture & Mesoamerica-vs-Andes comparative controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border)] pt-3">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrar línea de tiempo por museo">
              <button
                type="button"
                onClick={() => {
                  setMuseumFilter('all');
                  setCultureFilter('all');
                }}
                aria-pressed={museumFilter === 'all'}
                className={`rounded-[5px] border px-2.5 py-1 font-mono text-[10px] cursor-pointer ${
                  museumFilter === 'all'
                    ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-canvas)]'
                    : 'border-[var(--color-border)] bg-[var(--color-canvas)] text-[var(--color-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                Todos ({objects.length})
              </button>
              {availableMuseums.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setMuseumFilter((cur) => (cur === m.id ? 'all' : m.id));
                    setCultureFilter('all');
                  }}
                  aria-pressed={museumFilter === m.id}
                  className={`rounded-[5px] border px-2.5 py-1 font-mono text-[10px] cursor-pointer ${
                    museumFilter === m.id
                      ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-canvas)]'
                      : 'border-[var(--color-border)] bg-[var(--color-canvas)] text-[var(--color-muted)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  {m.label} ({m.count})
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setComparativeMode((v) => !v)}
              aria-pressed={comparativeMode}
              data-testid="timeline-comparative-toggle"
              className={`rounded-[5px] border px-2.5 py-1 font-mono text-[10px] cursor-pointer ${
                comparativeMode
                  ? 'border-[var(--color-accent)] bg-[var(--color-accent)]/12 text-[var(--color-accent)] font-semibold'
                  : 'border-[var(--color-border)] bg-[var(--color-canvas)] text-[var(--color-muted)]'
              }`}
            >
              {comparativeMode ? '✓ Paralelo Mesoamérica · Andes activo' : 'Ver paralelo Mesoamérica · Andes'}
            </button>
          </div>

          {availableCultures.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5" role="group" aria-label="Filtrar por cultura">
              <button
                type="button"
                onClick={() => setCultureFilter('all')}
                aria-pressed={cultureFilter === 'all'}
                className={`shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-[10px] cursor-pointer ${
                  cultureFilter === 'all'
                    ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-canvas)]'
                    : 'border-[var(--color-border)] text-[var(--color-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                Todas las culturas
              </button>
              {availableCultures.map((c) => (
                <button
                  key={c.culture}
                  type="button"
                  onClick={() => setCultureFilter((cur) => (cur === c.culture ? 'all' : c.culture))}
                  aria-pressed={cultureFilter === c.culture}
                  className={`shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-[10px] cursor-pointer ${
                    cultureFilter === c.culture
                      ? 'border-[var(--color-accent)] bg-[var(--color-accent)] text-white'
                      : 'border-[var(--color-border)] text-[var(--color-muted)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  {c.culture} ({c.count})
                </button>
              ))}
            </div>
          )}
        </div>
      </header>

      {/* Pure Linear Vertical Scroll Rail (zero spring overshoot) */}
      <aside
        aria-label="Progreso cronológico interactivo"
        data-testid="timeline-vertical-rail"
        data-rail-mode="linear"
        className="fixed right-4 top-1/2 z-30 hidden -translate-y-1/2 xl:flex flex-col items-center gap-3 rounded-full border border-[var(--color-border)] bg-[var(--color-canvas-elevated)]/90 px-2 py-3 backdrop-blur-sm shadow-xs"
      >
        <div className="relative h-36 w-[3px] overflow-hidden rounded-full bg-[var(--color-border-strong)]">
          <motion.div
            data-testid="timeline-rail-bar"
            style={{
              scaleY: prefersReduced ? 1 : lineScaleY,
              transformOrigin: 'top center',
            }}
            className="h-full w-full bg-[var(--color-accent)]"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          {ERAS.map((b, i) => (
            <button
              key={b.id}
              type="button"
              onClick={() => jumpToEra(i)}
              aria-label={`Ir a ${b.label}`}
              title={`${b.label} (${b.rangeLabel})`}
              className={`h-2.5 w-2.5 rounded-full transition-transform cursor-pointer ${
                i === activeEraIdx
                  ? 'scale-125 bg-[var(--color-accent)]'
                  : 'bg-[var(--color-border-strong)] hover:bg-[var(--color-ink)]'
              }`}
            />
          ))}
        </div>
        <span className="font-mono text-[10px] tabular-nums text-[var(--color-muted)]">
          0{activeEraIdx + 1}/0{ERAS.length}
        </span>
      </aside>

      {/* Showpiece Era Chapters */}
      <div>
        {ERAS.map((bucket, idx) => {
          const eraItems = grouped.get(bucket.id) ?? [];
          const editorial = ERA_EDITORIAL[bucket.id];
          const heroPiece = eraItems[0];
          const supportingItems = eraItems.length > 1 ? eraItems.slice(1, 4) : [];
          const enterX = eraDirection === 'forward' ? 24 : -24;

          return (
            <section
              key={bucket.id}
              id={`era-${bucket.id}`}
              aria-labelledby={`era-title-${bucket.id}`}
              className={`relative overflow-x-clip scroll-mt-16 border-b border-black/10 py-16 sm:py-20 ${editorial.chapterTone}`}
            >
              {/* Subtle drifting archival fragment accent */}
              {!prefersReduced && (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 120 120"
                  className="pointer-events-none absolute top-8 right-10 hidden h-20 w-20 opacity-15 lg:block"
                >
                  <polygon
                    points="60,10 105,58 60,106 15,58"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    className="map-fragment-drift"
                  />
                </svg>
              )}

              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
                <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
                  {/* Sticky left era header + title scale 0.96 -> 1 + ScrollPaintedText */}
                  <motion.div
                    initial={prefersReduced ? false : { opacity: 0, scale: 0.96, x: enterX }}
                    whileInView={{ opacity: 1, scale: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: prefersReduced ? 0.15 : 0.5, ease: MAGIC_EASE }}
                    className="lg:col-span-7 lg:sticky lg:top-24 space-y-4"
                  >
                    <p
                      className={`font-mono-label ${
                        editorial.dark ? 'text-[#f07465]' : 'text-[var(--color-accent)]'
                      }`}
                    >
                      [ CAPÍTULO 0{idx + 1} · {bucket.rangeLabel} · {eraItems.length}{' '}
                      {eraItems.length === 1 ? 'OBRA' : 'OBRAS'} ]
                    </p>
                    <h2
                      id={`era-title-${bucket.id}`}
                      className="font-display text-[clamp(2.4rem,5.5vw,4.6rem)] font-medium leading-[0.98] tracking-[-0.035em]"
                    >
                      {bucket.label}
                    </h2>

                    {/* One ScrollPaintedText (--paint) paragraph per era + Significance */}
                    <div className="space-y-3 max-w-2xl pt-1">
                      <ScrollPaintedText
                        className="text-base font-medium leading-relaxed sm:text-lg"
                        dark={editorial.dark}
                      >
                        {editorial.highlight}
                      </ScrollPaintedText>
                      <p
                        className={`text-sm leading-relaxed ${
                          editorial.dark ? 'text-[#b8b5ad]' : 'text-[#524b42]'
                        }`}
                      >
                        {editorial.significance}
                      </p>
                    </div>

                    {eraItems.length > 0 && (
                      <div className="pt-2">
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
                          <span>Filtrar en colección ({eraItems.length})</span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      </div>
                    )}
                  </motion.div>

                  {/* Hero artwork crossfade */}
                  {heroPiece && (
                    <motion.div
                      initial={prefersReduced ? false : { opacity: 0, y: 18 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.55, delay: 0.08, ease: MAGIC_EASE }}
                      className="lg:col-span-5"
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
                          alt={heroPiece.title_es}
                          dominantTone={heroPiece.dominant_tone}
                          variant="cover"
                          aspectClassName="aspect-[16/11]"
                          imgClassName="transition-transform duration-700 group-hover:scale-[1.03]"
                        />
                        <div className="flex items-center justify-between gap-2 px-4 py-3 font-mono text-[11px] bg-black/10">
                          <span className="truncate">{heroPiece.title_es}</span>
                          <span className="shrink-0 opacity-80">{heroPiece.date_label}</span>
                        </div>
                      </Link>
                    </motion.div>
                  )}
                </div>

                {/* Horizontal Comparative Horizon: Mesoamérica vs. Andes */}
                {comparativeMode &&
                  bucket.id !== 'fecha-desconocida' &&
                  eraItems.length > 0 &&
                  (() => {
                    const meso = eraItems.filter((o) => o.region === 'Mesoamérica');
                    const andes = eraItems.filter((o) => o.region === 'Andes');
                    const caribe = eraItems.filter((o) => o.region === 'Caribe');
                    if (meso.length === 0 && andes.length === 0) return null;
                    return (
                      <div
                        data-testid={`timeline-comparative-${bucket.id}`}
                        className="grid gap-3 rounded-[10px] border border-current/15 bg-black/[0.04] p-4 sm:grid-cols-2"
                      >
                        <div className="space-y-1.5">
                          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] opacity-75">
                            Mesoamérica en esta época ({meso.length})
                          </p>
                          {meso.length > 0 ? (
                            <ul className="space-y-1 text-xs">
                              {meso.slice(0, 3).map((item) => (
                                <li key={item.id} className="truncate">
                                  <Link
                                    to={`/object/${encodeURIComponent(item.id)}`}
                                    className="underline decoration-current/35 underline-offset-2 hover:decoration-current"
                                  >
                                    {item.culture} — {item.title_es}
                                  </Link>{' '}
                                  <span className="font-mono text-[10px] opacity-75">({item.date_label})</span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-xs opacity-65">Sin obras mesoamericanas en este corte.</p>
                          )}
                        </div>
                        <div className="space-y-1.5">
                          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] opacity-75">
                            Andes {caribe.length > 0 ? '& Caribe ' : ''}en paralelo ({andes.length + caribe.length})
                          </p>
                          {andes.length + caribe.length > 0 ? (
                            <ul className="space-y-1 text-xs">
                              {[...andes, ...caribe].slice(0, 3).map((item) => (
                                <li key={item.id} className="truncate">
                                  <Link
                                    to={`/object/${encodeURIComponent(item.id)}`}
                                    className="underline decoration-current/35 underline-offset-2 hover:decoration-current"
                                  >
                                    {item.culture} — {item.title_es}
                                  </Link>{' '}
                                  <span className="font-mono text-[10px] opacity-75">({item.date_label})</span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-xs opacity-65">Sin obras andinas/caribeñas en este corte.</p>
                          )}
                        </div>
                      </div>
                    );
                  })()}

                {/* Supporting works with 60ms stagger (without duplicating heroPiece) */}
                {loading && objects.length === 0 ? (
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 pt-2">
                    {Array.from({ length: 3 }).map((_, skIdx) => (
                      <div
                        key={skIdx}
                        className="h-[260px] rounded-[10px] border border-current/15 bg-current/5 animate-pulse"
                      />
                    ))}
                  </div>
                ) : supportingItems.length > 0 ? (
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 pt-2">
                    {supportingItems.map((item, cardIdx) => (
                      <motion.div
                        key={item.id}
                        initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.15 }}
                        transition={{
                          duration: 0.42,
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
                ) : eraItems.length === 1 ? (
                  <p
                    className={`font-mono text-xs ${
                      editorial.dark ? 'text-[#b8b5ad]' : 'text-[#524b42]'
                    }`}
                  >
                    Pieza representativa única de este horizonte ({objects.length} obras en el catálogo cargado)
                  </p>
                ) : (
                  <div
                    className={`rounded-[10px] border border-dashed p-6 text-sm ${
                      editorial.dark
                        ? 'border-white/25 text-[#b8b5ad]'
                        : 'border-black/25 text-[#524b42]'
                    }`}
                  >
                    {museumFilter !== 'all' || cultureFilter !== 'all'
                      ? 'Ninguna obra del filtro actual coincide con esta época cronológica.'
                      : bucket.id === 'fecha-desconocida'
                        ? `En el conjunto verificado de ${objects.length} obras todas cuentan con rango cronológico documentado (incluyendo Valdivia c. 2300–2000 a. C.). Este capítulo permanece abierto para recibir con transparencia futuras obras sin datación del catálogo ampliado.`
                        : 'No hay obras registradas en este período dentro de la selección actual.'}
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
