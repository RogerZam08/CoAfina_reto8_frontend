import { useEffect, useMemo, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { Check } from 'lucide-react';
import type { ArtworkObject } from '../../../lib/schema';
import type { AppLang } from '../../../lib/i18n';
import {
  MATCH_PIECE_COUNTS,
  MATCH_PIECE_ROUNDS,
  applyMatchPieceMissPenalty,
  buildMatchPieceRound,
  collectNamedVisualPieces,
  scoreMatchPieceHit,
  type VisualDifficulty,
} from '../../../lib/visual-games';
import { VISUAL_GAMES_COPY } from '../../../lib/copy-games';
import { localizedTitle, translateCulture } from '../../../lib/i18n-data';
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

export function MatchPieceGame({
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
  const availableCount = useMemo(() => collectNamedVisualPieces(objects, lang).length, [objects, lang]);
  const [level, setLevel] = useState<VisualDifficulty | null>(null);
  const [round, setRound] = useState(1);
  const [artworks, setArtworks] = useState<ArtworkObject[]>([]);
  const [nameChoices, setNameChoices] = useState<ArtworkObject[]>([]);
  const [selectedImageId, setSelectedImageId] = useState<string | null>(null);
  const [selectedNameId, setSelectedNameId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  const [wrong, setWrong] = useState(false);
  const [finished, setFinished] = useState(false);
  const [generation, setGeneration] = useState(0);
  const { clear, schedule } = useTimeoutQueue();

  const roundDone = artworks.length > 0 && matchedIds.length === artworks.length;
  const seconds = useGameTimer(Boolean(level) && !roundDone && !finished, generation);

  useEffect(() => {
    clear();
    setWrong(false);
    setSelectedImageId(null);
    setSelectedNameId(null);
  }, [lang, clear]);

  const startRound = (nextRound: number, difficulty: VisualDifficulty) => {
    clear();
    const { artworks: picks, nameChoices: choices } = buildMatchPieceRound(
      objects,
      MATCH_PIECE_COUNTS[difficulty],
      lang
    );
    setArtworks(picks);
    setNameChoices(choices);
    setRound(nextRound);
    setMatchedIds([]);
    setSelectedImageId(null);
    setSelectedNameId(null);
    setWrong(false);
  };

  const start = (difficulty: VisualDifficulty) => {
    setLevel(difficulty);
    setScore(0);
    setFinished(false);
    setGeneration((n) => n + 1);
    startRound(1, difficulty);
  };

  const evaluatePair = (imageId: string | null, nameId: string | null) => {
    if (!imageId || !nameId) return;
    if (imageId === nameId) {
      setMatchedIds((ids) => [...ids, imageId]);
      setScore((n) => scoreMatchPieceHit(n));
      setSelectedImageId(null);
      setSelectedNameId(null);
    } else {
      setWrong(true);
      setScore((n) => applyMatchPieceMissPenalty(n));
      schedule(() => {
        setWrong(false);
        setSelectedImageId(null);
        setSelectedNameId(null);
      }, prefersReduced ? 400 : 750);
    }
  };

  if (!level) {
    return (
      <VisualGameDifficultyPicker
        lang={lang}
        title={t.matchPiece.title}
        intro={t.matchPiece.intro}
        counts={MATCH_PIECE_COUNTS}
        unitLabel={t.piecesUnit}
        availableCount={availableCount}
        onSelect={start}
        onBack={onBack}
      />
    );
  }

  return (
    <div className="card-surface space-y-5 p-4 sm:p-6" data-testid="visual-game-match-piece">
      <GameStatsHeader
        lang={lang}
        title={t.matchPiece.title}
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
          { label: t.stats.round, value: `${round} / ${MATCH_PIECE_ROUNDS}`, name: 'round' },
          { label: t.stats.difficulty, value: t.difficulties[level] },
          { label: t.stats.time, value: formatClock(seconds), name: 'time' },
          { label: t.stats.score, value: score, name: 'score' },
        ]}
      />

      {finished ? (
        <VisualGameResultCard
          lang={lang}
          title={t.matchWinTitle}
          text={t.matchWinText}
          score={score}
          seconds={seconds}
          onPlayAgain={() => start(level)}
          onChangeLevel={() => {
            clear();
            setLevel(null);
          }}
        />
      ) : roundDone ? (
        <div
          role="status"
          className="rounded-[12px] border border-[var(--color-border-strong)] bg-[var(--color-surface)]/45 p-6 text-center space-y-3"
        >
          <Check className="mx-auto h-9 w-9 text-[var(--color-accent)]" aria-hidden="true" />
          <h4 className="font-display text-2xl font-medium text-[var(--color-ink)]">
            {t.matchRoundDone(round)}
          </h4>
          <p className="text-sm text-[var(--color-ink-secondary)]">{t.matchRoundDoneText}</p>
          <button
            type="button"
            onClick={() => (round === MATCH_PIECE_ROUNDS ? setFinished(true) : startRound(round + 1, level))}
            className="btn-journey-accent inline-flex min-h-11 items-center rounded-[8px] px-5 text-sm font-medium cursor-pointer"
          >
            {round === MATCH_PIECE_ROUNDS ? t.matchViewResults : t.matchNextRound}
          </button>
        </div>
      ) : (
        <>
          <p className="text-sm text-[var(--color-ink-secondary)]">{t.matchHelp}</p>
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-2.5">
              <h4 className="font-mono-label text-[var(--color-muted)]">{t.imageColumn}</h4>
              <div className="grid grid-cols-2 gap-3">
                {artworks.map((piece, idx) => {
                  const done = matchedIds.includes(piece.id);
                  const selected = selectedImageId === piece.id;
                  const letter = String.fromCharCode(65 + idx);
                  return (
                    <button
                      key={piece.id}
                      type="button"
                      data-image-id={piece.id}
                      aria-label={t.matchImage(letter)}
                      aria-pressed={selected}
                      disabled={done || wrong}
                      onClick={() => {
                        setSelectedImageId(piece.id);
                        evaluatePair(piece.id, selectedNameId);
                      }}
                      className={cn(
                        'relative overflow-hidden rounded-[10px] border p-1.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)]',
                        done
                          ? 'border-[var(--color-ink)] bg-[var(--color-surface)] opacity-60'
                          : wrong && selected
                            ? 'border-[var(--color-terracotta)] bg-[var(--color-terracotta-soft)]'
                            : selected
                              ? 'border-[var(--color-accent)] ring-2 ring-[var(--color-accent)]/30'
                              : 'border-[var(--color-border-strong)] bg-[var(--color-canvas)] hover:border-[var(--color-ink)] cursor-pointer'
                      )}
                    >
                      <ArtworkImage
                        src={piece.image_thumb_400}
                        fallbackSrc={piece.image_fallback}
                        alt=""
                        fallbackLabel={t.matchImage(letter)}
                        dominantTone={piece.dominant_tone}
                        variant="card"
                        aspectClassName="aspect-[4/3]"
                        className="rounded-[6px]"
                      />
                      <span className="mt-1 inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[var(--color-ink)]">
                        <span>{letter}</span>
                        {done && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5">
              <h4 className="font-mono-label text-[var(--color-muted)]">{t.namesColumn}</h4>
              <div className="space-y-2">
                {nameChoices.map((piece) => {
                  const done = matchedIds.includes(piece.id);
                  const selected = selectedNameId === piece.id;
                  const title = localizedTitle(piece, lang).text;
                  return (
                    <button
                      key={piece.id}
                      type="button"
                      data-name-id={piece.id}
                      aria-pressed={selected}
                      disabled={done || wrong}
                      onClick={() => {
                        setSelectedNameId(piece.id);
                        evaluatePair(selectedImageId, piece.id);
                      }}
                      className={cn(
                        'flex min-h-12 w-full items-center justify-between gap-3 rounded-[9px] border px-3.5 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-accent)]',
                        done
                          ? 'border-[var(--color-ink)] bg-[var(--color-surface)] opacity-60'
                          : wrong && selected
                            ? 'border-[var(--color-terracotta)] bg-[var(--color-terracotta-soft)]'
                            : selected
                              ? 'border-[var(--color-accent)] bg-[var(--color-accent-soft)]/50'
                              : 'border-[var(--color-border-strong)] bg-[var(--color-canvas)] hover:border-[var(--color-ink)] cursor-pointer'
                      )}
                    >
                      <span className="min-w-0">
                        <span className="block font-display text-base font-medium leading-snug text-[var(--color-ink)]">
                          {title}
                        </span>
                        <span className="block font-mono text-[11px] text-[var(--color-ink-secondary)]">
                          {translateCulture(piece.culture, lang)}
                        </span>
                      </span>
                      {done && <Check className="h-4 w-4 shrink-0 text-[var(--color-ink)]" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <p
            role="status"
            aria-live="polite"
            className={cn(
              'text-xs font-medium',
              wrong ? 'text-[var(--color-terracotta)]' : 'text-[var(--color-ink-secondary)]'
            )}
          >
            {wrong ? t.matchMiss : t.memoryProgress(matchedIds.length, artworks.length)}
          </p>
        </>
      )}
    </div>
  );
}

export default MatchPieceGame;
