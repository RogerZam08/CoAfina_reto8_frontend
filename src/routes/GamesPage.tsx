import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Check,
  Compass,
  Play,
  RotateCcw,
  Trophy,
  X,
} from 'lucide-react';
import { useCollection } from '../context/CollectionContext';
import { useLanguage } from '../context/LanguageContext';
import { CuratorialGuide } from '../components/ui/CuratorialGuide';
import { GeoCulturaPanel } from '../components/games/GeoCulturaPanel';
import { usePassport } from '../components/Passport';
import {
  buildQuizQuestions,
  evaluateQuizChoice,
  QUIZ_ROUND_TOTAL,
  type QuizMode,
} from '../../lib/quiz-games';
import { translateRegionLabel } from '../../lib/i18n';
import {
  CHALLENGE_RULES,
  EXPLORER_QUIZ_QUESTIONS,
  computeExplorerProfile,
  createInitialChallengeState,
  evaluateChallengeRound,
  expireGraceWindow,
  getChallengeRating,
  stepRollingScore,
  type ExplorerProfileId,
  type JourneyChallengeState,
  type RoundEvaluation,
} from '../../lib/explorer-game';
import { runViewTransition } from '../../lib/view-transition';
import { ArtworkImage } from '../components/ui/ArtworkImage';
import { isMacroRegion, type ArtworkObject, type MuseumId, type RegionName } from '../../lib/schema';
import { cn } from '../../lib/utils';
import {
  GUARDIAN_DURATION_SEC,
  GUARDIAN_MAX_LOST,
  GUARDIAN_PISTA_COST,
  createGuardianInitialState,
  dropGuardianPistaOnFigure,
  getGuardianRating,
  tickGuardianState,
  type GuardianGameState,
} from '../../lib/guardian-game';
import { CrowdFigureGlyph } from '../components/CrowdFigureGlyph';
import {
  AMERICAS_LAND_PATHS,
  buildOriginToMuseumArc,
  computeObjectPins,
  evaluateArcPoint,
  MAP_VIEWBOX,
  MUSEUM_DESTINATIONS,
  REGION_CONFIGS,
} from './map-data';

const PLAYABLE_REGIONS: readonly RegionName[] = ['Mesoamérica', 'Andes', 'Caribe'];
const PLAYABLE_MUSEUMS: readonly { id: MuseumId; label: string; city: string }[] = [
  { id: 'rietberg', label: 'Museum Rietberg', city: 'Zúrich, Suiza' },
  { id: 'cleveland', label: 'Cleveland Museum of Art', city: 'Cleveland, EE. UU.' },
  { id: 'birmingham', label: 'Birmingham Museum of Art', city: 'Birmingham, EE. UU.' },
  { id: 'mchap', label: 'Museo Chileno de Arte Precolombino', city: 'Santiago, Chile' },
];

const CURATED_ROUND_IDS = [
  'cleveland-1962-32',
  'rietberg-2025-614',
  'cleveland-1995-244',
  'rietberg-2025-1172',
  'cleveland-1954-588',
  'rietberg-2025-497',
] as const;

const RATING_LADDER = [
  { label: 'BUEN RASTRO', min: 500 },
  { label: 'GRAN RASTRO', min: 1000 },
  { label: 'EXPEDICIÓN PERFECTA', min: 1600 },
] as const;

/**
 * Expedición y Retos (v6):
 *  - Reto 00 (Fix 5): Guardián de la colección rebuilt on the real Americas coastline
 *    with 3 visual rules + live 19-gap checklist, direct click/Enter drops (no dotted circle),
 *    15s interactive first-drop tutorial, oversized drawn museum vitrines, and integer lost counter.
 *  - Reto 01 (Fix 11): "¿De dónde viene? ¿Dónde está hoy?" with shutter-wave round swap,
 *    inline mini-map origin->museum arc on reveal, 120ms wrong shake + 2s draining grace bar,
 *    and animated rating ladder.
 *  - Reto 02: Perfil de explorador (3 visual questions -> tailored Collection route).
 *  - Secondary: Honest data-grounded Guide.
 */
export function GamesPage() {
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();
  const { objects } = useCollection();
  const { lang, tr } = useLanguage();
  const { recordObject } = usePassport();

  type ArchiveTab = QuizMode | 'geocultura';
  const [activeArchiveTab, setActiveArchiveTab] = useState<ArchiveTab>('guess-culture');
  const [quizMode, setQuizMode] = useState<QuizMode>('guess-culture');
  const [quizSeed, setQuizSeed] = useState(1);
  const [quizRoundIdx, setQuizRoundIdx] = useState(0);
  const [quizSelectedOption, setQuizSelectedOption] = useState<string | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizStreak, setQuizStreak] = useState(0);
  const [quizBestStreak, setQuizBestStreak] = useState(0);
  const [quizCorrectCount, setQuizCorrectCount] = useState(0);
  const [archiveQuizDone, setArchiveQuizDone] = useState(false);

  const archiveQuizQuestions = useMemo(
    () => buildQuizQuestions(objects, quizMode, QUIZ_ROUND_TOTAL, quizSeed),
    [objects, quizMode, quizSeed]
  );
  const currentArchiveQuestion = archiveQuizQuestions[quizRoundIdx] ?? null;

  const resetArchiveQuiz = (nextMode: QuizMode = quizMode, bumpSeed = false) => {
    setActiveArchiveTab(nextMode);
    setQuizMode(nextMode);
    if (bumpSeed) setQuizSeed((s) => s + 1);
    setQuizRoundIdx(0);
    setQuizSelectedOption(null);
    setQuizScore(0);
    setQuizStreak(0);
    setQuizBestStreak(0);
    setQuizCorrectCount(0);
    setArchiveQuizDone(false);
  };

  const handleArchiveQuizOption = (option: string) => {
    if (!currentArchiveQuestion || quizSelectedOption !== null || archiveQuizDone) return;
    const evalRes = evaluateQuizChoice(
      option,
      currentArchiveQuestion.correctAnswer,
      quizStreak,
      quizScore
    );
    setQuizSelectedOption(option);
    setQuizStreak(evalRes.nextStreak);
    setQuizScore(evalRes.nextScore);
    setQuizBestStreak((b) => Math.max(b, evalRes.nextStreak));
    if (evalRes.isCorrect) {
      setQuizCorrectCount((c) => c + 1);
      const reg = currentArchiveQuestion.artwork.region;
      recordObject(
        currentArchiveQuestion.artwork.id,
        isMacroRegion(reg) && reg !== 'Amazonía' ? reg : undefined
      );
    }
  };

  const advanceArchiveQuiz = () => {
    if (quizRoundIdx + 1 >= archiveQuizQuestions.length) {
      setArchiveQuizDone(true);
    } else {
      setQuizRoundIdx((i) => i + 1);
      setQuizSelectedOption(null);
    }
  };

  const pins = useMemo(() => computeObjectPins(objects), [objects]);
  const pinById = useMemo(() => new Map(pins.map((p) => [p.artwork.id, p])), [pins]);
  const valdiviaPreview = useMemo(
    () => objects.find((o) => o.id === 'rietberg-2025-614') ?? objects[0] ?? null,
    [objects]
  );

  // =========================================================================
  // FIX 5 (v6): "GUARDIÁN DE LA COLECCIÓN" — Rebuilt on Real Americas Map
  // =========================================================================
  const [guardian, setGuardian] = useState<GuardianGameState>(() =>
    createGuardianInitialState(objects, 'rules', { tutorial: true })
  );
  const [guardianScoreDisplay, setGuardianScoreDisplay] = useState(0);

  useEffect(() => {
    if (guardian.phase === 'rules' && guardian.figures.length === 0 && objects.length > 0) {
      setGuardian(createGuardianInitialState(objects, 'rules', { tutorial: true }));
    }
  }, [objects, guardian.phase, guardian.figures.length]);

  // 100ms simulation tick (automatically paused while `guardian.tutorialActive === true`)
  useEffect(() => {
    if (guardian.phase !== 'playing') return;
    const interval = window.setInterval(() => {
      setGuardian((prev) => tickGuardianState(prev, 0.1));
    }, 100);
    return () => window.clearInterval(interval);
  }, [guardian.phase]);

  // Rolling score animation for Guardián
  useEffect(() => {
    if (guardianScoreDisplay === guardian.score) return;
    if (prefersReduced) {
      setGuardianScoreDisplay(guardian.score);
      return;
    }
    let raf = 0;
    const tick = () => {
      setGuardianScoreDisplay((prev) => {
        const next = stepRollingScore(prev, guardian.score);
        if (next !== guardian.score) raf = requestAnimationFrame(tick);
        return next;
      });
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [guardian.score, guardianScoreDisplay, prefersReduced]);

  const startGuardianGame = () => {
    setGuardian(createGuardianInitialState(objects, 'playing', { tutorial: true }));
    setGuardianScoreDisplay(0);
  };

  const handleGuardianFigureDrop = (figureId: string) => {
    setGuardian((prev) => dropGuardianPistaOnFigure(prev, figureId).nextState);
  };

  // Compute live Americas map coordinates for each Guardian figure along its real origin -> museum arc
  const guardianPositionedFigures = useMemo(() => {
    return guardian.figures.map((fig) => {
      const pin = pinById.get(fig.objectId);
      const from: [number, number] = pin
        ? [pin.x, pin.y]
        : REGION_CONFIGS[fig.region].arcOrigin;
      const dest = MUSEUM_DESTINATIONS[fig.museumId];
      const lift = fig.museumId === 'cleveland' ? 88 : fig.museumId === 'birmingham' ? 72 : 56;
      const arcD = buildOriginToMuseumArc(from, [dest.x, dest.y], lift);
      const [x, y] = evaluateArcPoint(from, [dest.x, dest.y], lift, fig.routeProgress);
      return {
        fig,
        from,
        dest: [dest.x, dest.y] as [number, number],
        arcD,
        x,
        y,
        leftPct: (x / MAP_VIEWBOX.width) * 100,
        topPct: (y / MAP_VIEWBOX.height) * 100,
      };
    });
  }, [guardian.figures, pinById]);

  const activePopFigure = useMemo(() => {
    if (!guardian.lastPop) return null;
    return guardianPositionedFigures.find((p) => p.fig.id === guardian.lastPop?.figureId) ?? null;
  }, [guardian.lastPop, guardianPositionedFigures]);

  // =========================================================================
  // RETO 01 (Fix 11): "¿De dónde viene? ¿Dónde está hoy?"
  // =========================================================================
  const [challengePhase, setChallengePhase] = useState<'rules' | 'playing' | 'completed'>('rules');
  const [challengeState, setChallengeState] = useState<JourneyChallengeState>(() =>
    createInitialChallengeState()
  );
  const [displayedScore, setDisplayedScore] = useState(0);
  const [roundIdx, setRoundIdx] = useState(0);
  const [guessRegion, setGuessRegion] = useState<RegionName | null>(null);
  const [guessMuseum, setGuessMuseum] = useState<MuseumId | null>(null);
  const [lastEval, setLastEval] = useState<RoundEvaluation | null>(null);
  const [graceBanner, setGraceBanner] = useState<'none' | 'active' | 'lost'>('none');
  const [shakeSeq, setShakeSeq] = useState(0);
  const graceTimerRef = useRef<number | null>(null);

  const challengeDeck: ArtworkObject[] = useMemo(() => {
    const picked = CURATED_ROUND_IDS.map((id) => objects.find((o) => o.id === id)).filter(
      (o): o is ArtworkObject => Boolean(o)
    );
    const birminghamPiece = objects.find((o) => o.museum.id === 'birmingham');
    if (birminghamPiece && picked.length >= CHALLENGE_RULES.totalRounds) {
      return [...picked.slice(0, CHALLENGE_RULES.totalRounds - 1), birminghamPiece];
    }
    return picked.length >= CHALLENGE_RULES.totalRounds
      ? picked
      : objects
          .filter((o) => isMacroRegion(o.region) && o.region !== 'Amazonía')
          .slice(0, CHALLENGE_RULES.totalRounds);
  }, [objects]);

  const currentCard = challengeDeck[roundIdx] ?? challengeDeck[0];

  const currentCardMiniArc = useMemo(() => {
    if (!currentCard) return null;
    const pin = pinById.get(currentCard.id);
    const from: [number, number] = pin
      ? [pin.x, pin.y]
      : isMacroRegion(currentCard.region)
        ? REGION_CONFIGS[currentCard.region].arcOrigin
        : REGION_CONFIGS.Mesoamérica.arcOrigin;
    const dest = MUSEUM_DESTINATIONS[currentCard.museum.id];
    const lift =
      currentCard.museum.id === 'cleveland'
        ? 88
        : currentCard.museum.id === 'birmingham'
          ? 72
          : 56;
    return {
      from,
      to: [dest.x, dest.y] as [number, number],
      d: buildOriginToMuseumArc(from, [dest.x, dest.y], lift),
      destLabel: dest.city,
    };
  }, [currentCard, pinById]);

  useEffect(() => {
    if (displayedScore === challengeState.score) return;
    if (prefersReduced) {
      setDisplayedScore(challengeState.score);
      return;
    }
    let raf = 0;
    const tick = () => {
      setDisplayedScore((prev) => {
        const next = stepRollingScore(prev, challengeState.score);
        if (next !== challengeState.score) {
          raf = requestAnimationFrame(tick);
        }
        return next;
      });
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [challengeState.score, displayedScore, prefersReduced]);

  useEffect(() => {
    return () => {
      if (graceTimerRef.current) window.clearTimeout(graceTimerRef.current);
    };
  }, []);

  const startChallenge = () => {
    if (graceTimerRef.current) window.clearTimeout(graceTimerRef.current);
    setChallengeState(createInitialChallengeState());
    setDisplayedScore(0);
    setRoundIdx(0);
    setGuessRegion(null);
    setGuessMuseum(null);
    setLastEval(null);
    setGraceBanner('none');
    setChallengePhase('playing');
  };

  const submitRound = () => {
    if (!currentCard || !guessRegion || !guessMuseum || lastEval) return;
    if (graceTimerRef.current) window.clearTimeout(graceTimerRef.current);

    const evaluation = evaluateChallengeRound(
      challengeState,
      currentCard,
      guessRegion,
      guessMuseum
    );
    setChallengeState(evaluation.nextState);
    setLastEval(evaluation);

    if (!evaluation.originCorrect || !evaluation.museumCorrect) {
      setShakeSeq((s) => s + 1);
    }

    if (evaluation.nextState.graceActive) {
      setGraceBanner('active');
      graceTimerRef.current = window.setTimeout(() => {
        setChallengeState((prev) => expireGraceWindow(prev));
        setGraceBanner('lost');
      }, CHALLENGE_RULES.graceDurationMs);
    } else if (evaluation.nextState.lastOutcome === 'lost') {
      setGraceBanner('lost');
    } else {
      setGraceBanner('none');
    }
  };

  const advanceRound = () => {
    if (graceTimerRef.current) window.clearTimeout(graceTimerRef.current);
    setLastEval(null);
    setGuessRegion(null);
    setGuessMuseum(null);
    setGraceBanner('none');
    if (roundIdx + 1 >= challengeDeck.length) {
      setChallengePhase('completed');
    } else {
      setRoundIdx((i) => i + 1);
    }
  };

  // =========================================================================
  // RETO 02: "¿Cuál es tu perfil de explorador?"
  // =========================================================================
  const [quizStep, setQuizStep] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<ExplorerProfileId[]>([]);

  const objectById = useMemo(() => {
    const map = new Map<string, ArtworkObject>();
    for (const o of objects) map.set(o.id, o);
    return map;
  }, [objects]);

  const quizDone = quizAnswers.length >= EXPLORER_QUIZ_QUESTIONS.length;
  const quizProfile = useMemo(
    () => (quizDone ? computeExplorerProfile(quizAnswers, objects) : null),
    [quizDone, quizAnswers, objects]
  );

  const chooseQuizOption = (profileId: ExplorerProfileId) => {
    const next = [...quizAnswers, profileId];
    setQuizAnswers(next);
    if (quizStep + 1 < EXPLORER_QUIZ_QUESTIONS.length) {
      setQuizStep(quizStep + 1);
    }
  };

  const resetQuiz = () => {
    setQuizStep(0);
    setQuizAnswers([]);
  };

  const finalRating = getChallengeRating(challengeState.score);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-14">
      <header className="border-b border-[var(--color-border)] pb-6 space-y-2">
        <p className="font-mono-label text-[var(--color-muted)]">
          [ {tr.games.eyebrow} · {objects.length} ]
        </p>
        <h1 className="font-display heading-chapter font-medium leading-[1.02] text-[var(--color-ink)]">
          {tr.games.title}
        </h1>
        <p className="max-w-2xl text-sm text-[var(--color-muted)] sm:text-base">
          {tr.games.subtitle}
        </p>
      </header>

      {/* =====================================================================
          FIX 5 (v6): "GUARDIÁN DE LA COLECCIÓN" — REBUILT ON REAL AMERICAS MAP
         ===================================================================== */}
      <section
        id="guardian"
        aria-labelledby="guardian-heading"
        data-testid="guardian-game-section"
        className="rounded-[14px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] text-[var(--color-ink)] overflow-hidden shadow-[var(--shadow-card)]"
      >
        {/* Top HUD Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--color-border)] bg-[var(--color-surface)] px-5 py-4 sm:px-7">
          <div>
            <p className="font-mono-label text-[var(--color-accent)]">
              [ RETO 00 · MINI-JUEGO 90 S · MAPA REAL DE LAS AMÉRICAS ]
            </p>
            <h2 id="guardian-heading" className="mt-1 font-display text-2xl font-medium sm:text-3xl">
              Guardián de la colección
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4 font-mono text-xs">
            <div className="text-right">
              <p className="text-[10px] text-[var(--color-muted)]">RESCATADAS</p>
              <p data-testid="guardian-resolved-count" className="text-lg font-semibold tabular-nums">
                {guardian.resolvedCount}/{guardian.targetCount}
              </p>
            </div>
            <div className="h-7 w-px bg-[var(--color-border-strong)]" aria-hidden="true" />
            <div className="text-right">
              <p className="text-[10px] text-[var(--color-muted)]">TIEMPO</p>
              <p data-testid="guardian-timer" className="text-lg font-semibold tabular-nums">
                {Math.ceil(guardian.timeRemaining)} s
              </p>
            </div>
            <div className="h-7 w-px bg-[var(--color-border-strong)]" aria-hidden="true" />
            <div className="text-right">
              <p className="text-[10px] text-[var(--color-muted)]">PUNTOS (×{guardian.combo})</p>
              <p data-testid="guardian-score" className="text-xl font-semibold tabular-nums text-[var(--color-accent)]">
                {guardianScoreDisplay.toLocaleString('es-MX')}
              </p>
            </div>
          </div>
        </div>

        {/* STATE A: VISUAL 3-STEP RULES + LIVE 19-GAP CHECKLIST */}
        {guardian.phase === 'rules' && (
          <div data-testid="guardian-rules" className="p-5 sm:p-7 grid gap-6 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-7 space-y-5">
              <p className="text-sm leading-relaxed text-[var(--color-ink-secondary)] sm:text-base">
                {guardian.targetCount} piezas representativas caminan sobre la costa de las Américas desde su región de origen hacia <strong className="text-[var(--color-ink)]">Museum Rietberg</strong>, <strong className="text-[var(--color-ink)]">Cleveland Museum of Art</strong>, <strong className="text-[var(--color-ink)]">Birmingham Museum of Art</strong> y <strong className="text-[var(--color-ink)]">Museo Chileno de Arte Precolombino</strong>. Rescata cada dato incompleto antes de que llegue al museo sin su ficha.
              </p>

              {/* 3 Numbered Visual Rule Steps */}
              <ol className="space-y-3">
                <li className="flex items-start gap-3.5 rounded-[10px] border border-[var(--color-border)] bg-[var(--color-canvas)] p-3.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--color-ink)] font-mono text-xs font-semibold text-[var(--color-canvas)]">
                    1
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-base font-medium text-[var(--color-ink)]">
                      Cada figurita guarda un dato incompleto
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--color-muted)]">
                      Amarilla = brecha de fecha o QID · Roja = atribución con «(?)» o galería comercial (avanza más rápido).
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
                    <CrowdFigureGlyph motif="valdivia" state="yellow" size={32} />
                    <CrowdFigureGlyph motif="maya" state="red" size={32} />
                  </div>
                </li>

                <li className="flex items-start gap-3.5 rounded-[10px] border border-[var(--color-border)] bg-[var(--color-canvas)] p-3.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--color-ink)] font-mono text-xs font-semibold text-[var(--color-canvas)]">
                    2
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-base font-medium text-[var(--color-ink)]">
                      Haz clic en una figurita para soltarle su Pista verificada
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--color-muted)]">
                      Sin círculos de puntería: clic directo (o Tab + Enter) gira la figura a azul (+100 × combo). Tocar una azul no cuesta atención.
                    </p>
                    {valdiviaPreview && (
                      <p className="mt-1.5 rounded bg-[var(--color-surface)] px-2.5 py-1 font-mono text-[10px] text-[var(--color-ink-secondary)]">
                        Ejemplo real · {valdiviaPreview.title_es}: {valdiviaPreview.date_label} ({valdiviaPreview.place_of_origin})
                      </p>
                    )}
                  </div>
                  <div className="shrink-0" aria-hidden="true">
                    <CrowdFigureGlyph motif="chancay" state="blue" size={32} />
                  </div>
                </li>

                <li className="flex items-start gap-3.5 rounded-[10px] border border-[var(--color-border)] bg-[var(--color-canvas)] p-3.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--color-accent)] font-mono text-xs font-semibold text-white">
                    3
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-base font-medium text-[var(--color-ink)]">
                      Rescata las {guardian.targetCount} antes de {GUARDIAN_DURATION_SEC} s o de que {GUARDIAN_MAX_LOST} lleguen al museo
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--color-muted)]">
                      El reloj empieza pausado hasta tu primera Pista guiada. Si {GUARDIAN_MAX_LOST} piezas sin ficha llegan al museo, termina la ronda.
                    </p>
                  </div>
                </li>
              </ol>

              <button
                type="button"
                data-testid="start-guardian-btn"
                onClick={startGuardianGame}
                className="btn-journey-accent inline-flex h-12 items-center gap-2 rounded-[8px] px-6 text-sm font-medium cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>Iniciar Guardián en el mapa (90 s)</span>
              </button>
            </div>

            {/* Visible 19-gap checklist right beside the rules */}
            <aside
              data-testid="guardian-rules-checklist"
              className="lg:col-span-5 rounded-[10px] border border-[var(--color-border)] bg-[var(--color-canvas)] p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between font-mono text-[10px] text-[var(--color-muted)]">
                <span>[ LISTA DE {guardian.targetCount} BRECHAS REALES ]</span>
                <span>0 / {guardian.targetCount}</span>
              </div>
              <ul className="max-h-[300px] overflow-y-auto divide-y divide-[var(--color-border)] pr-1 text-xs">
                {guardian.figures.map((fig, idx) => (
                  <li key={fig.id} className="flex items-center justify-between gap-2 py-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={cn(
                          'h-2.5 w-2.5 shrink-0 rounded-full',
                          fig.state === 'red' ? 'bg-[#b52f21]' : 'bg-[#eab308] border border-[#141413]/40'
                        )}
                        aria-hidden="true"
                      />
                      <span className="truncate text-[var(--color-ink)]">
                        {String(idx + 1).padStart(2, '0')}. {fig.title}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-[var(--color-muted)]">
                      {fig.gapBadge}
                    </span>
                  </li>
                ))}
              </ul>
            </aside>
          </div>
        )}

        {/* STATE B: PLAYING ON THE REAL AMERICAS MAP + LIVE 19-GAP CHECKLIST */}
        {guardian.phase === 'playing' && (
          <div data-testid="guardian-playing" className="p-5 sm:p-6 space-y-4">
            {/* Attention & Integer "EN EL MUSEO" Meters */}
            <div className="grid gap-3 sm:grid-cols-2 font-mono text-[11px]">
              <div className="rounded-[8px] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3.5 py-2.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[var(--color-ink)]">
                    ATENCIÓN (PISTA = −{GUARDIAN_PISTA_COST})
                  </span>
                  <span className="tabular-nums text-[var(--color-muted)]">
                    {Math.round(guardian.attention)}/100
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--color-surface)]">
                  <div
                    className="h-full bg-[#2563eb] transition-all duration-150"
                    style={{ width: `${guardian.attention}%` }}
                  />
                </div>
              </div>

              <div className="rounded-[8px] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3.5 py-2.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[var(--color-accent)]">
                    EN EL MUSEO SIN FICHA
                  </span>
                  <span
                    data-testid="guardian-lost-counter"
                    className="tabular-nums font-semibold text-[var(--color-accent)]"
                  >
                    {guardian.lostCount} / {guardian.maxLost} figuras
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-valuenow={guardian.lostCount}
                  aria-valuemin={0}
                  aria-valuemax={guardian.maxLost}
                  aria-label="Figuras llegadas al museo sin pista"
                  className="grid grid-cols-5 gap-1.5"
                >
                  {Array.from({ length: guardian.maxLost }).map((_, slotIdx) => (
                    <span
                      key={slotIdx}
                      className={cn(
                        'h-2 rounded-full transition-colors',
                        slotIdx < guardian.lostCount
                          ? 'bg-[#b52f21]'
                          : 'bg-[var(--color-surface)] border border-[var(--color-border)]'
                      )}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Interactive 15s First-Drop Tutorial Callout */}
            {guardian.tutorialActive && (
              <div
                data-testid="guardian-tutorial-banner"
                role="status"
                className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[#eab308] bg-[#fef9c3] px-4 py-2.5 text-xs text-[#141413]"
              >
                <span className="font-medium">
                  <strong>Paso inicial (reloj en pausa):</strong> Haz clic en la figurita amarilla destacada en el mapa para soltar su primera Pista verificada.
                </span>
                <span className="font-mono text-[10px] uppercase text-[#854d0e]">
                  90 s listos al primer clic
                </span>
              </div>
            )}

            {/* Main Grid: Real Americas Coastline Map + Live 19-Gap Checklist */}
            <div className="grid gap-4 lg:grid-cols-12 lg:items-stretch">
              {/* Real Americas Map Board (NO dotted circle!) */}
              <div
                data-testid="guardian-board"
                className="expedition-grain relative lg:col-span-8 overflow-hidden rounded-[10px] border border-[var(--color-border-strong)] bg-[#e9e4d8] select-none"
                style={{ aspectRatio: `${MAP_VIEWBOX.width} / ${MAP_VIEWBOX.height}` }}
              >
                <svg
                  viewBox={`0 0 ${MAP_VIEWBOX.width} ${MAP_VIEWBOX.height}`}
                  role="img"
                  aria-label={`Mapa de las Américas del juego Guardián con ${guardian.targetCount} figuras caminando hacia Rietberg, Cleveland, Birmingham y MCHAP`}
                  className="block h-full w-full"
                >
                  <defs>
                    <radialGradient id="guardian-ocean" cx="44%" cy="46%" r="64%">
                      <stop offset="0%" stopColor="#f2eee4" />
                      <stop offset="100%" stopColor="#ded7c5" />
                    </radialGradient>
                  </defs>

                  <rect
                    x="0"
                    y="0"
                    width={MAP_VIEWBOX.width}
                    height={MAP_VIEWBOX.height}
                    fill="url(#guardian-ocean)"
                  />

                  {/* Real Americas coastline */}
                  <g>
                    {AMERICAS_LAND_PATHS.map((d, idx) => (
                      <path
                        key={idx}
                        d={d}
                        fill="#d7d0bf"
                        stroke="#888070"
                        strokeWidth="1.2"
                        strokeLinejoin="round"
                      />
                    ))}
                  </g>

                  {/* Subtle origin -> museum Bezier arcs */}
                  <g pointerEvents="none">
                    {guardianPositionedFigures.map(({ fig, arcD }) => (
                      <path
                        key={`arc-${fig.id}`}
                        d={arcD}
                        fill="none"
                        stroke={
                          fig.status === 'rescued'
                            ? '#2563eb'
                            : fig.status === 'lost'
                              ? '#b52f21'
                              : '#59564f'
                        }
                        strokeWidth={fig.status === 'pending' ? 1.1 : 1.6}
                        strokeOpacity={fig.status === 'pending' ? 0.25 : 0.55}
                        strokeDasharray={fig.status === 'pending' ? '3 5' : undefined}
                      />
                    ))}
                  </g>

                  {/* Four Drawn Museum Vitrines (Cleveland, Birmingham, Rietberg & MCHAP Santiago) */}
                  {(['cleveland', 'birmingham', 'rietberg', 'mchap'] as const).map((mId) => {
                    const m = MUSEUM_DESTINATIONS[mId];
                    return (
                      <g
                        key={mId}
                        data-testid={`guardian-museum-vitrine-${mId}`}
                        transform={`translate(${m.x}, ${m.y})`}
                      >
                        {/* Oversized drawn vitrine building */}
                        <g transform="translate(-54, -46)">
                          <polygon
                            points="54,2 104,22 4,22"
                            fill="#141413"
                            stroke="#f7f6f2"
                            strokeWidth="1.5"
                          />
                          <rect
                            x="10"
                            y="22"
                            width="88"
                            height="34"
                            rx="3"
                            fill="rgba(247, 246, 242, 0.96)"
                            stroke={m.color}
                            strokeWidth="2"
                          />
                          {/* Classical columns */}
                          <line x1="26" y1="24" x2="26" y2="54" stroke="#141413" strokeWidth="2.5" opacity="0.25" />
                          <line x1="44" y1="24" x2="44" y2="54" stroke="#141413" strokeWidth="2.5" opacity="0.25" />
                          <line x1="64" y1="24" x2="64" y2="54" stroke="#141413" strokeWidth="2.5" opacity="0.25" />
                          <line x1="82" y1="24" x2="82" y2="54" stroke="#141413" strokeWidth="2.5" opacity="0.25" />
                          <rect x="6" y="54" width="96" height="5" rx="1.5" fill={m.color} />
                        </g>
                        <g transform="translate(-76, 18)">
                          <rect
                            x="0"
                            y="0"
                            width="152"
                            height="32"
                            rx="5"
                            fill="#141413"
                            stroke="#f7f6f2"
                            strokeWidth="1.2"
                          />
                          <text
                            x="76"
                            y="13.5"
                            textAnchor="middle"
                            fill="#f7f6f2"
                            fontSize="9.5"
                            fontWeight="700"
                            fontFamily="Plus Jakarta Sans, sans-serif"
                          >
                            {m.label}
                          </text>
                          <text
                            x="76"
                            y="25.5"
                            textAnchor="middle"
                            fill="#d4d1c9"
                            fontSize="8.5"
                            fontFamily="IBM Plex Mono, monospace"
                          >
                            {m.city}
                          </text>
                        </g>
                      </g>
                    );
                  })}
                </svg>

                {/* Direct-Click Interactive Figures walking real arcs (Tab + Enter playable) */}
                {guardianPositionedFigures.map(({ fig, leftPct, topPct }, idx) => {
                  const isTutorialTarget =
                    guardian.tutorialActive && guardian.tutorialTargetId === fig.id;
                  const isRescued = fig.status === 'rescued';
                  const isLost = fig.status === 'lost';

                  return (
                    <button
                      key={fig.id}
                      type="button"
                      data-testid="guardian-figure"
                      data-state={fig.state}
                      data-status={fig.status}
                      data-tutorial-target={isTutorialTarget ? 'true' : undefined}
                      aria-label={`${fig.title} (${fig.culture}) — ${
                        isRescued
                          ? 'ya rescatada'
                          : isLost
                            ? 'llegó al museo'
                            : 'clic o Enter para soltar Pista verificada'
                      }`}
                      onClick={() => handleGuardianFigureDrop(fig.id)}
                      style={{
                        left: `${Math.max(4, Math.min(94, leftPct))}%`,
                        top: `${Math.max(6, Math.min(94, topPct))}%`,
                        transform: 'translate(-50%, -50%)',
                      }}
                      className={cn(
                        'absolute flex h-11 w-11 items-center justify-center rounded-full outline-none cursor-pointer focus-visible:ring-2 focus-visible:ring-[#2563eb]',
                        isTutorialTarget
                          ? 'z-30 ring-4 ring-[#eab308] bg-[#fef08a]/50'
                          : isRescued
                            ? 'z-10 opacity-80'
                            : isLost
                              ? 'z-10 opacity-45'
                              : 'z-20'
                      )}
                    >
                      {isTutorialTarget && (
                        <span className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-[#141413] px-2 py-0.5 font-mono text-[9px] font-semibold text-[#fef08a] shadow">
                          Haz clic en la figurita amarilla
                        </span>
                      )}
                      <span
                        className={cn(
                          'inline-flex items-center justify-center',
                          !prefersReduced && fig.status === 'pending' && 'crowd-bob-2frame'
                        )}
                        style={{ animationDelay: `${(idx % 5) * 0.12}s` }}
                      >
                        <CrowdFigureGlyph
                          motif={fig.motif}
                          state={fig.state}
                          size={isTutorialTarget ? 42 : 34}
                          className="drop-shadow-[0_2px_4px_rgba(20,20,19,0.38)]"
                        />
                      </span>
                    </button>
                  );
                })}

                {/* Floating Pop Feedback (+100, "Esa ya está rescatada", "✕ En el museo") */}
                {guardian.lastPop && activePopFigure && (
                  <div
                    key={guardian.lastPop.id}
                    data-testid="guardian-pop-feedback"
                    aria-hidden="true"
                    style={{
                      left: `${Math.max(12, Math.min(86, activePopFigure.leftPct))}%`,
                      top: `${Math.max(10, activePopFigure.topPct - 7)}%`,
                      transform: 'translate(-50%, -100%)',
                    }}
                    className={cn(
                      'pointer-events-none absolute z-40 whitespace-nowrap rounded-full px-2.5 py-1 font-mono text-[11px] font-bold shadow-md',
                      guardian.lastPop.tone === 'score'
                        ? 'bg-[#2563eb] text-white'
                        : guardian.lastPop.tone === 'lost'
                          ? 'bg-[#b52f21] text-white'
                          : 'bg-[#141413] text-[#f7f6f2]'
                    )}
                  >
                    {guardian.lastPop.text}
                  </div>
                )}
              </div>

              {/* Live Gap Checklist ticking off beside the map */}
              <aside
                data-testid="guardian-live-checklist"
                aria-label={`Lista en vivo de las ${guardian.targetCount} brechas`}
                className="lg:col-span-4 flex flex-col rounded-[10px] border border-[var(--color-border)] bg-[var(--color-canvas)] p-3.5"
              >
                <div className="mb-2 flex items-center justify-between border-b border-[var(--color-border)] pb-2 font-mono text-[10px]">
                  <span className="font-semibold text-[var(--color-ink)]">
                    LISTA DE {guardian.targetCount} BRECHAS
                  </span>
                  <span className="tabular-nums text-[var(--color-muted)]">
                    ✓ {guardian.resolvedCount} · ✕ {guardian.lostCount}
                  </span>
                </div>
                <ul className="flex-1 max-h-[380px] overflow-y-auto divide-y divide-[var(--color-border)]/70 pr-1 text-[11px]">
                  {guardian.figures.map((fig) => (
                    <li
                      key={fig.id}
                      data-checklist-status={fig.status}
                      className={cn(
                        'flex items-center justify-between gap-2 py-1.5',
                        fig.status === 'rescued' && 'text-[#1d4ed8]',
                        fig.status === 'lost' && 'text-[#991b1b] line-through opacity-75'
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => handleGuardianFigureDrop(fig.id)}
                        className="flex min-w-0 flex-1 items-center gap-1.5 text-left cursor-pointer hover:underline"
                      >
                        {fig.status === 'rescued' ? (
                          <Check className="h-3.5 w-3.5 shrink-0 text-[#2563eb]" aria-hidden="true" />
                        ) : fig.status === 'lost' ? (
                          <X className="h-3.5 w-3.5 shrink-0 text-[#b52f21]" aria-hidden="true" />
                        ) : (
                          <span
                            className={cn(
                              'h-2.5 w-2.5 shrink-0 rounded-full',
                              fig.state === 'red'
                                ? 'bg-[#b52f21]'
                                : 'bg-[#eab308] border border-[#141413]/40'
                            )}
                            aria-hidden="true"
                          />
                        )}
                        <span className="truncate font-medium">{fig.title}</span>
                      </button>
                      <span className="shrink-0 font-mono text-[9px] opacity-80">
                        {fig.status === 'rescued'
                          ? 'Rescatada'
                          : fig.status === 'lost'
                            ? 'En museo'
                            : fig.gapBadge}
                      </span>
                    </li>
                  ))}
                </ul>
              </aside>
            </div>

            {/* Live Verified Pista Banner */}
            <div
              role="status"
              data-testid="guardian-fact-banner"
              className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[var(--color-border)] bg-[var(--color-canvas)] px-4 py-2.5 text-xs text-[var(--color-ink-secondary)]"
            >
              <span>{guardian.lastFactBanner}</span>
              <button
                type="button"
                onClick={startGuardianGame}
                className="font-mono text-[11px] text-[var(--color-muted)] hover:text-[var(--color-ink)] cursor-pointer"
              >
                Reiniciar
              </button>
            </div>
          </div>
        )}

        {/* STATE C: WON OR LOST */}
        {(guardian.phase === 'won' || guardian.phase === 'lost') && (
          <div data-testid="guardian-outcome" className="p-8 text-center space-y-4">
            <Trophy
              className={cn(
                'mx-auto h-9 w-9',
                guardian.phase === 'won' ? 'text-[#2563eb]' : 'text-[var(--color-accent)]'
              )}
              aria-hidden="true"
            />
            <p className="font-mono-label text-[var(--color-muted)]">
              [ {guardian.phase === 'won' ? 'VICTORIA DE EXPEDICIÓN' : 'FIN DE RONDA'} ]
            </p>
            <h3 className="font-display text-4xl font-medium sm:text-5xl">
              {getGuardianRating(
                guardian.score,
                guardian.resolvedCount,
                guardian.targetCount,
                guardian.lostCount
              )}
            </h3>
            <p className="font-mono text-sm text-[var(--color-muted)]">
              {guardian.resolvedCount} de {guardian.targetCount} fichas rescatadas ·{' '}
              {guardian.lostCount} llegaron al museo ·{' '}
              {guardian.score.toLocaleString('es-MX')} pts
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={startGuardianGame}
                className="btn-journey-accent inline-flex h-11 items-center gap-2 rounded-[8px] px-5 text-sm font-medium cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Jugar de nuevo</span>
              </button>
              <button
                type="button"
                onClick={() => runViewTransition(() => navigate('/collection'), 'forward')}
                className="inline-flex h-11 items-center gap-2 rounded-[8px] border border-[var(--color-border-strong)] px-5 text-sm font-medium text-[var(--color-ink)] hover:bg-[var(--color-surface)] cursor-pointer"
              >
                <span>Ver las {objects.length} fichas</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* =====================================================================
          RETO 01 (Fix 11): "¿DE DÓNDE VIENE? ¿DÓNDE ESTÁ HOY?"
         ===================================================================== */}
      <section
        aria-labelledby="where-from-heading"
        data-testid="journey-challenge-section"
        className="rounded-[14px] border border-[var(--color-border-strong)] bg-[#141413] text-[#f7f6f2] overflow-hidden shadow-[var(--shadow-card)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/12 px-5 py-4 sm:px-7">
          <div>
            <p className="font-mono-label text-[#f07465]">
              [ RETO 01 · GEOGRAFÍA Y REPATRIACIÓN DIGITAL ]
            </p>
            <h2 id="where-from-heading" className="mt-1 font-display text-2xl font-medium sm:text-3xl">
              ¿De dónde viene? ¿Dónde está hoy?
            </h2>
          </div>

          <div className="flex items-center gap-4 font-mono">
            <div className="text-right">
              <p className="text-[10px] text-[#b8b5ad]">COMBO</p>
              <p
                data-testid="challenge-combo"
                className={cn(
                  'text-xl font-semibold tabular-nums',
                  challengeState.combo > 1 ? 'text-[#f07465]' : 'text-[#f7f6f2]'
                )}
              >
                ×{challengeState.combo}
              </p>
            </div>
            <div className="h-8 w-px bg-white/15" aria-hidden="true" />
            <div className="text-right">
              <p className="text-[10px] text-[#b8b5ad]">PUNTUACIÓN</p>
              <p
                data-testid="challenge-score"
                className="text-3xl font-semibold tabular-nums text-[#f7f6f2]"
              >
                {displayedScore.toLocaleString('es-MX')}
              </p>
            </div>
          </div>
        </div>

        {/* STATE A: RULES */}
        {challengePhase === 'rules' && (
          <div data-testid="challenge-rules" className="p-6 sm:p-8 grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-5">
              <p className="text-sm leading-relaxed text-[#d4d1c9] sm:text-base">
                Ante cada obra real, identifica su <strong className="text-white">región cultural de origen</strong> y el <strong className="text-white">museo donde se conserva hoy</strong>. Las reglas son públicas antes de empezar:
              </p>

              <div className="grid gap-3 sm:grid-cols-2 font-mono text-xs">
                <div className="rounded-[8px] border border-white/12 bg-white/[0.04] p-3.5">
                  <p className="text-[#f07465]">+100 ORIGEN · +100 MUSEO</p>
                  <p className="mt-1 text-[#b8b5ad] font-sans">
                    Cada acierto suma 100 puntos base multiplicados por tu combo activo.
                  </p>
                </div>
                <div className="rounded-[8px] border border-white/12 bg-white/[0.04] p-3.5">
                  <p className="text-[#f07465]">COMBO +1 CADA 2 ACIERTOS (MÁX. ×5)</p>
                  <p className="mt-1 text-[#b8b5ad] font-sans">
                    Encadena aciertos completos para multiplicar hasta ×5.
                  </p>
                </div>
                <div className="rounded-[8px] border border-white/12 bg-white/[0.04] p-3.5">
                  <p className="text-[#f07465]">GRACIA DE 2 S → «PISTA PERDIDA»</p>
                  <p className="mt-1 text-[#b8b5ad] font-sans">
                    Un error abre una barra de gracia de 2 s antes de perder el combo.
                  </p>
                </div>
                <div className="rounded-[8px] border border-white/12 bg-white/[0.04] p-3.5">
                  <p className="text-[#f07465]">ESCALERA DE RANGO</p>
                  <p className="mt-1 text-[#b8b5ad] font-sans">
                    BUEN RASTRO (≥500) · GRAN RASTRO (≥1 000) · EXPEDICIÓN PERFECTA (≥1 600).
                  </p>
                </div>
              </div>

              <button
                type="button"
                data-testid="start-challenge-btn"
                onClick={startChallenge}
                className="btn-journey-accent inline-flex h-12 items-center gap-2 rounded-[8px] px-6 text-sm font-medium cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>Iniciar reto ({CHALLENGE_RULES.totalRounds} obras)</span>
              </button>
            </div>

            {challengeDeck[0] && (
              <div className="lg:col-span-5 overflow-hidden rounded-[10px] border border-white/15">
                <ArtworkImage
                  src={challengeDeck[0].image_thumb_400}
                  fullSrc={challengeDeck[0].image_full}
                  fallbackSrc={challengeDeck[0].image_fallback}
                  alt={challengeDeck[0].title_es}
                  dominantTone={challengeDeck[0].dominant_tone}
                  variant="cover"
                  aspectClassName="aspect-[4/3]"
                />
              </div>
            )}
          </div>
        )}

        {/* STATE B: PLAYING (Fix 11: shutter-wave swap, inline mini-map arc, 120ms shake + 2s grace bar) */}
        {challengePhase === 'playing' && currentCard && (
          <div
            key={`round-wrap-${currentCard.id}-${shakeSeq}`}
            data-testid="challenge-playing"
            className={cn(
              'p-6 sm:p-8 grid gap-8 lg:grid-cols-12 lg:items-start',
              shakeSeq > 0 && lastEval && (!lastEval.originCorrect || !lastEval.museumCorrect) && 'challenge-card-shake'
            )}
          >
            <div className="lg:col-span-5 space-y-3">
              <div className="flex items-center justify-between font-mono text-[11px] text-[#b8b5ad]">
                <span>
                  RONDA 0{roundIdx + 1} / 0{challengeDeck.length}
                </span>
                <span>{currentCard.date_label}</span>
              </div>

              {/* Shutter-wave artwork swap between rounds */}
              <motion.div
                key={currentCard.id}
                initial={prefersReduced ? false : { opacity: 0.35, clipPath: 'inset(0 14% 0 14%)' }}
                animate={{ opacity: 1, clipPath: 'inset(0 0% 0 0%)' }}
                transition={{ duration: 0.38, ease: [0.33, 0, 0, 1] }}
                className="overflow-hidden rounded-[10px] border border-white/15 bg-[#0e0e0d]"
              >
                <ArtworkImage
                  src={currentCard.image_thumb_400}
                  fullSrc={currentCard.image_full}
                  fallbackSrc={currentCard.image_fallback}
                  alt={currentCard.title_es}
                  dominantTone={currentCard.dominant_tone}
                  variant="detail"
                  aspectClassName="aspect-[4/3]"
                />
              </motion.div>

              <div>
                <h3 className="font-display text-2xl font-medium text-[#f7f6f2]">
                  {currentCard.title_es}
                </h3>
                <p className="mt-1 font-mono text-xs text-[#b8b5ad]">
                  {currentCard.material} · {currentCard.era}
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-5">
              {/* Grace / Pista perdida status with draining 2s countdown bar */}
              {graceBanner !== 'none' && (
                <div
                  role="status"
                  className={cn(
                    'overflow-hidden rounded-[8px] border font-mono text-xs',
                    graceBanner === 'active'
                      ? 'border-[#f07465] bg-[#f07465]/15 text-[#f7f6f2]'
                      : 'border-white/20 bg-white/10 text-[#f07465]'
                  )}
                >
                  <div className="px-4 py-2.5">
                    {graceBanner === 'active'
                      ? 'VENTANA DE GRACIA (2 s) — tu combo está en riesgo…'
                      : 'PISTA PERDIDA — el combo vuelve a ×1.'}
                  </div>
                  {graceBanner === 'active' && (
                    <div className="h-1 w-full bg-white/15">
                      <div className="grace-countdown-bar h-full w-full bg-[#f07465]" />
                    </div>
                  )}
                </div>
              )}

              {/* Step 1: Origin Region */}
              <fieldset className="space-y-2.5" disabled={Boolean(lastEval)}>
                <legend className="font-mono text-xs text-[#b8b5ad]">
                  1. ¿DE QUÉ REGIÓN PROVIENE? (+100)
                </legend>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  {PLAYABLE_REGIONS.map((region) => {
                    const selected = guessRegion === region;
                    const revealCorrect = lastEval && region === currentCard.region;
                    const revealWrong = lastEval && selected && region !== currentCard.region;
                    return (
                      <button
                        key={region}
                        type="button"
                        onClick={() => setGuessRegion(region)}
                        aria-pressed={selected}
                        className={cn(
                          'pressable rounded-[8px] border px-4 py-3 text-left text-sm font-medium cursor-pointer',
                          revealCorrect
                            ? 'border-emerald-400 bg-emerald-500/20 text-white'
                            : revealWrong
                              ? 'border-[#f07465] bg-[#b52f21]/30 text-white'
                              : selected
                                ? 'border-[#f7f6f2] bg-[#f7f6f2] text-[#141413]'
                                : 'border-white/15 bg-white/[0.04] text-[#f7f6f2] hover:border-white/40'
                        )}
                      >
                        {region}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {/* Step 2: Current Museum */}
              <fieldset className="space-y-2.5" disabled={Boolean(lastEval)}>
                <legend className="font-mono text-xs text-[#b8b5ad]">
                  2. ¿EN QUÉ MUSEO SE CONSERVA HOY? (+100)
                </legend>
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                  {PLAYABLE_MUSEUMS.map((museum) => {
                    const selected = guessMuseum === museum.id;
                    const revealCorrect = lastEval && museum.id === currentCard.museum.id;
                    const revealWrong = lastEval && selected && museum.id !== currentCard.museum.id;
                    return (
                      <button
                        key={museum.id}
                        type="button"
                        onClick={() => setGuessMuseum(museum.id)}
                        aria-pressed={selected}
                        className={cn(
                          'pressable rounded-[8px] border px-4 py-3 text-left cursor-pointer',
                          revealCorrect
                            ? 'border-emerald-400 bg-emerald-500/20 text-white'
                            : revealWrong
                              ? 'border-[#f07465] bg-[#b52f21]/30 text-white'
                              : selected
                                ? 'border-[#f7f6f2] bg-[#f7f6f2] text-[#141413]'
                                : 'border-white/15 bg-white/[0.04] text-[#f7f6f2] hover:border-white/40'
                        )}
                      >
                        <p className="text-sm font-medium">{museum.label}</p>
                        <p className="font-mono text-[10px] opacity-75">{museum.city}</p>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {!lastEval ? (
                <button
                  type="button"
                  data-testid="submit-round-btn"
                  disabled={!guessRegion || !guessMuseum}
                  onClick={submitRound}
                  className="btn-journey-accent inline-flex h-12 items-center gap-2 rounded-[8px] px-6 text-sm font-medium cursor-pointer disabled:opacity-40"
                >
                  <span>Confirmar rastreo</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <div
                  data-testid="round-feedback"
                  className="rounded-[10px] border border-white/15 bg-white/[0.05] p-4 space-y-3"
                >
                  <div className="grid gap-4 sm:grid-cols-12 sm:items-center">
                    <div className="sm:col-span-7 space-y-2">
                      <p className="font-mono text-xs font-semibold text-[#f07465]">
                        {lastEval.originCorrect && lastEval.museumCorrect
                          ? `RASTRO COMPLETO · +${lastEval.awardedPoints} PTS (×${lastEval.multiplierUsed})`
                          : lastEval.awardedPoints > 0
                            ? `RASTRO PARCIAL · +${lastEval.awardedPoints} PTS`
                            : 'SIN PUNTOS EN ESTA RONDA'}
                      </p>
                      <p className="font-mono text-[11px] text-[#d4d1c9]">
                        {currentCard.culture} · {currentCard.place_of_origin} → {currentCard.museum.name}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <button
                          type="button"
                          data-testid="next-round-btn"
                          onClick={advanceRound}
                          className="pressable inline-flex h-10 items-center gap-2 rounded-[7px] bg-[#f7f6f2] px-5 text-xs font-semibold text-[#141413] cursor-pointer"
                        >
                          <span>
                            {roundIdx + 1 >= challengeDeck.length
                              ? 'Ver resultado final'
                              : 'Siguiente pieza'}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <Link
                          to={`/object/${encodeURIComponent(currentCard.id)}`}
                          onClick={(e) => {
                            e.preventDefault();
                            runViewTransition(
                              () => navigate(`/object/${encodeURIComponent(currentCard.id)}`),
                              'forward'
                            );
                          }}
                          className="font-mono text-[11px] text-[#b8b5ad] hover:text-white hover:underline"
                        >
                          Abrir ficha →
                        </Link>
                      </div>
                    </div>

                    {/* Inline mini-map drawing the real origin -> museum arc */}
                    {currentCardMiniArc && (
                      <div
                        data-testid="challenge-mini-map"
                        className="sm:col-span-5 overflow-hidden rounded-[8px] border border-white/15 bg-[#1b1a18] p-1.5"
                      >
                        <svg
                          viewBox={`0 0 ${MAP_VIEWBOX.width} ${MAP_VIEWBOX.height}`}
                          className="h-24 w-full"
                          aria-label={`Arco de ${currentCard.place_of_origin} a ${currentCardMiniArc.destLabel}`}
                        >
                          {AMERICAS_LAND_PATHS.map((d, idx) => (
                            <path
                              key={idx}
                              d={d}
                              fill="#34322d"
                              stroke="#59564f"
                              strokeWidth="1.5"
                            />
                          ))}
                          <path
                            d={currentCardMiniArc.d}
                            fill="none"
                            stroke="#f07465"
                            strokeWidth="4.5"
                            className="map-arc-active"
                          />
                          <circle
                            cx={currentCardMiniArc.from[0]}
                            cy={currentCardMiniArc.from[1]}
                            r="11"
                            fill="#eab308"
                            stroke="#141413"
                            strokeWidth="3"
                          />
                          <circle
                            cx={currentCardMiniArc.to[0]}
                            cy={currentCardMiniArc.to[1]}
                            r="11"
                            fill="#f07465"
                            stroke="#f7f6f2"
                            strokeWidth="3"
                          />
                        </svg>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STATE C: COMPLETED WITH ANIMATED RATING LADDER */}
        {challengePhase === 'completed' && (
          <div data-testid="challenge-completed" className="p-8 text-center space-y-6">
            <Trophy className="mx-auto h-9 w-9 text-[#f07465]" aria-hidden="true" />
            <p className="font-mono-label text-[#f07465]">[ EXPEDICIÓN FINALIZADA ]</p>
            <h3 className="font-display text-4xl font-medium sm:text-5xl">{finalRating}</h3>
            <p className="font-mono text-lg tabular-nums text-[#d4d1c9]">
              {displayedScore.toLocaleString('es-MX')} puntos · {challengeState.perfectRounds} de{' '}
              {challengeDeck.length} rastreos perfectos
            </p>

            {/* Rating ladder progression */}
            <div className="mx-auto grid max-w-2xl gap-2.5 sm:grid-cols-3 text-left font-mono text-[11px]">
              {RATING_LADDER.map((tier, idx) => {
                const reached = challengeState.score >= tier.min;
                return (
                  <motion.div
                    key={tier.label}
                    initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: prefersReduced ? 0 : idx * 0.12, duration: 0.35 }}
                    className={cn(
                      'rounded-[8px] border px-3.5 py-2.5',
                      reached
                        ? 'border-[#f07465] bg-[#f07465]/15 text-white'
                        : 'border-white/12 bg-white/[0.03] text-[#8f8c84]'
                    )}
                  >
                    <p className="text-[10px] opacity-75">≥ {tier.min.toLocaleString('es-MX')} PTS</p>
                    <p className="mt-0.5 font-semibold">{tier.label}</p>
                  </motion.div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={startChallenge}
                className="btn-journey-accent inline-flex h-11 items-center gap-2 rounded-[8px] px-5 text-sm font-medium cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Volver a jugar</span>
              </button>
              <button
                type="button"
                onClick={() => runViewTransition(() => navigate('/map'), 'forward')}
                className="inline-flex h-11 items-center gap-2 rounded-[8px] border border-white/25 px-5 text-sm font-medium text-[#f7f6f2] hover:bg-white/10 cursor-pointer"
              >
                <span>Ver todos los arcos en el mapa</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* =====================================================================
          RETO 02: "¿CUÁL ES TU PERFIL DE EXPLORADOR?"
         ===================================================================== */}
      <section
        id="perfil"
        aria-labelledby="explorer-quiz-heading"
        data-testid="explorer-quiz-section"
        className="card-surface p-6 sm:p-8 space-y-6"
      >
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--color-border)] pb-4">
          <div className="space-y-1">
            <p className="font-mono-label text-[var(--color-muted)]">
              [ RETO 02 · PERFIL DE EXPLORADOR · 3 PREGUNTAS VISUALES ]
            </p>
            <h2 id="explorer-quiz-heading" className="font-display text-3xl font-medium text-[var(--color-ink)]">
              ¿Cuál es tu perfil de explorador?
            </h2>
          </div>
          {quizAnswers.length > 0 && (
            <button
              type="button"
              onClick={resetQuiz}
              className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--color-muted)] hover:text-[var(--color-ink)] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reiniciar cuestionario</span>
            </button>
          )}
        </div>

        {!quizDone ? (
          <div className="space-y-5">
            <div className="flex items-center justify-between font-mono text-xs text-[var(--color-muted)]">
              <span>
                PREGUNTA 0{quizStep + 1} / 0{EXPLORER_QUIZ_QUESTIONS.length}
              </span>
              <div className="flex gap-1.5">
                {EXPLORER_QUIZ_QUESTIONS.map((q, i) => (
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
              {EXPLORER_QUIZ_QUESTIONS[quizStep].prompt}
            </h3>

            <div className="grid gap-4 md:grid-cols-3">
              {EXPLORER_QUIZ_QUESTIONS[quizStep].choices.map((choice) => {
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
                        alt={art.title_es}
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
                  Tu ruta: {quizProfile.routeTitle} — {quizProfile.matchCount} obras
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
                  <span>Abrir mi ruta en la colección</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )
        )}
      </section>

      {/* =====================================================================
          RETO 03: ADIVINA LA CULTURA & ¿DE DÓNDE ES? (10 RONDAS POR MODO)
         ===================================================================== */}
      <section
        id="archivo-trivias"
        aria-labelledby="archive-trivia-heading"
        data-testid="archive-trivia-section"
        className="card-surface p-6 sm:p-8 space-y-6"
      >
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--color-border)] pb-4">
          <div className="space-y-1">
            <p className="font-mono-label text-[var(--color-accent)]">
              [ RETO 03 · {tr.games.newSectionEyebrow} ]
            </p>
            <h2
              id="archive-trivia-heading"
              className="font-display text-2xl font-medium text-[var(--color-ink)] sm:text-3xl"
            >
              {tr.games.newSectionTitle}
            </h2>
          </div>

          <div
            role="group"
            aria-label={tr.games.newSectionTitle}
            className="inline-flex flex-wrap rounded-[8px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] p-1 font-mono text-xs"
          >
            <button
              type="button"
              data-testid="quiz-mode-guess-culture"
              aria-pressed={activeArchiveTab === 'guess-culture'}
              onClick={() => resetArchiveQuiz('guess-culture')}
              className={cn(
                'rounded-[6px] px-3 py-1.5 cursor-pointer transition-colors',
                activeArchiveTab === 'guess-culture'
                  ? 'bg-[var(--color-ink)] text-[var(--color-canvas)] font-medium'
                  : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
              )}
            >
              {tr.games.modeCultureLabel}
            </button>
            <button
              type="button"
              data-testid="quiz-mode-where-from"
              aria-pressed={activeArchiveTab === 'where-from'}
              onClick={() => resetArchiveQuiz('where-from')}
              className={cn(
                'rounded-[6px] px-3 py-1.5 cursor-pointer transition-colors',
                activeArchiveTab === 'where-from'
                  ? 'bg-[var(--color-ink)] text-[var(--color-canvas)] font-medium'
                  : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
              )}
            >
              {tr.games.modeWhereLabel}
            </button>
            <button
              type="button"
              data-testid="quiz-mode-geocultura"
              aria-pressed={activeArchiveTab === 'geocultura'}
              onClick={() => setActiveArchiveTab('geocultura')}
              className={cn(
                'rounded-[6px] px-3 py-1.5 cursor-pointer transition-colors',
                activeArchiveTab === 'geocultura'
                  ? 'bg-[var(--color-accent)] text-white font-medium'
                  : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
              )}
            >
              GeoCultura (km)
            </button>
          </div>
        </div>

        {activeArchiveTab === 'geocultura' ? (
          <GeoCulturaPanel objects={objects} />
        ) : (
        <>
        {/* Quiz Stats Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface)]/55 px-4 py-3 font-mono text-xs">
          <div className="flex flex-wrap items-center gap-4 tabular-nums">
            <span>
              <strong className="text-[var(--color-ink)]">{tr.games.roundLabel}:</strong>{' '}
              {archiveQuizQuestions.length > 0 ? Math.min(quizRoundIdx + 1, archiveQuizQuestions.length) : 0}/{archiveQuizQuestions.length}
            </span>
            <span>
              <strong className="text-[var(--color-ink)]">{tr.games.scoreLabel}:</strong>{' '}
              <span className="text-[var(--color-accent)] font-semibold">{quizScore}</span>
            </span>
            <span>
              <strong className="text-[var(--color-ink)]">{tr.games.streakLabel}:</strong> ×{quizStreak}
            </span>
          </div>
          <p className="text-[11px] text-[var(--color-muted)]">{tr.games.passportHint}</p>
        </div>

        {!archiveQuizDone && currentArchiveQuestion ? (
          <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5 space-y-3">
              <div className="overflow-hidden rounded-[10px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)]">
                <ArtworkImage
                  src={currentArchiveQuestion.artwork.image_thumb_400}
                  fullSrc={currentArchiveQuestion.artwork.image_full}
                  fallbackSrc={currentArchiveQuestion.artwork.image_fallback}
                  alt={currentArchiveQuestion.artwork.title_es}
                  dominantTone={currentArchiveQuestion.artwork.dominant_tone}
                  variant="card"
                  aspectClassName="aspect-[4/3]"
                />
              </div>

              <div className="rounded-[8px] border border-[var(--color-border)] bg-[var(--color-surface)]/50 p-3 space-y-1 text-xs">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--color-muted)]">
                  {tr.games.cluesLabel}
                </p>
                <p className="font-display text-base font-medium text-[var(--color-ink)]">
                  {lang === 'en' && currentArchiveQuestion.artwork.title_original_lang === 'en' && currentArchiveQuestion.artwork.title_original
                    ? currentArchiveQuestion.artwork.title_original
                    : currentArchiveQuestion.artwork.title_es}
                </p>
                <p className="text-[var(--color-ink-secondary)]">
                  {currentArchiveQuestion.hint} · {translateRegionLabel(currentArchiveQuestion.artwork.region, lang)}
                </p>
                <Link
                  to={`/object/${encodeURIComponent(currentArchiveQuestion.artwork.id)}`}
                  onClick={(e) => {
                    e.preventDefault();
                    const reg = currentArchiveQuestion.artwork.region;
                    recordObject(
                      currentArchiveQuestion.artwork.id,
                      isMacroRegion(reg) && reg !== 'Amazonía' ? reg : undefined
                    );
                    runViewTransition(
                      () => navigate(`/object/${encodeURIComponent(currentArchiveQuestion.artwork.id)}`),
                      'forward'
                    );
                  }}
                  className="inline-flex items-center gap-1 pt-1 font-mono text-[11px] text-[var(--color-accent)] hover:underline"
                >
                  <span>{tr.games.openFicha}</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-4">
              <h3 className="font-display text-xl font-medium text-[var(--color-ink)] sm:text-2xl">
                {quizMode === 'guess-culture' ? tr.games.promptCulture : tr.games.promptWhere}
              </h3>

              <div className="grid gap-3 sm:grid-cols-2">
                {currentArchiveQuestion.options.map((opt) => {
                  const answered = quizSelectedOption !== null;
                  const isSelected = quizSelectedOption === opt;
                  const isCorrectOpt = opt === currentArchiveQuestion.correctAnswer;
                  return (
                    <button
                      key={opt}
                      type="button"
                      data-testid="archive-quiz-option"
                      aria-pressed={isSelected}
                      disabled={answered}
                      onClick={() => handleArchiveQuizOption(opt)}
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
                        <Check className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                      )}
                      {answered && isSelected && !isCorrectOpt && (
                        <X className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>

              {quizSelectedOption !== null && (
                <div
                  role="status"
                  data-testid="archive-quiz-feedback"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-[9px] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-4 py-3 text-xs"
                >
                  <p className="font-medium text-[var(--color-ink)]">
                    {quizSelectedOption === currentArchiveQuestion.correctAnswer
                      ? tr.games.correctFeedback
                      : `${tr.games.wrongFeedback} ${currentArchiveQuestion.correctAnswer} (${currentArchiveQuestion.artwork.place_of_origin})`}
                  </p>
                  <button
                    type="button"
                    data-testid="archive-quiz-next-btn"
                    onClick={advanceArchiveQuiz}
                    className="btn-journey-accent coarse-target inline-flex h-10 items-center gap-1.5 rounded-[7px] px-4 text-xs font-medium cursor-pointer"
                  >
                    <span>
                      {quizRoundIdx + 1 >= archiveQuizQuestions.length
                        ? tr.games.finishQuiz
                        : tr.games.nextRound}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div
            data-testid="archive-quiz-completed"
            className="rounded-[10px] border border-[var(--color-border-strong)] bg-[var(--color-surface)]/55 p-6 text-center space-y-4"
          >
            <Trophy className="mx-auto h-8 w-8 text-[var(--color-accent)]" aria-hidden="true" />
            <p className="font-mono-label text-[var(--color-accent)]">[ {tr.games.finishedEyebrow} ]</p>
            <p className="font-display text-3xl font-medium text-[var(--color-ink)] tabular-nums">
              {quizCorrectCount}/{archiveQuizQuestions.length} · {quizScore} pts
            </p>
            <p className="font-mono text-xs text-[var(--color-muted)]">
              {tr.games.streakLabel}: ×{quizBestStreak}
            </p>
            <button
              type="button"
              onClick={() => resetArchiveQuiz(quizMode, true)}
              className="btn-journey-accent coarse-target inline-flex h-11 items-center gap-2 rounded-[8px] px-5 text-sm font-medium cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{tr.games.playAgain}</span>
            </button>
          </div>
        )}
        </>
        )}
      </section>

      {/* =====================================================================
          SECONDARY: VERIFIED DETERMINISTIC CURATORIAL GUIDE (100% LOCAL)
         ===================================================================== */}
      <CuratorialGuide variant="panel" />
    </div>
  );
}
