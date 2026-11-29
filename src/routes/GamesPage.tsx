import { TeamGames } from '../components/TeamGames';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Compass, RotateCcw, Search, Sparkles } from 'lucide-react';
import { useCollection } from '../context/CollectionContext';
import { answerFromCollectionData } from '../../lib/collection';
import { computeExplorerProfile, getExplorerQuizQuestions, type ExplorerProfileId } from '../../lib/explorer-game';
import { runViewTransition } from '../../lib/view-transition';
import { ArtworkImage } from '../components/ui/ArtworkImage';
import { GeoCulturaGame } from '../components/GeoCulturaGame';
import type { ArtworkObject } from '../../lib/schema';
import { cn } from '../../lib/utils';
import { useLanguage } from '../context/LanguageContext';
import { COPY_GAMES } from '../../lib/copy-games';
import { localizedTitle } from '../../lib/i18n-data';

export function GamesPage() {
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();
  const { objects, loading } = useCollection();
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

  // =========================================================================
  // SECONDARY: Honest Data-Grounded Guide
  // =========================================================================
  const [guideQuestion, setGuideQuestion] = useState('');
  const [guideAsked, setGuideAsked] = useState('Valdivia');
  const guideReply = useMemo(
    () => answerFromCollectionData(guideAsked, objects, lang),
    [guideAsked, objects, lang]
  );

  const handleGuideSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setGuideAsked(guideQuestion);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-14">
      <GeoCulturaGame objects={objects} loading={loading} />
      <TeamGames objects={objects} />
      <section
        id="perfil"
        aria-labelledby="explorer-quiz-heading"
        data-testid="explorer-quiz-section"
        className="card-surface p-6 sm:p-8 space-y-6"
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
              className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--color-muted)] hover:text-[var(--color-ink)] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.quizReset}</span>
            </button>
          )}
        </div>

        {!quizDone ? (
          <div className="space-y-5">
            <div className="flex items-center justify-between font-mono text-xs text-[var(--color-muted)]">
              <span>
                {t.questionCounter(quizStep + 1, quizQuestions.length)}
              </span>
              <div className="flex gap-1.5">
                {quizQuestions.map((q, i) => (
                  <span
                    key={q.id}
                    className={cn(
                      'h-1.5 w-8 rounded-full',
                      i <= quizStep ? 'bg-[var(--color-ink)]' : 'bg-[var(--color-border)]'
                    )}
                  />
                ))}
              </div>
            </div>

            <h3 className="font-display text-2xl font-medium text-[var(--color-ink)]">
              {quizQuestions[quizStep].prompt}
            </h3>

            <div className="grid gap-4 md:grid-cols-3">
              {quizQuestions[quizStep].choices.map((choice) => {
                const art = objectById.get(choice.artworkId);
                return (
                  <motion.button
                    key={choice.id}
                    type="button"
                    data-testid="explorer-quiz-choice"
                    whileHover={prefersReduced ? undefined : { y: -3 }}
                    onClick={() => chooseQuizOption(choice.pointsTo)}
                    className="group card-surface overflow-hidden text-left cursor-pointer hover:border-[var(--color-ink)]"
                  >
                    {art && (
                      <ArtworkImage
                        src={art.image_thumb_400}
                        fullSrc={art.image_full}
                        fallbackSrc={art.image_fallback}
                        alt={localizedTitle(art, lang).text}
                        dominantTone={art.dominant_tone}
                        variant="card"
                        aspectClassName="aspect-[4/3]"
                        imgClassName="transition-transform duration-500 group-hover:scale-[1.04]"
                      />
                    )}
                    <div className="p-4 space-y-1">
                      <p className="font-display text-lg font-medium text-[var(--color-ink)]">
                        {choice.label}
                      </p>
                      <p className="text-xs text-[var(--color-muted)]">{choice.caption}</p>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </div>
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
                <h3 className="font-display text-3xl font-medium text-[var(--color-ink)] sm:text-4xl">
                  {t.routeHeading(quizProfile.routeTitle, quizProfile.matchCount)}
                </h3>
                <p className="text-sm leading-relaxed text-[var(--color-ink-secondary)]">
                  {quizProfile.reason}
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
      </section>

      {/* =====================================================================
          SECONDARY: HONEST DATA-GROUNDED GUIDE
         ===================================================================== */}
      <section aria-labelledby="data-guide-heading" className="card-surface p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[var(--color-muted)]" aria-hidden="true" />
          <p className="font-mono-label text-[10px] text-[var(--color-muted)]">
            [ {t.guideEyebrow} ]
          </p>
        </div>
        <h2 id="data-guide-heading" className="font-display text-2xl font-medium text-[var(--color-ink)]">
          {t.guideTitle}
        </h2>
        <p className="text-xs text-[var(--color-muted)]">
          {t.guideIntro(objects.length > 0 ? objects.length : '19')}
        </p>

        <form onSubmit={handleGuideSubmit} className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={guideQuestion}
              onChange={(e) => setGuideQuestion(e.target.value)}
              placeholder={t.guidePlaceholder}
              aria-label={t.guideAria}
              className="h-10 w-full rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] pl-9 pr-3 text-sm text-[var(--color-ink)] focus:outline-none focus:border-[var(--color-ink)]"
            />
          </div>
          <button
            type="submit"
            className="pressable h-10 rounded-[7px] bg-[var(--color-ink)] px-5 text-xs font-medium text-[var(--color-canvas)] cursor-pointer"
          >
            {t.guideSubmit}
          </button>
        </form>

        <div className="rounded-[8px] border border-[var(--color-border)] bg-[var(--color-canvas)] p-4 text-xs leading-relaxed whitespace-pre-line text-[var(--color-ink-secondary)]">
          {guideReply.answer}
        </div>
      </section>
    </div>
  );
}
