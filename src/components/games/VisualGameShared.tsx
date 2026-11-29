import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, RotateCcw, Trophy } from 'lucide-react';
import type { VisualDifficulty } from '../../../lib/visual-games';
import { VISUAL_GAMES_COPY } from '../../../lib/copy-games';
import type { AppLang } from '../../../lib/i18n';
import { cn } from '../../../lib/utils';

export function formatClock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function useGameTimer(running: boolean, resetKey: number): number {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    setSeconds(0);
  }, [resetKey]);

  useEffect(() => {
    if (!running) return undefined;
    const id = window.setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, resetKey]);

  return seconds;
}

export function useTimeoutQueue() {
  const timersRef = useRef<Set<number>>(new Set());

  const clear = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current.clear();
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current.delete(id);
      fn();
    }, ms);
    timersRef.current.add(id);
  }, []);

  useEffect(() => clear, [clear]);

  return { clear, schedule };
}

export interface StatPill {
  label: string;
  value: string | number;
  name?: string;
}

export function GameStatsHeader({
  lang,
  title,
  stats,
  onRestart,
  onChangeLevel,
  onExit,
  changeLabel,
}: {
  lang: AppLang;
  title: string;
  stats: readonly StatPill[];
  onRestart: () => void;
  onChangeLevel?: () => void;
  onExit: () => void;
  changeLabel?: string;
}) {
  const t = VISUAL_GAMES_COPY[lang].stats;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border)] pb-4">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-3 text-xs font-medium text-[var(--color-ink)] hover:border-[var(--color-ink)] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.backToHub}</span>
          </button>
          <h3 className="font-display text-2xl font-medium text-[var(--color-ink)]">{title}</h3>
        </div>
        <dl className="flex flex-wrap gap-x-5 gap-y-2 font-mono text-xs">
          {stats.map((s) => (
            <div key={s.label} data-stat={s.name} className="flex items-baseline gap-1.5">
              <dt className="text-[var(--color-muted)]">{s.label}:</dt>
              <dd className="font-semibold tabular-nums text-[var(--color-ink)]">{s.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {onChangeLevel && (
          <button
            type="button"
            onClick={onChangeLevel}
            className="inline-flex min-h-11 items-center rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-3.5 text-xs font-medium text-[var(--color-ink)] hover:border-[var(--color-ink)] cursor-pointer"
          >
            {changeLabel ?? t.change}
          </button>
        )}
        <button
          type="button"
          onClick={onRestart}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-3.5 text-xs font-medium text-[var(--color-ink)] hover:border-[var(--color-ink)] cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.restart}</span>
        </button>
      </div>
    </div>
  );
}

export function VisualGameDifficultyPicker({
  lang,
  title,
  intro,
  counts,
  unitLabel,
  availableCount,
  onSelect,
  onBack,
}: {
  lang: AppLang;
  title: string;
  intro: string;
  counts: Record<VisualDifficulty, number>;
  unitLabel: (n: number) => string;
  availableCount: number;
  onSelect: (difficulty: VisualDifficulty) => void;
  onBack: () => void;
}) {
  const t = VISUAL_GAMES_COPY[lang];
  const difficulties: readonly VisualDifficulty[] = ['easy', 'medium', 'hard'];

  return (
    <div className="card-surface space-y-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <p className="font-mono-label text-[var(--color-accent)]">{t.difficultyPrompt}</p>
          <h3 className="font-display text-2xl font-medium text-[var(--color-ink)]">{title}</h3>
          <p className="text-sm text-[var(--color-ink-secondary)]">{intro}</p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-3 text-xs font-medium text-[var(--color-ink)] hover:border-[var(--color-ink)] cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.stats.backToHub}</span>
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {difficulties.map((level) => {
          const needed = counts[level];
          const disabled = availableCount < needed;
          return (
            <button
              key={level}
              type="button"
              disabled={disabled}
              data-testid={`visual-difficulty-${level}`}
              onClick={() => onSelect(level)}
              className={cn(
                'pressable flex min-h-16 flex-col justify-between gap-1 rounded-[10px] border p-4 text-left transition-colors',
                disabled
                  ? 'border-[var(--color-border)] bg-[var(--color-surface)]/40 opacity-50 cursor-not-allowed'
                  : 'border-[var(--color-border-strong)] bg-[var(--color-canvas)] hover:border-[var(--color-ink)] cursor-pointer'
              )}
            >
              <span className="font-display text-xl font-medium text-[var(--color-ink)]">
                {t.difficulties[level]}
              </span>
              <span className="font-mono text-xs text-[var(--color-ink-secondary)]">
                {disabled ? t.insufficientWorks(needed) : unitLabel(needed)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function VisualGameResultCard({
  lang,
  title,
  text,
  score,
  seconds,
  moves,
  onPlayAgain,
  onChangeLevel,
  changeLabel,
}: {
  lang: AppLang;
  title: string;
  text: string;
  score: number;
  seconds?: number;
  moves?: number;
  onPlayAgain: () => void;
  onChangeLevel: () => void;
  changeLabel?: string;
}) {
  const t = VISUAL_GAMES_COPY[lang];
  return (
    <div
      role="status"
      data-testid="visual-game-result"
      className="rounded-[12px] border border-[var(--color-border-strong)] bg-[var(--color-surface)]/45 p-6 text-center space-y-4"
    >
      <Trophy className="mx-auto h-9 w-9 text-[var(--color-accent)]" aria-hidden="true" />
      <div className="space-y-1">
        <h4 className="font-display text-3xl font-medium text-[var(--color-ink)]">{title}</h4>
        <p className="text-sm text-[var(--color-ink-secondary)]">{text}</p>
      </div>
      <dl className="flex flex-wrap justify-center gap-6 font-mono text-xs">
        <div>
          <dt className="text-[var(--color-muted)]">{t.stats.score}</dt>
          <dd className="text-base font-semibold tabular-nums text-[var(--color-ink)]">{score}</dd>
        </div>
        {typeof seconds === 'number' && (
          <div>
            <dt className="text-[var(--color-muted)]">{t.stats.time}</dt>
            <dd className="text-base font-semibold tabular-nums text-[var(--color-ink)]">
              {formatClock(seconds)}
            </dd>
          </div>
        )}
        {typeof moves === 'number' && (
          <div>
            <dt className="text-[var(--color-muted)]">{t.stats.moves}</dt>
            <dd className="text-base font-semibold tabular-nums text-[var(--color-ink)]">{moves}</dd>
          </div>
        )}
      </dl>
      <div className="flex flex-wrap justify-center gap-3 pt-1">
        <button
          type="button"
          onClick={onPlayAgain}
          className="btn-journey-accent inline-flex min-h-11 items-center rounded-[8px] px-5 text-sm font-medium cursor-pointer"
        >
          {t.playAgain}
        </button>
        <button
          type="button"
          onClick={onChangeLevel}
          className="inline-flex min-h-11 items-center rounded-[8px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-4 text-sm font-medium text-[var(--color-ink)] hover:border-[var(--color-ink)] cursor-pointer"
        >
          {changeLabel ?? t.stats.change}
        </button>
      </div>
    </div>
  );
}
