import { useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { ArrowLeft } from 'lucide-react';
import type { ArtworkObject } from '../../../lib/schema';
import type { AppLang } from '../../../lib/i18n';
import {
  MUSEO_BOARD_SIZE,
  MUSEO_MAX_MOVES,
  MUSEO_TILE_POINTS,
  MUSEO_TILE_TYPES,
  MUSEO_TIMED_SECONDS,
  areNeighbors,
  collectVisualGamePieces,
  createMuseoBoard,
  findMatches,
  moveFocusIndex,
  resolveMuseoBoard,
  shuffleItems,
  swapCells,
  type MuseoBoard,
  type MuseoMatchMode,
} from '../../../lib/visual-games';
import { VISUAL_GAMES_COPY } from '../../../lib/copy-games';
import { localizedTitle } from '../../../lib/i18n-data';
import { cn } from '../../../lib/utils';
import { ArtworkImage } from '../ui/ArtworkImage';
import {
  GameStatsHeader,
  VisualGameResultCard,
  useGameTimer,
  useTimeoutQueue,
} from './VisualGameShared';

export function MuseoMatchGame({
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
  const availablePool = useMemo(() => collectVisualGamePieces(objects), [objects]);
  const [mode, setMode] = useState<MuseoMatchMode | null>(null);
  const [tileTypes, setTileTypes] = useState<ArtworkObject[]>([]);
  const [board, setBoard] = useState<MuseoBoard>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [movesLeft, setMovesLeft] = useState(MUSEO_MAX_MOVES);
  const [processing, setProcessing] = useState(false);
  const [finished, setFinished] = useState(false);
  const [generation, setGeneration] = useState(0);
  const [messageKey, setMessageKey] = useState<'invalidSwap' | 'combo' | 'reshuffled' | null>(null);

  const busyRef = useRef(false);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const { clear, schedule } = useTimeoutQueue();

  const seconds = useGameTimer(mode === 'timed' && !finished, generation);
  const remaining = Math.max(0, MUSEO_TIMED_SECONDS - seconds);

  useEffect(() => {
    if (mode === 'timed' && remaining === 0 && !finished) {
      clear();
      busyRef.current = false;
      setProcessing(false);
      setFinished(true);
    }
  }, [remaining, mode, finished, clear]);

  useEffect(() => {
    setMessageKey(null);
  }, [lang]);

  const start = (nextMode: MuseoMatchMode) => {
    clear();
    busyRef.current = false;
    setMode(nextMode);
    setTileTypes(shuffleItems(availablePool).slice(0, MUSEO_TILE_TYPES));
    setBoard(createMuseoBoard());
    setScore(0);
    setMovesLeft(MUSEO_MAX_MOVES);
    setSelected(null);
    setFocusedIndex(0);
    setProcessing(false);
    setFinished(false);
    setMessageKey(null);
    setGeneration((n) => n + 1);
  };

  const chooseCell = (index: number) => {
    if (busyRef.current || finished || board[index] == null) return;
    setFocusedIndex(index);
    if (selected === index) {
      setSelected(null);
      return;
    }
    if (selected === null || !areNeighbors(selected, index)) {
      setSelected(index);
      return;
    }

    const original = board;
    const swapped = swapCells(board, selected, index);
    setSelected(null);
    busyRef.current = true;
    setProcessing(true);
    setBoard(swapped);

    if (findMatches(swapped).length === 0) {
      setMessageKey('invalidSwap');
      schedule(() => {
        setBoard(original);
        busyRef.current = false;
        setProcessing(false);
      }, prefersReduced ? 150 : 320);
      return;
    }

    const resolved = resolveMuseoBoard(swapped);
    setScore((n) => n + resolved.removed * MUSEO_TILE_POINTS);
    const nextMoves = mode === 'moves' ? movesLeft - 1 : movesLeft;
    setMovesLeft(nextMoves);
    setMessageKey(resolved.reshuffled ? 'reshuffled' : 'combo');

    if (prefersReduced || resolved.frames.length === 0) {
      setBoard(resolved.board);
      busyRef.current = false;
      setProcessing(false);
      if (mode === 'moves' && nextMoves === 0) setFinished(true);
      return;
    }

    let frameIdx = 0;
    const stepFrame = () => {
      if (frameIdx < resolved.frames.length) {
        setBoard(resolved.frames[frameIdx]);
        frameIdx += 1;
        schedule(stepFrame, 130);
      } else {
        setBoard(resolved.board);
        busyRef.current = false;
        setProcessing(false);
        if (mode === 'moves' && nextMoves === 0) setFinished(true);
      }
    };
    schedule(stepFrame, 110);
  };

  const handleCellKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const nextIndex = moveFocusIndex(index, event.key, MUSEO_BOARD_SIZE);
    // Preserve native scrolling at board edges per spatial-navigation guidelines.
    if (nextIndex === null) return;
    event.preventDefault();
    setFocusedIndex(nextIndex);
    const targetBtn = boardRef.current?.querySelector<HTMLButtonElement>(`[data-cell="${nextIndex}"]`);
    targetBtn?.focus();
    targetBtn?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  if (!mode) {
    const modes: readonly MuseoMatchMode[] = ['timed', 'moves', 'infinite'];
    const insufficient = availablePool.length < MUSEO_TILE_TYPES;
    return (
      <div className="card-surface space-y-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="font-mono-label text-[var(--color-accent)]">{t.selectModePrompt}</p>
            <h3 className="font-display text-2xl font-medium text-[var(--color-ink)]">{t.museoMatch.title}</h3>
            <p className="text-sm text-[var(--color-ink-secondary)]">{t.museoMatch.intro}</p>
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
          {modes.map((m) => (
            <button
              key={m}
              type="button"
              disabled={insufficient}
              data-testid={`museo-mode-${m}`}
              onClick={() => start(m)}
              className={cn(
                'pressable flex min-h-16 flex-col justify-between gap-1 rounded-[10px] border p-4 text-left transition-colors',
                insufficient
                  ? 'border-[var(--color-border)] bg-[var(--color-surface)]/40 opacity-50 cursor-not-allowed'
                  : 'border-[var(--color-border-strong)] bg-[var(--color-canvas)] hover:border-[var(--color-ink)] cursor-pointer'
              )}
            >
              <span className="font-display text-xl font-medium text-[var(--color-ink)]">
                {t.modes[m].title}
              </span>
              <span className="font-mono text-xs text-[var(--color-ink-secondary)]">
                {insufficient ? t.insufficientWorks(MUSEO_TILE_TYPES) : t.modes[m].detail}
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const rows = Array.from({ length: MUSEO_BOARD_SIZE }, (_, r) => r);

  return (
    <div className="card-surface space-y-5 p-4 sm:p-6" data-testid="visual-game-museo-match">
      <GameStatsHeader
        lang={lang}
        title={t.museoMatch.title}
        changeLabel={t.selectModePrompt}
        onRestart={() => start(mode)}
        onChangeLevel={() => {
          clear();
          busyRef.current = false;
          setProcessing(false);
          setMode(null);
        }}
        onExit={() => {
          clear();
          busyRef.current = false;
          onBack();
        }}
        stats={[
          { label: t.stats.mode, value: t.modes[mode].title },
          ...(mode === 'timed'
            ? [{ label: t.stats.remaining, value: `${remaining}s`, name: 'remaining' }]
            : []),
          ...(mode === 'moves' ? [{ label: t.stats.moves, value: movesLeft, name: 'moves' }] : []),
          { label: t.stats.score, value: score, name: 'score' },
        ]}
      />

      {finished ? (
        <VisualGameResultCard
          lang={lang}
          title={t.mmOverTitle}
          text={t.mmOverText}
          score={score}
          onPlayAgain={() => start(mode)}
          onChangeLevel={() => {
            clear();
            setMode(null);
          }}
          changeLabel={t.selectModePrompt}
        />
      ) : (
        <>
          <p className="text-sm text-[var(--color-ink-secondary)]">{t.museumHelp}</p>
          <div
            ref={boardRef}
            role="grid"
            aria-label={t.museoMatch.title}
            aria-rowcount={MUSEO_BOARD_SIZE}
            aria-colcount={MUSEO_BOARD_SIZE}
            aria-busy={processing}
            data-testid="museo-match-board"
            className="mx-auto grid max-w-lg grid-cols-8 gap-1 rounded-[12px] border border-[var(--color-border-strong)] bg-[var(--color-surface)]/45 p-2 sm:gap-1.5 [content-visibility:auto] [contain:layout_style_paint]"
          >
            {rows.map((row) => (
              <div key={row} role="row" aria-rowindex={row + 1} className="contents">
                {Array.from({ length: MUSEO_BOARD_SIZE }, (_, col) => {
                  const index = row * MUSEO_BOARD_SIZE + col;
                  const typeIdx = board[index] ?? null;
                  const piece = typeIdx !== null ? tileTypes[typeIdx] : undefined;
                  const title = piece ? localizedTitle(piece, lang).text : t.emptyTile;
                  const isSelected = selected === index;

                  return (
                    <button
                      key={index}
                      type="button"
                      role="gridcell"
                      aria-colindex={col + 1}
                      data-cell={index}
                      data-type={typeIdx ?? 'empty'}
                      tabIndex={focusedIndex === index ? 0 : -1}
                      aria-label={t.tileLabel(row + 1, col + 1, title)}
                      aria-pressed={isSelected}
                      aria-disabled={processing}
                      onKeyDown={(e) => handleCellKeyDown(e, index)}
                      onClick={() => chooseCell(index)}
                      className={cn(
                        'relative aspect-square min-h-9 overflow-hidden rounded-[6px] border p-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)]',
                        typeIdx === null
                          ? 'border-transparent bg-[var(--color-canvas)]/40'
                          : isSelected
                            ? 'border-[var(--color-accent)] ring-2 ring-[var(--color-accent)]/40 bg-[var(--color-canvas)]'
                            : 'border-[var(--color-border)] bg-[var(--color-canvas)] hover:border-[var(--color-ink)] cursor-pointer'
                      )}
                    >
                      {piece && (
                        <ArtworkImage
                          src={piece.image_thumb_400}
                          fallbackSrc={piece.image_fallback}
                          alt=""
                          fallbackLabel={String((typeIdx ?? 0) + 1)}
                          dominantTone={piece.dominant_tone}
                          variant="card"
                          aspectClassName="h-full w-full"
                          className="rounded-[4px]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p role="status" aria-live="polite" className="text-xs font-medium text-[var(--color-ink-secondary)]">
              {messageKey ? t[messageKey] : t.museumKeyboard}
            </p>
            {mode === 'infinite' && (
              <button
                type="button"
                onClick={() => {
                  clear();
                  busyRef.current = false;
                  setProcessing(false);
                  setFinished(true);
                }}
                className="inline-flex min-h-11 items-center rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-4 text-xs font-medium text-[var(--color-ink)] hover:border-[var(--color-ink)] cursor-pointer"
              >
                {t.finishPractice}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default MuseoMatchGame;
