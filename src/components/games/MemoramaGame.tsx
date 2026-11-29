import { useEffect, useMemo, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { Check, Plus } from 'lucide-react';
import type { ArtworkObject } from '../../../lib/schema';
import type { AppLang } from '../../../lib/i18n';
import {
  MEMORAMA_PAIRS,
  applyMemoramaMissPenalty,
  buildMemoramaDeck,
  collectVisualGamePieces,
  scoreMemoramaMatch,
  type MemoramaCard,
  type VisualDifficulty,
} from '../../../lib/visual-games';
import { VISUAL_GAMES_COPY } from '../../../lib/copy-games';
import { localizedTitle } from '../../../lib/i18n-data';
import { cn } from '../../../lib/utils';
import { ArtworkImage } from '../ui/ArtworkImage';
import {
  GameStatsHeader,
  VisualGameDifficultyPicker,
  VisualGameResultCard,
  formatClock,
  useGameTimer,
  useTimeoutQueue,
} from './VisualGameShared';

export function MemoramaGame({
  objects,
  lang,
  onBack,
}: {
  objects: readonly ArtworkObject[];
  lang: AppLang;
  onBack: () => void;
}) {
  const t = VISUAL_GAMES_COPY[lang];
  const prefersReduced = useReducedMotion();
  const availableCount = useMemo(() => collectVisualGamePieces(objects).length, [objects]);
  const [level, setLevel] = useState<VisualDifficulty | null>(null);
  const [cards, setCards] = useState<MemoramaCard[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [score, setScore] = useState(0);
  const [generation, setGeneration] = useState(0);
  const { clear, schedule } = useTimeoutQueue();

  const totalPairs = cards.length / 2;
  const won = cards.length > 0 && matchedIds.length === totalPairs;
  const seconds = useGameTimer(Boolean(level) && !won, generation);

  // Cancel any pending card-flip timeout if the language toggles mid-turn.
  useEffect(() => {
    clear();
    setSelected((prev) => (prev.length === 2 ? [] : prev));
  }, [lang, clear]);

  const start = (difficulty: VisualDifficulty) => {
    clear();
    setLevel(difficulty);
    setCards(buildMemoramaDeck(objects, MEMORAMA_PAIRS[difficulty]));
    setSelected([]);
    setMatchedIds([]);
    setMoves(0);
    setScore(0);
    setGeneration((n) => n + 1);
  };

  const flip = (index: number) => {
    const card = cards[index];
    if (!card || won || selected.length === 2 || selected.includes(index) || matchedIds.includes(card.artwork.id)) {
      return;
    }
    const next = [...selected, index];
    setSelected(next);
    if (next.length < 2) return;

    setMoves((n) => n + 1);
    const first = cards[next[0]];
    if (first && first.artwork.id === card.artwork.id) {
      const nextMatched = matchedIds.length + 1;
      setMatchedIds((ids) => [...ids, card.artwork.id]);
      setScore((n) => n + scoreMemoramaMatch(nextMatched, totalPairs, seconds));
      setSelected([]);
    } else {
      schedule(() => {
        setSelected([]);
        setScore((n) => applyMemoramaMissPenalty(n));
      }, prefersReduced ? 450 : 950);
    }
  };

  if (!level) {
    return (
      <VisualGameDifficultyPicker
        lang={lang}
        title={t.memorama.title}
        intro={t.memorama.intro}
        counts={MEMORAMA_PAIRS}
        unitLabel={t.pairsUnit}
        availableCount={availableCount}
        onSelect={start}
        onBack={onBack}
      />
    );
  }

  return (
    <div className="card-surface space-y-5 p-4 sm:p-6" data-testid="visual-game-memorama">
      <GameStatsHeader
        lang={lang}
        title={t.memorama.title}
        onRestart={() => start(level)}
        onChangeLevel={() => {
          clear();
          setLevel(null);
        }}
        onExit={() => {
          clear();
          onBack();
        }}
        stats={[
          { label: t.stats.difficulty, value: t.difficulties[level] },
          { label: t.stats.time, value: formatClock(seconds), name: 'time' },
          { label: t.stats.moves, value: moves, name: 'moves' },
          { label: t.stats.score, value: score, name: 'score' },
          { label: t.stats.matched, value: `${matchedIds.length} / ${totalPairs}`, name: 'matched' },
        ]}
      />

      {won ? (
        <VisualGameResultCard
          lang={lang}
          title={t.memWinTitle}
          text={t.memWinText}
          score={score}
          seconds={seconds}
          moves={moves}
          onPlayAgain={() => start(level)}
          onChangeLevel={() => {
            clear();
            setLevel(null);
          }}
        />
      ) : (
        <>
          <p className="text-sm text-[var(--color-ink-secondary)]">{t.memoryHelp}</p>
          <div
            role="region"
            aria-label={t.memorama.title}
            data-testid="memorama-board"
            className={cn(
              'grid gap-2.5 sm:gap-3',
              level === 'easy'
                ? 'grid-cols-3 sm:grid-cols-4'
                : level === 'medium'
                  ? 'grid-cols-4 sm:grid-cols-5'
                  : 'grid-cols-3 sm:grid-cols-5 lg:grid-cols-6'
            )}
          >
            {cards.map((card, index) => {
              const done = matchedIds.includes(card.artwork.id);
              const revealed = done || selected.includes(index);
              const title = localizedTitle(card.artwork, lang).text;
              return (
                <button
                  key={card.key}
                  type="button"
                  data-card-index={index}
                  data-piece-id={card.artwork.id}
                  aria-label={revealed ? t.revealedCard(index + 1, title) : t.hiddenCard(index + 1)}
                  aria-pressed={revealed}
                  disabled={done || selected.includes(index) || selected.length === 2}
                  onClick={() => flip(index)}
                  className={cn(
                    'relative flex min-h-[116px] flex-col items-center justify-between gap-1.5 rounded-[10px] border p-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)]',
                    done
                      ? 'border-[var(--color-ink)] bg-[var(--color-surface)] text-[var(--color-ink)]'
                      : revealed
                        ? 'border-[var(--color-accent)] bg-[var(--color-canvas)] text-[var(--color-ink)]'
                        : 'border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] text-[var(--color-ink-secondary)] hover:border-[var(--color-ink)] cursor-pointer'
                  )}
                >
                  {revealed ? (
                    <>
                      <ArtworkImage
                        src={card.artwork.image_thumb_400}
                        fallbackSrc={card.artwork.image_fallback}
                        alt=""
                        fallbackLabel={title}
                        dominantTone={card.artwork.dominant_tone}
                        variant="card"
                        aspectClassName="aspect-[4/3]"
                        className="w-full rounded-[6px]"
                      />
                      <span className="line-clamp-2 w-full text-[11px] font-medium leading-tight text-[var(--color-ink)]">
                        {title}
                      </span>
                      {done && (
                        <Check
                          className="absolute right-2 top-2 h-4 w-4 rounded-full bg-[var(--color-ink)] p-0.5 text-[var(--color-canvas)]"
                          aria-hidden="true"
                        />
                      )}
                    </>
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-1 py-4">
                      <Plus className="h-6 w-6 opacity-60" strokeWidth={1.25} aria-hidden="true" />
                      <span className="font-mono text-[11px] tabular-nums text-[var(--color-muted)]">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
          <p role="status" aria-live="polite" className="text-xs font-medium text-[var(--color-ink-secondary)]">
            {selected.length === 2 ? t.memoryMiss : t.memoryProgress(matchedIds.length, totalPairs)}
          </p>
        </>
      )}
    </div>
  );
}

export default MemoramaGame;
