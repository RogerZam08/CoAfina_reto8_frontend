import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Check, Compass, RotateCcw } from 'lucide-react';
import { computeExplorerProfile, getExplorerQuizQuestions, type ExplorerProfileId } from '../../lib/explorer-game';
import { runViewTransition } from '../../lib/view-transition';
import { ArtworkImage } from './ui/ArtworkImage';
import type { ArtworkObject } from '../../lib/schema';
import { cn } from '../../lib/utils';
import { useLanguage } from '../context/LanguageContext';
import { COPY_GAMES, TEAM_GAMES } from '../../lib/copy-games';
import { localizedTitle } from '../../lib/i18n-data';

export function ExplorerProfileGame({ objects }: { objects: ArtworkObject[] }) {
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();
  const { lang } = useLanguage();
  const t = COPY_GAMES[lang].page;
  const quizQuestions = useMemo(() => getExplorerQuizQuestions(lang), [lang]);

  const [quizStep, setQuizStep] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<ExplorerProfileId[]>([]);

  const objectById = useMemo(() => {
    const map = new Map<string, ArtworkObject>();
    for (const o of objects) map.set(o.id, o);
    return map;
  }, [objects]);

  const quizDone = quizAnswers.length >= quizQuestions.length;
  const quizProfile = useMemo(
    () => (quizDone ? computeExplorerProfile(quizAnswers, objects, lang) : null),
    [quizDone, quizAnswers, objects, lang]
  );

  const chooseQuizOption = (profileId: ExplorerProfileId) => {
    const next = [...quizAnswers, profileId];
    setQuizAnswers(next);
    if (quizStep + 1 < quizQuestions.length) {
      setQuizStep(quizStep + 1);
    }
  };

  const resetQuiz = () => {
    setQuizStep(0);
    setQuizAnswers([]);
  };

  const question = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => { question.current?.focus(); }, [quizStep, quizDone]);

  if (quizQuestions.some(q => q.choices.some(choice => !objectById.has(choice.artworkId)))) {
    return <section id="perfil" tabIndex={-1} className="card-surface space-y-3 p-5">
      <h3 className="font-display text-2xl">{t.quizTitle}</h3>
      <p role="status">{TEAM_GAMES[lang].unavailable}</p>
      <Link to="#mas-juegos" className="inline-flex min-h-11 items-center underline">{TEAM_GAMES[lang].back}</Link>
    </section>;
  }
  return (
    <section
      id="perfil" tabIndex={-1}
      onKeyDown={e => {
        if (quizDone || e.repeat || e.ctrlKey || e.altKey || e.metaKey || !/^[1-3]$/.test(e.key)) return;
        e.preventDefault();
        chooseQuizOption(quizQuestions[quizStep].choices[Number(e.key) - 1].pointsTo);
      }}
      aria-labelledby="explorer-quiz-heading"
      data-testid="explorer-quiz-section"
      className="card-surface scroll-mt-24 p-4 sm:p-8 space-y-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--color-border)] pb-4">
        <div className="space-y-1">
          <p className="font-mono-label text-[var(--color-muted)]">
            [ {t.quizEyebrow} ]
          </p>
          <h2 id="explorer-quiz-heading" className="font-display text-3xl font-medium text-[var(--color-ink)]">
            {t.quizTitle}
          </h2>
        </div>
        {quizAnswers.length > 0 && (
          <button
            type="button"
            onClick={resetQuiz}
            className="inline-flex min-h-11 items-center gap-1.5 font-mono text-xs text-[var(--color-muted)] hover:text-[var(--color-ink)] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.quizReset}</span>
          </button>
        )}
      </div>

      {!quizDone ? (
        <motion.div key={quizStep} initial={prefersReduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
          <div className="flex items-center justify-between font-mono text-xs text-[var(--color-muted)]">
            <span>
              {t.questionCounter(quizStep + 1, quizQuestions.length)}
            </span>
            <div className="flex gap-1.5" aria-hidden="true">
              {quizQuestions.map((q, i) => (
                <span
                  key={q.id}
                  className={cn(
                    'flex size-5 items-center justify-center rounded-full border',
                    i < quizStep ? 'bg-[var(--color-ink)] text-[var(--color-canvas)]' : i === quizStep ? 'border-2 border-[var(--color-ink)]' : 'border-[var(--color-border-strong)]'
                  )}
                >{i < quizStep && <Check size={12} />}</span>
              ))}
            </div>
          </div>

          <h3 tabIndex={-1} ref={question} className="scroll-mt-24 font-display text-2xl font-medium text-[var(--color-ink)]">
            {quizQuestions[quizStep].prompt}
          </h3>

          <div className="grid gap-4 md:grid-cols-3">
            {quizQuestions[quizStep].choices.map((choice, i) => {
              const art = objectById.get(choice.artworkId);
              return (
                <motion.button
                  key={choice.id}
                  aria-keyshortcuts={String(i + 1)}
                  type="button"
                  data-testid="explorer-quiz-choice"
                  whileHover={prefersReduced ? undefined : { y: -3 }}
                  onClick={() => chooseQuizOption(choice.pointsTo)}
                  className="group card-surface grid grid-cols-[5rem_1fr] items-center overflow-hidden text-left md:block cursor-pointer hover:border-[var(--color-ink)]"
                >
                  {art && (
                    <ArtworkImage
                      src={`${import.meta.env.BASE_URL}src/assets/expedicion/${choice.artworkId}.webp`}
                      fullSrc={art.image_full}
                      fallbackSrc={art.image_thumb_400}
                      alt={localizedTitle(art, lang).text}
                      dominantTone={art.dominant_tone}
                      variant="card"
                      aspectClassName="aspect-square md:aspect-[4/3]"
                      imgClassName="object-contain motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.04]"
                    />
                  )}
                  <div className="p-4 space-y-1">
                    <p className="font-display text-lg font-medium text-[var(--color-ink)]">
                      <kbd aria-hidden="true" className="mr-2 font-mono text-xs">{i + 1}</kbd>{choice.label}
                    </p>
                    <p className="text-xs text-[var(--color-muted)]">{choice.caption}</p>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </motion.div>
      ) : (
        quizProfile && (
          <div
            data-testid="explorer-quiz-result"
            className="rounded-[12px] border border-[var(--color-ink)] bg-[var(--color-surface)] p-6 sm:p-8 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between"
          >
            <div className="space-y-2 max-w-2xl">
              <p className="font-mono-label text-[var(--color-accent)]">
                [ {quizProfile.badge} ]
              </p>
              <h3 tabIndex={-1} ref={question} className="scroll-mt-24 font-display text-3xl font-medium text-[var(--color-ink)] sm:text-4xl">
                {t.routeHeading(quizProfile.routeTitle, quizProfile.matchCount)}
              </h3>
              <p className="text-sm leading-relaxed text-[var(--color-ink-secondary)]">
                {t.profileMatch(quizAnswers.filter(id => id === quizProfile.id).length, quizQuestions.length)} {quizProfile.reason}
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <button
                type="button"
                onClick={() =>
                  runViewTransition(() => navigate(quizProfile.collectionUrl), 'forward')
                }
                className="btn-journey-accent inline-flex h-12 items-center gap-2 rounded-[8px] px-6 text-sm font-medium cursor-pointer"
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>{t.openRoute}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )
      )}
      <Link to="#mas-juegos" className="inline-flex min-h-11 items-center text-sm underline">{TEAM_GAMES[lang].back}</Link>
    </section>
  );
}
