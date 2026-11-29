import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Check, Compass, MapPin, RotateCcw, Trophy, X } from 'lucide-react';
import type { ArtworkObject } from '../../lib/schema';
import {
  GEOCULTURA_ROUNDS_TOTAL,
  buildCultureRegionIndex,
  buildGeoCulturaRounds,
  explainGeoCulturaAnswer,
  isGeoCulturaCorrect,
  isGeoCulturaEligible,
  scoreGeoCulturaAnswer,
  summarizeGeoCultura,
  type GeoCulturaAnswerRecord,
  type GeoCulturaVerdict,
} from '../../lib/geocultura-game';
import { GEOCULTURA_COPY } from '../../lib/copy-games';
import {
  localizedTitle,
  translateCountry,
  translateCulture,
  translateCultureRegion,
  translateEraSuffix,
  translateMaterial,
  translatePlace,
} from '../../lib/i18n-data';
import { cn } from '../../lib/utils';
import { useLanguage } from '../context/LanguageContext';
import { QuizFrame, QuizOptions, RoundTrack } from './QuizRound';
import { ArtworkImage } from './ui/ArtworkImage';

const EASE_MAGIC = [0.33, 0, 0, 1] as const;
const SPARKS = [
  { x: -72, y: -26 }, { x: -48, y: -42 }, { x: -16, y: -48 }, { x: 18, y: -46 },
  { x: 52, y: -38 }, { x: 76, y: -22 }, { x: -58, y: 18 }, { x: 60, y: 20 },
];
const SPARK_COLORS = ['var(--color-accent)', 'var(--color-ochre)', 'var(--color-ink)'];

export function GeoCulturaGame({ objects, loading }: { objects: ArtworkObject[]; loading: boolean }) {
  const { lang } = useLanguage();
  const t = GEOCULTURA_COPY[lang];
  const locale = lang === 'es' ? 'es-EC' : 'en-US';
  const reduce = useReducedMotion();

  const [seed, setSeed] = useState(() => Date.now());
  const [roundIdx, setRoundIdx] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const [verdict, setVerdict] = useState<GeoCulturaVerdict | null>(null);
  const [lastPoints, setLastPoints] = useState(0);
  const [history, setHistory] = useState<GeoCulturaAnswerRecord[]>([]);
  const [streak, setStreak] = useState(0);
  const [score, setScore] = useState(0);

  const rounds = useMemo(() => buildGeoCulturaRounds(objects, GEOCULTURA_ROUNDS_TOTAL, seed), [objects, seed]);
  const cultureRegions = useMemo(() => buildCultureRegionIndex(objects), [objects]);
  const eligibleCount = useMemo(() => objects.filter(isGeoCulturaEligible).length, [objects]);
  const finished = rounds.length > 0 && roundIdx >= rounds.length;
  const current = finished ? null : rounds[roundIdx];
  const summary = useMemo(() => summarizeGeoCultura(history), [history]);

  const interacted = useRef(false);
  const nextRef = useRef<HTMLButtonElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!interacted.current || chosen === null) return;
    nextRef.current?.focus({ preventScroll: true });
    // En pantallas bajas el porqué queda bajo el pliegue: se trae a la vista sin tapar la obra si cabe.
    const id = requestAnimationFrame(() => {
      const el = feedbackRef.current;
      if (!el) return;
      const box = el.getBoundingClientRect();
      if (box.bottom > window.innerHeight) {
        el.scrollIntoView({ block: box.height < window.innerHeight - 96 ? 'end' : 'start', behavior: reduce ? 'auto' : 'smooth' });
      }
    });
    return () => cancelAnimationFrame(id);
  }, [chosen, reduce]);

  const answerRef = useRef<(option: string) => void>(() => {});
  useEffect(() => {
    if (!current || chosen !== null) return;
    const options = current.options;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const n = Number(e.key);
      if (!Number.isInteger(n) || n < 1 || n > options.length) return;
      const active = document.activeElement;
      const secondaryAnchor = ['#perfil', '#mas-juegos'].includes(window.location.hash);
      const pageFocus = (!active || active === document.body) && !secondaryAnchor;
      const inGame = pageFocus || !!active?.closest('#geografia');
      if (!inGame || (active instanceof HTMLElement && active.closest('input, textarea, select, [contenteditable]'))) return;
      e.preventDefault();
      answerRef.current(options[n - 1]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [current, chosen]);
  // La obra nueva entra cuando termina de salir la anterior: el foco se mueve al montarse.
  const pendingFocus = useRef(false);
  const focusOnMount = (el: HTMLHeadingElement | null) => {
    if (el && pendingFocus.current) {
      pendingFocus.current = false;
      el.focus({ preventScroll: true });
    }
  };

  const km = (value: number) => value.toLocaleString(locale);
  const culture = (value: string) => translateCulture(value, lang);
  const region = (value: string) => translateCultureRegion(value, lang);

  function restart() {
    interacted.current = true;
    pendingFocus.current = true;
    setSeed((s) => s + 1);
    setRoundIdx(0);
    setChosen(null);
    setVerdict(null);
    setLastPoints(0);
    setHistory([]);
    setStreak(0);
    setScore(0);
  }

  function answer(option: string) {
    if (!current || chosen !== null) return;
    interacted.current = true;
    const correct = isGeoCulturaCorrect(current, option);
    const result = scoreGeoCulturaAnswer(correct, streak);
    setChosen(option);
    setVerdict(explainGeoCulturaAnswer(current, option, cultureRegions));
    setStreak(result.streak);
    setLastPoints(result.points);
    setScore((s) => s + result.points);
    setHistory((h) => [...h, { artwork: current.artwork, chosen: option, correct, km: current.km }]);
  }

  answerRef.current = answer;

  function next() {
    interacted.current = true;
    pendingFocus.current = true;
    setChosen(null);
    setVerdict(null);
    setLastPoints(0);
    setRoundIdx((i) => i + 1);
  }

  const enter = reduce ? { opacity: 0 } : { opacity: 0, y: 18 };
  const shown = reduce ? { opacity: 1 } : { opacity: 1, y: 0 };
  const leave = reduce ? { opacity: 0 } : { opacity: 0, y: -12 };

  function explanation(art: ArtworkObject, v: GeoCulturaVerdict, picked: string): string {
    const rawPlace = art.place_of_origin?.trim() ?? '';
    const place = !rawPlace || /sin especificar|desconocid|not specified|unknown|por definir/i.test(rawPlace)
      ? ''
      : translatePlace(rawPlace, lang);
    const reg = region(art.region);
    switch (v.kind) {
      case 'correct':
        return t.whyCorrect(culture(art.culture), place, reg);
      case 'other-region':
        return t.whyOtherRegion(culture(picked), region(v.chosenRegion), culture(art.culture), reg, place);
      case 'same-region':
        return t.whySameRegion(culture(picked), reg, culture(art.culture), place);
      default:
        return t.whyUnknown(culture(art.culture), place);
    }
  }

  const outcome = chosen === null || !current ? null : isGeoCulturaCorrect(current, chosen) ? 'correct' : 'wrong';
  const statusText =
    outcome === 'correct'
      ? `${t.correct} ${streak > 1 ? t.streak(streak) : t.firstHit} ${t.earned(lastPoints)}`
      : outcome === 'wrong' && current
        ? `${t.wrong} ${t.belongs(culture(current.artwork.culture))}`
        : '';

  return (
    <section id="geografia" aria-labelledby="geocultura-title" className="scroll-mt-20 space-y-6" data-testid="geocultura">
      <header className="flex flex-col gap-4 border-b border-[var(--color-border)] pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2">
          <p className="font-mono-label text-[var(--color-muted)]">
            [ {t.eyebrow(eligibleCount.toLocaleString(locale))} ]
          </p>
          <h1 id="geocultura-title" className="font-display heading-chapter font-medium leading-[1.02] text-[var(--color-ink)] text-balance">
            {t.title}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[var(--color-ink-secondary)] text-pretty">{t.intro}</p>
        </div>
        <div className="flex flex-wrap items-stretch gap-2 font-mono text-xs">
          <div className="min-w-20 rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] px-3 py-2 text-center">
            <span className="block text-[10px] uppercase text-[var(--color-muted)]">{t.round}</span>
            <span className="font-semibold tabular-nums text-[var(--color-ink)]" data-testid="geocultura-round">
              {Math.min(roundIdx + 1, rounds.length || GEOCULTURA_ROUNDS_TOTAL)}/{rounds.length || GEOCULTURA_ROUNDS_TOTAL}
            </span>
            <RoundTrack total={rounds.length || GEOCULTURA_ROUNDS_TOTAL} index={roundIdx} history={history} testId="geocultura-track" />
          </div>
          <motion.div
            key={score}
            initial={false}
            animate={!reduce && score > 0 ? { scale: [1, 1.12, 1] } : { scale: 1 }}
            transition={{ duration: 0.32, ease: EASE_MAGIC }}
            className="min-w-20 rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] px-3 py-2 text-center"
          >
            <span className="block text-[10px] uppercase text-[var(--color-muted)]">{t.points}</span>
            <span className="font-semibold tabular-nums text-[var(--color-accent)]" data-testid="geocultura-score">
              {score.toLocaleString(locale)}
            </span>
          </motion.div>
          <button
            type="button"
            onClick={restart}
            className="pressable inline-flex min-h-11 items-center gap-1.5 rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-3 text-[var(--color-ink)] hover:border-[var(--color-ink)] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.restart}</span>
          </button>
        </div>
      </header>

      {rounds.length === 0 && (
        <div className="card-surface p-10 text-center space-y-2" role="status">
          <Compass className={cn('mx-auto h-6 w-6 text-[var(--color-muted)]', loading && !reduce && 'animate-spin')} aria-hidden="true" />
          <p className="font-mono text-xs text-[var(--color-muted)]">{loading ? t.loading : t.unavailable}</p>
        </div>
      )}

      <AnimatePresence mode="wait" initial={false}>
        {current && (
          <motion.article
            key={current.artwork.id}
            initial={enter}
            animate={shown}
            exit={leave}
            transition={{ duration: reduce ? 0.2 : 0.42, ease: EASE_MAGIC }}
            className="card-surface overflow-hidden p-4 sm:p-8"
            data-testid="geocultura-round-card"
          >
            <div className="grid gap-5 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-8 lg:gap-y-5">
              <div className="space-y-3 lg:col-span-6 lg:col-start-1 lg:row-span-2 lg:row-start-1">
                <QuizFrame artwork={current.artwork} outcome={outcome} />

                <dl className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                  <div className="rounded-[7px] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2">
                    <dt className="text-[10px] uppercase text-[var(--color-muted)]">{t.clueMaterial}</dt>
                    <dd className="text-[var(--color-ink)]">{translateMaterial(current.artwork.material, lang)}</dd>
                  </div>
                  <div className="rounded-[7px] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2">
                    <dt className="text-[10px] uppercase text-[var(--color-muted)]">{t.clueDate}</dt>
                    <dd className="text-[var(--color-ink)]">{translateEraSuffix(current.artwork.date_label, lang)}</dd>
                  </div>
                </dl>
              </div>

              <div className="order-first space-y-1 lg:order-none lg:col-span-6 lg:col-start-7 lg:row-start-1">
                  <p className="font-mono text-[11px] uppercase text-[var(--color-accent)]">
                    {t.clueRegion}: {region(current.artwork.region)}
                  </p>
                  <h2
                    ref={focusOnMount}
                    tabIndex={-1}
                    id="geocultura-question"
                    className="font-display text-2xl font-medium text-[var(--color-ink)] sm:text-3xl focus:outline-none"
                  >
                    {t.question}
                  </h2>
              </div>

              <div className="space-y-4 lg:col-span-6 lg:col-start-7 lg:row-start-2">
                <QuizOptions questionId="geocultura-question" options={current.options} chosen={chosen}
                  correct={opt => isGeoCulturaCorrect(current, opt)} label={culture} onAnswer={answer} testId="geocultura-option" />

                {chosen === null && (
                  <p className="hidden font-mono text-[10px] text-[var(--color-muted)] lg:block">{t.shortcutHint}</p>
                )}
                <p role="status" aria-atomic="true" className="sr-only">
                  {statusText}
                </p>

                <AnimatePresence>
                  {chosen !== null && verdict && outcome && (
                    <motion.div
                      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
                      animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.32, ease: EASE_MAGIC }}
                      className="space-y-3"
                      ref={feedbackRef}
                      data-testid="geocultura-feedback"
                      data-outcome={outcome}
                    >
                      <div
                        className={cn(
                          'relative flex items-center justify-between gap-3 rounded-[9px] border px-4 py-3',
                          outcome === 'correct'
                            ? 'border-[var(--color-ink)] bg-[var(--color-surface)] text-[var(--color-ink)]'
                            : 'border-[var(--color-terracotta)] bg-[var(--color-terracotta-soft)] text-[var(--color-terracotta)]'
                        )}
                      >
                        {outcome === 'correct' && !reduce && (
                          <div className="pointer-events-none absolute left-1/2 top-1/2" aria-hidden="true">
                            {SPARKS.map((sp, i) => (
                              <motion.span
                                key={`${sp.x}:${sp.y}`}
                                initial={{ opacity: 0.95, scale: 0.4, x: 0, y: 0 }}
                                animate={{ opacity: 0, scale: 1.15, x: sp.x, y: sp.y }}
                                transition={{ duration: 0.65, ease: EASE_MAGIC }}
                                style={{ backgroundColor: SPARK_COLORS[i % SPARK_COLORS.length] }}
                                className="absolute h-2 w-2 rotate-45 rounded-[1px]"
                              />
                            ))}
                          </div>
                        )}
                        <p className="flex items-start gap-2.5 text-sm">
                          {outcome === 'correct' ? (
                            <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                          ) : (
                            <X className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                          )}
                          <span>
                            <strong className="font-semibold">{outcome === 'correct' ? t.correct : t.wrong}</strong>{' '}
                            {outcome === 'correct'
                              ? streak > 1
                                ? t.streak(streak)
                                : t.firstHit
                              : t.belongs(culture(current.artwork.culture))}
                          </span>
                        </p>
                        {outcome === 'correct' && (
                          <span className="shrink-0 rounded-[5px] bg-[var(--color-ink)] px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[var(--color-canvas)]">
                            {t.earned(lastPoints)}
                          </span>
                        )}
                      </div>

                      <div className="space-y-3 rounded-[10px] border border-[var(--color-border-strong)] bg-[var(--color-surface)] p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-mono text-[10px] uppercase text-[var(--color-muted)]">{t.revealed}</p>
                            <h3
                              className="font-display text-xl font-medium text-[var(--color-ink)] text-balance"
                              lang={localizedTitle(current.artwork, lang).spanishFallback ? 'es' : undefined}
                            >
                              {localizedTitle(current.artwork, lang).text}
                            </h3>
                          </div>
                          <span className="shrink-0 rounded-[5px] bg-[var(--color-accent-soft)] px-2.5 py-1 font-mono text-[11px] font-semibold tabular-nums text-[var(--color-accent)]">
                            {current.km === null ? '— km' : `≈ ${km(current.km)} km`}
                          </span>
                        </div>
                        <p className="flex items-start gap-2 text-sm leading-relaxed text-[var(--color-ink-secondary)]" data-testid="geocultura-why">
                          <MapPin className="mt-1 h-3.5 w-3.5 shrink-0 text-[var(--color-accent)]" aria-hidden="true" />
                          <span>
                            {explanation(current.artwork, verdict, chosen)}{' '}
                            {t.kept(current.artwork.museum.name, translateCountry(current.artwork.museum.country, lang))}
                          </span>
                        </p>
                        <p className="font-mono text-[10px] text-[var(--color-muted)]">
                          {current.km === null ? t.kmAbsent : t.kmNote}
                        </p>
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          <Link
                            to={`/object/${encodeURIComponent(current.artwork.id)}`}
                            className="inline-flex min-h-11 items-center font-mono text-[11px] text-[var(--color-ink)] underline underline-offset-4 hover:text-[var(--color-accent)]"
                          >
                            {t.record} →
                          </Link>
                          <button
                            ref={nextRef}
                            type="button"
                            onClick={next}
                            className="btn-journey-accent inline-flex min-h-11 items-center gap-2 rounded-[7px] px-4 text-sm font-medium cursor-pointer"
                            data-testid="geocultura-next"
                          >
                            <span>{roundIdx + 1 >= rounds.length ? t.finish : t.next}</span>
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.article>
        )}

        {finished && (
          <motion.article
            key="summary"
            initial={enter}
            animate={shown}
            transition={{ duration: reduce ? 0.2 : 0.45, ease: EASE_MAGIC }}
            className="card-surface space-y-6 p-5 sm:p-8"
            data-testid="geocultura-summary"
          >
            <div className="flex flex-col gap-4 border-b border-[var(--color-border)] pb-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <p className="font-mono text-[11px] uppercase text-[var(--color-accent)]">[ {t.doneEyebrow} ]</p>
                <h2 ref={focusOnMount} tabIndex={-1} className="font-display text-3xl font-medium text-[var(--color-ink)] focus:outline-none text-balance">
                  {t.doneTitle(summary.hits, summary.total, score.toLocaleString(locale))}
                </h2>
                <p className="text-sm text-[var(--color-ink-secondary)]">
                  {t.bestStreak(summary.bestStreak)}
                  {summary.knownKmCount > 0 && <> · {t.doneKm(km(summary.knownKm), summary.knownKmCount)}</>}
                </p>
              </div>
              <button
                type="button"
                onClick={restart}
                className="btn-journey-accent inline-flex min-h-11 shrink-0 items-center gap-2 rounded-[8px] px-5 text-sm font-medium cursor-pointer"
              >
                <Trophy className="h-4 w-4" aria-hidden="true" />
                <span>{t.playAgain}</span>
              </button>
            </div>
            <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {history.map(({ artwork, chosen: picked, correct, km: dist }, i) => (
                <motion.li
                  key={artwork.id}
                  initial={reduce ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: reduce ? 0 : 0.06 * i, ease: EASE_MAGIC }}
                >
                  <Link
                    to={`/object/${encodeURIComponent(artwork.id)}`}
                    className="group block space-y-2 rounded-[8px] border border-[var(--color-border)] bg-[var(--color-canvas)] p-2.5 transition-colors hover:border-[var(--color-ink)]"
                  >
                    <ArtworkImage
                      src={artwork.image_thumb_400}
                      fallbackSrc={artwork.image_fallback}
                      alt=""
                      dominantTone={artwork.dominant_tone}
                      variant="card"
                      aspectClassName="aspect-square"
                      className="rounded-[6px]"
                    />
                    <span className="flex items-center justify-between font-mono text-[10px]">
                      <span className={cn('inline-flex items-center gap-1', correct ? 'text-[var(--color-ink)]' : 'text-[var(--color-terracotta)]')}>
                        {correct ? <Check className="h-3 w-3" aria-hidden="true" /> : <X className="h-3 w-3" aria-hidden="true" />}
                        {correct ? t.hit : t.miss}
                      </span>
                      <span className="tabular-nums text-[var(--color-muted)]">{dist === null ? '— km' : `≈ ${km(dist)} km`}</span>
                    </span>
                    <span className="block truncate text-xs font-medium text-[var(--color-ink)]">{culture(artwork.culture)}</span>
                    {!correct && (
                      <span className="block text-[11px] leading-snug text-[var(--color-terracotta)]">{t.youChose(culture(picked))}</span>
                    )}
                    <span className="block truncate text-[11px] text-[var(--color-muted)]">{artwork.museum.name}</span>
                  </Link>
                </motion.li>
              ))}
            </ol>
          </motion.article>
        )}
      </AnimatePresence>
      <p className="font-mono text-[10px] text-[var(--color-muted)]">{t.credit}</p>
    </section>
  );
}
