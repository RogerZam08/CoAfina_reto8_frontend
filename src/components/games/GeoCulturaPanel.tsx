import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import {
  GEOCULTURA_ROUNDS_TOTAL,
  buildGeoCulturaRounds,
  normalizeGeoCulture,
  type GeoCulturaAnswerRecord,
} from '../../../lib/geocultura-game';
import { translateRegionLabel } from '../../../lib/i18n';
import { isMacroRegion, type ArtworkObject } from '../../../lib/schema';
import { cn } from '../../../lib/utils';
import { runViewTransition } from '../../../lib/view-transition';
import { useLanguage } from '../../context/LanguageContext';
import { usePassport } from '../Passport';
import { ArtworkImage } from '../ui/ArtworkImage';

const SPARKS = [
  { x: -72, y: -26, color: '#047857' },
  { x: -48, y: -42, color: '#b45309' },
  { x: -16, y: -48, color: '#059669' },
  { x: 18, y: -46, color: '#d97706' },
  { x: 52, y: -38, color: '#047857' },
  { x: 76, y: -22, color: '#b52f21' },
  { x: -58, y: 18, color: '#d97706' },
  { x: 60, y: 20, color: '#059669' },
] as const;

interface GeoCulturaPanelProps {
  objects: readonly ArtworkObject[];
}

/**
 * Integrated GeoCultura (5-round origin & heritage distance challenge) salvaged from
 * `feat/roger-geocultura`, upgraded with 4-museum support (including MCHAP Chile),
 * ArtworkRegion typing, and bilingual ES/EN labels.
 */
export function GeoCulturaPanel({ objects }: GeoCulturaPanelProps) {
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();
  const { lang } = useLanguage();
  const { recordObject } = usePassport();
  const isEn = lang === 'en';

  const [seed, setSeed] = useState(1);
  const [roundIdx, setRoundIdx] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [lastOutcome, setLastOutcome] = useState<'correct' | 'wrong' | null>(null);
  const [lastPoints, setLastPoints] = useState(0);
  const [history, setHistory] = useState<GeoCulturaAnswerRecord[]>([]);
  const [streak, setStreak] = useState(0);
  const [score, setScore] = useState(0);

  const rounds = useMemo(
    () => buildGeoCulturaRounds(objects, GEOCULTURA_ROUNDS_TOTAL, seed),
    [objects, seed]
  );
  const finished = rounds.length > 0 && roundIdx >= rounds.length;
  const current = !finished ? rounds[roundIdx] : null;

  const handleRestart = () => {
    setSeed((s) => s + 1);
    setRoundIdx(0);
    setSelected(null);
    setLastOutcome(null);
    setLastPoints(0);
    setHistory([]);
    setStreak(0);
    setScore(0);
  };

  const handleAnswer = (option: string) => {
    if (!current || selected !== null) return;
    const isCorrect =
      normalizeGeoCulture(option) === normalizeGeoCulture(current.artwork.culture);
    setSelected(option);
    setLastOutcome(isCorrect ? 'correct' : 'wrong');
    setHistory((prev) => [
      ...prev,
      { artwork: current.artwork, chosen: option, correct: isCorrect, km: current.km },
    ]);
    if (isCorrect) {
      const nextStreak = streak + 1;
      const earned = 200 + (nextStreak - 1) * 50;
      setStreak(nextStreak);
      setLastPoints(earned);
      setScore((prev) => prev + earned);
      const reg = current.artwork.region;
      recordObject(
        current.artwork.id,
        isMacroRegion(reg) && reg !== 'Amazonía' ? reg : undefined
      );
    } else {
      setStreak(0);
      setLastPoints(0);
    }
  };

  const handleNext = () => {
    setSelected(null);
    setLastOutcome(null);
    setLastPoints(0);
    setRoundIdx((i) => i + 1);
  };

  const totalKm = history.reduce((acc, item) => acc + item.km, 0);
  const correctCount = history.filter((item) => item.correct).length;

  return (
    <div data-testid="geocultura-panel" className="space-y-5">
      {/* Stats Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface)]/55 px-4 py-3 font-mono text-xs">
        <div className="flex flex-wrap items-center gap-4 tabular-nums">
          <span>
            <strong className="text-[var(--color-ink)]">{isEn ? 'Round' : 'Ronda'}:</strong>{' '}
            {rounds.length > 0 ? Math.min(roundIdx + 1, rounds.length) : 0}/{rounds.length}
          </span>
          <span>
            <strong className="text-[var(--color-ink)]">{isEn ? 'Score' : 'Puntos'}:</strong>{' '}
            <span className="text-[var(--color-accent)] font-semibold">{score}</span>
          </span>
          <span>
            <strong className="text-[var(--color-ink)]">{isEn ? 'Streak' : 'Racha'}:</strong> ×{streak}
          </span>
        </div>
        <span className="text-[11px] text-[var(--color-muted)] tabular-nums">
          {isEn ? 'Accumulated displacement' : 'Desplazamiento acumulado'}:{' '}
          <strong className="text-[var(--color-ink)]">{totalKm.toLocaleString()} km</strong>
        </span>
      </div>

      {!finished && current ? (
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5 space-y-3">
            <div className="overflow-hidden rounded-[10px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)]">
              <ArtworkImage
                src={current.artwork.image_thumb_400}
                fullSrc={current.artwork.image_full}
                fallbackSrc={current.artwork.image_fallback}
                alt={current.artwork.title_es}
                dominantTone={current.artwork.dominant_tone}
                variant="card"
                aspectClassName="aspect-[4/3]"
              />
            </div>

            <div className="rounded-[8px] border border-[var(--color-border)] bg-[var(--color-surface)]/50 p-3.5 space-y-1.5 text-xs">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--color-muted)]">
                {isEn ? 'Custodial clues' : 'Pistas documentales'}
              </p>
              <p className="font-display text-base font-medium text-[var(--color-ink)]">
                {isEn && current.artwork.title_original_lang === 'en' && current.artwork.title_original
                  ? current.artwork.title_original
                  : current.artwork.title_es}
              </p>
              <p className="text-[var(--color-ink-secondary)]">
                {current.artwork.museum.name} · {current.artwork.date_label}
              </p>
              <p className="font-mono text-[11px] text-[var(--color-muted)]">
                {current.artwork.material} · {translateRegionLabel(current.artwork.region, lang)}
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4 relative">
            <AnimatePresence>
              {lastOutcome === 'correct' && !prefersReduced && (
                <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-4 z-20">
                  {SPARKS.map((s, idx) => (
                    <motion.span
                      key={`${roundIdx}-${idx}`}
                      initial={{ opacity: 1, x: 0, y: 0, scale: 0.6 }}
                      animate={{ opacity: 0, x: s.x, y: s.y, scale: 1.15 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.65, ease: 'easeOut' }}
                      style={{ backgroundColor: s.color }}
                      className="absolute h-2 w-2 rounded-full"
                    />
                  ))}
                </div>
              )}
            </AnimatePresence>

            <h3 className="font-display text-xl font-medium text-[var(--color-ink)] sm:text-2xl">
              {isEn
                ? 'Which cultural tradition created this work?'
                : '¿Qué tradición cultural creó esta pieza?'}
            </h3>

            <div className="grid gap-3 sm:grid-cols-2">
              {current.options.map((opt) => {
                const answered = selected !== null;
                const isSelected = selected === opt;
                const isCorrectOpt =
                  normalizeGeoCulture(opt) === normalizeGeoCulture(current.artwork.culture);
                return (
                  <button
                    key={opt}
                    type="button"
                    data-testid="geocultura-option"
                    aria-pressed={isSelected}
                    disabled={answered}
                    onClick={() => handleAnswer(opt)}
                    className={cn(
                      'pressable flex items-center justify-between gap-2 rounded-[9px] border px-4 py-3.5 text-left text-sm font-medium transition-colors cursor-pointer disabled:cursor-default',
                      !answered &&
                        'border-[var(--color-border-strong)] bg-[var(--color-canvas)] text-[var(--color-ink)] hover:border-[var(--color-ink)]',
                      answered &&
                        isCorrectOpt &&
                        'border-emerald-600 bg-emerald-500/15 text-[var(--color-ink)]',
                      answered &&
                        isSelected &&
                        !isCorrectOpt &&
                        'border-rose-600 bg-rose-500/15 text-[var(--color-ink)]',
                      answered &&
                        !isSelected &&
                        !isCorrectOpt &&
                        'border-[var(--color-border)] bg-[var(--color-surface)]/40 text-[var(--color-muted)] opacity-70'
                    )}
                  >
                    <span>{opt}</span>
                    {answered && isCorrectOpt && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    )}
                    {answered && isSelected && !isCorrectOpt && (
                      <XCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>

            {selected !== null && (
              <div
                role="status"
                data-testid="geocultura-reveal"
                className="rounded-[10px] border border-[var(--color-border-strong)] bg-[var(--color-surface)]/75 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[var(--color-ink)]">
                    {lastOutcome === 'correct' ? (
                      <>
                        <Sparkles className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                        <span>
                          {isEn ? `Correct! +${lastPoints} pts` : `¡Correcto! +${lastPoints} pts`}
                        </span>
                      </>
                    ) : (
                      <span>
                        {isEn ? 'Verified attribution' : 'Atribución verificada'}:{' '}
                        {current.artwork.culture}
                      </span>
                    )}
                  </p>
                  <span className="inline-flex items-center gap-1 rounded bg-[var(--color-canvas)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--color-accent)] tabular-nums">
                    <MapPin className="h-3 w-3" aria-hidden="true" />
                    {current.km.toLocaleString()} km
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-[var(--color-ink-secondary)]">
                  {isEn
                    ? `Heritage displacement: ${current.km.toLocaleString()} km from ${current.artwork.place_of_origin} to ${current.artwork.museum.name} (${current.artwork.museum.city ?? current.artwork.museum.country}).`
                    : `Distancia patrimonial: ${current.km.toLocaleString()} km desde ${current.artwork.place_of_origin} hasta ${current.artwork.museum.name} (${current.artwork.museum.city ?? current.artwork.museum.country}).`}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <Link
                    to={`/object/${encodeURIComponent(current.artwork.id)}`}
                    onClick={(e) => {
                      e.preventDefault();
                      runViewTransition(
                        () => navigate(`/object/${encodeURIComponent(current.artwork.id)}`),
                        'forward'
                      );
                    }}
                    className="font-mono text-[11px] text-[var(--color-accent)] hover:underline"
                  >
                    {isEn ? 'Inspect record ↗' : 'Abrir ficha ↗'}
                  </Link>

                  <button
                    type="button"
                    data-testid="geocultura-next-btn"
                    onClick={handleNext}
                    className="btn-journey-accent coarse-target inline-flex h-10 items-center gap-1.5 rounded-[7px] px-4 text-xs font-medium cursor-pointer"
                  >
                    <span>
                      {roundIdx + 1 >= rounds.length
                        ? isEn
                          ? 'View summary'
                          : 'Ver resumen'
                        : isEn
                          ? 'Next piece'
                          : 'Siguiente pieza'}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : finished ? (
        <div
          data-testid="geocultura-completed"
          className="rounded-[10px] border border-[var(--color-border-strong)] bg-[var(--color-surface)]/55 p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--color-border)] pb-4">
            <div className="flex items-center gap-3">
              <Trophy className="h-7 w-7 text-[var(--color-accent)] shrink-0" aria-hidden="true" />
              <div>
                <p className="font-mono-label text-[var(--color-accent)]">
                  [ {isEn ? 'GEOCULTURA COMPLETE' : 'GEOCULTURA COMPLETADO'} ]
                </p>
                <p className="font-display text-2xl font-medium text-[var(--color-ink)] tabular-nums">
                  {correctCount}/{rounds.length} · {score} pts
                </p>
              </div>
            </div>
            <div className="text-right font-mono text-xs">
              <p className="text-[10px] uppercase text-[var(--color-muted)]">
                {isEn ? 'Cumulative displacement' : 'Recorrido patrimonial'}
              </p>
              <p className="text-base font-semibold text-[var(--color-ink)] tabular-nums">
                {totalKm.toLocaleString()} km
              </p>
            </div>
          </div>

          <ul className="grid gap-2.5 sm:grid-cols-2">
            {history.map((item) => (
              <li
                key={item.artwork.id}
                className="flex items-center justify-between gap-3 rounded-[8px] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <Link
                    to={`/object/${encodeURIComponent(item.artwork.id)}`}
                    onClick={(e) => {
                      e.preventDefault();
                      runViewTransition(
                        () => navigate(`/object/${encodeURIComponent(item.artwork.id)}`),
                        'forward'
                      );
                    }}
                    className="font-medium text-[var(--color-ink)] hover:text-[var(--color-accent)] truncate block"
                  >
                    {item.artwork.title_es}
                  </Link>
                  <p className="font-mono text-[10px] text-[var(--color-muted)] truncate">
                    {item.artwork.culture} · {item.km.toLocaleString()} km
                  </p>
                </div>
                <span
                  className={cn(
                    'shrink-0 font-mono text-[11px] font-semibold',
                    item.correct ? 'text-emerald-600' : 'text-rose-600'
                  )}
                >
                  {item.correct ? '✓' : '✕'}
                </span>
              </li>
            ))}
          </ul>

          <button
            type="button"
            onClick={handleRestart}
            className="btn-journey-accent coarse-target inline-flex h-11 items-center gap-2 rounded-[8px] px-5 text-sm font-medium cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>{isEn ? 'Play another round' : 'Jugar otra partida'}</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
