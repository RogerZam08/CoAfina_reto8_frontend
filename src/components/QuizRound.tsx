import { motion, useReducedMotion } from 'motion/react';
import { Check, X } from 'lucide-react';
import type { ArtworkObject } from '../../lib/schema';
import { localizedTitle, translateObjectType } from '../../lib/i18n-data';
import { GEOCULTURA_COPY } from '../../lib/copy-games';
import { cn } from '../../lib/utils';
import { useLanguage } from '../context/LanguageContext';
import { ArtworkImage } from './ui/ArtworkImage';

const EASE_MAGIC = [0.33, 0, 0, 1] as const;

export function RoundTrack({ total, index, history, testId }: {
  total: number; index: number; history: readonly { correct: boolean }[]; testId?: string;
}) {
  const { lang } = useLanguage();
  const t = GEOCULTURA_COPY[lang];
  const hits = history.filter(entry => entry.correct).length;
  return (
    <>
      <span className="mt-1.5 flex justify-center gap-1" aria-hidden="true" data-testid={testId}>
        {Array.from({ length: total }, (_, i) => {
          const done = history[i];
          return (
            <span
              key={i}
              data-state={done ? (done.correct ? 'hit' : 'miss') : i === index ? 'current' : 'pending'}
              className={cn(
                'inline-flex h-3.5 w-3.5 items-center justify-center rounded-full border transition-colors duration-300',
                done?.correct && 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-canvas)]',
                done && !done.correct && 'border-[var(--color-terracotta)] bg-[var(--color-terracotta)] text-[var(--color-canvas)]',
                !done && i === index && 'border-2 border-[var(--color-ink)]',
                !done && i !== index && 'border-[var(--color-border-strong)]'
              )}
            >
              {done && (done.correct ? <Check className="h-2.5 w-2.5" strokeWidth={3} /> : <X className="h-2.5 w-2.5" strokeWidth={3} />)}
            </span>
          );
        })}
      </span>
      <span className="sr-only">{t.progressSr(hits, history.length - hits)}</span>
    </>
  );
}

export function QuizFrame({ artwork, outcome }: {
  artwork: ArtworkObject; outcome: 'correct' | 'wrong' | null;
}) {
  const { lang } = useLanguage();
  const t = GEOCULTURA_COPY[lang];
  const reduce = useReducedMotion();
  return (
    <motion.figure
      animate={
        reduce || !outcome
          ? { x: 0, scale: 1 }
          : outcome === 'correct'
            ? { scale: [1, 1.02, 1] }
            : { x: [0, -8, 8, -5, 5, 0] }
      }
      transition={{ duration: 0.42, ease: EASE_MAGIC }}
      className={cn(
        'relative rounded-[12px] border-2 bg-[var(--color-canvas)] p-2 sm:p-3 transition-[border-color,box-shadow] duration-300',
        outcome === 'correct' && 'border-[var(--color-ink)] shadow-[0_0_0_4px_rgba(20,20,19,0.10)]',
        outcome === 'wrong' && 'border-[var(--color-terracotta)] shadow-[0_0_0_4px_rgba(143,59,38,0.12)]',
        !outcome && 'border-[var(--color-border-strong)]'
      )}
    >
      <ArtworkImage
        key={artwork.id}
        priority
        src={artwork.image_thumb_400}
        fullSrc={artwork.image_full}
        fallbackSrc={artwork.image_fallback}
        alt={outcome ? localizedTitle(artwork, lang).text : t.imageAlt}
        fallbackLabel={translateObjectType(artwork.object_type, lang)}
        dominantTone={artwork.dominant_tone}
        variant="detail"
        aspectClassName="aspect-[4/3]"
        className="rounded-[8px]"
        imgClassName="object-contain"
      />
      <span className="absolute left-4 top-4 rounded-[5px] bg-[var(--color-ink)]/80 px-2.5 py-1 font-mono text-[10px] uppercase text-[var(--color-canvas)]">
        {t.clueType} · {translateObjectType(artwork.object_type, lang)}
      </span>
      {outcome && (
        <motion.span
          initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6, rotate: -12 }}
          animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1, rotate: -6 }}
          transition={{ duration: 0.36, ease: EASE_MAGIC }}
          aria-hidden="true"
          className={cn(
            'absolute right-4 top-4 inline-flex items-center gap-1 rounded-[6px] border-2 px-2.5 py-1 font-mono text-[11px] font-semibold uppercase',
            outcome === 'correct'
              ? 'border-[var(--color-ink)] bg-[var(--color-canvas)] text-[var(--color-ink)]'
              : 'border-[var(--color-terracotta)] bg-[var(--color-terracotta-soft)] text-[var(--color-terracotta)]'
          )}
        >
          {outcome === 'correct' ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
          {outcome === 'correct' ? t.hit : t.miss}
        </motion.span>
      )}
    </motion.figure>
  );
}

export function QuizOptions({ questionId, options, chosen, correct, label, onAnswer, testId }: {
  questionId: string; options: readonly string[]; chosen: string | null; correct: (value: string) => boolean;
  label: (value: string) => string; onAnswer: (value: string) => void; testId?: string;
}) {
  const { lang } = useLanguage();
  const t = GEOCULTURA_COPY[lang];
  const reduce = useReducedMotion();
  return (
    <div role="group" aria-labelledby={questionId} className="grid gap-2.5">
      {options.map((opt, i) => {
        const right = correct(opt);
        const picked = chosen === opt;
        const answered = chosen !== null;
        return (
          <motion.button
            key={opt}
            type="button"
            disabled={answered}
            onClick={() => onAnswer(opt)}
            aria-keyshortcuts={String(i + 1)}
            data-testid={testId}
            data-state={answered ? (right ? 'right' : picked ? 'wrong' : 'idle') : 'open'}
            initial={reduce ? false : { opacity: 0, x: 12 }}
            animate={
              reduce
                ? { opacity: 1 }
                : answered && picked && !right
                  ? { opacity: 1, x: [0, -10, 10, -7, 7, -3, 3, 0] }
                  : answered && picked && right
                    ? { opacity: 1, x: 0, scale: [1, 1.025, 1] }
                    : { opacity: 1, x: 0, scale: 1 }
            }
            transition={{ duration: 0.42, delay: answered ? 0 : 0.06 * i, ease: EASE_MAGIC }}
            className={cn(
              'pressable flex min-h-12 items-center justify-between gap-3 rounded-[8px] border px-4 py-3 text-left text-sm font-medium transition-colors cursor-pointer disabled:cursor-default',
              !answered &&
                'border-[var(--color-border-strong)] bg-[var(--color-canvas)] text-[var(--color-ink)] hover:border-[var(--color-ink)] hover:bg-[var(--color-surface)]',
              answered && right && 'border-[var(--color-ink)] border-2 bg-[var(--color-surface)] text-[var(--color-ink)]',
              answered && picked && !right &&
                'border-[var(--color-terracotta)] border-2 bg-[var(--color-terracotta-soft)] text-[var(--color-terracotta)]',
              answered && !picked && !right && 'border-[var(--color-border)] bg-[var(--color-canvas)] text-[var(--color-muted)]'
            )}
          >
            <span className="flex items-center gap-3">
              <kbd className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[5px] border border-current/40 font-mono text-[11px] font-medium opacity-70" aria-hidden="true">
                {i + 1}
              </kbd>
              <span>{label(opt)}</span>
            </span>
            {answered && right && (
              <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] uppercase">
                <Check className="h-4 w-4" aria-hidden="true" />
                {t.rightAnswer}
              </span>
            )}
            {answered && picked && !right && (
              <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] uppercase">
                <X className="h-4 w-4" aria-hidden="true" />
                {t.yourAnswer}
              </span>
            )}
          </motion.button>
        );
      })}
    </div>
  );
}
