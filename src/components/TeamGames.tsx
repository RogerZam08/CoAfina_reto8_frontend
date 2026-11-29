import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { buildGeoCulturaRounds } from '../../lib/geocultura-game';
import {
  buildQuizQuestions,
  evaluateQuizChoice,
  type QuizMode,
} from '../../lib/quiz-games';
import { TEAM_GAMES } from '../../lib/copy-games';
import type { ArtworkObject } from '../../lib/schema';
import {
  localizedTitle,
  translateEraSuffix,
  translateObjectType,
  translateCountry,
  translateCulture,
  translateCultureRegion,
  translateMaterial,
  translateEraName,
} from '../../lib/i18n-data';
import { useLanguage } from '../context/LanguageContext';
import { stampObject } from './Passport';
import { ArtworkImage } from './ui/ArtworkImage';
import { Figurine, type FigurineKind } from './procession/Figurine';

type Mode = 'geo' | QuizMode;
const modes = [
  ['geo', 'valdivia', 'geoIntro'],
  ['guess-culture', 'chancay', 'cultureIntro'],
  ['where-from', 'nayarit', 'originIntro'],
] as const satisfies readonly [Mode, FigurineKind, string][];
function deal(objects: ArtworkObject[], mode: Mode) {
  if (mode === 'geo')
    return buildGeoCulturaRounds(objects).map((round) => ({
      ...round,
      correctAnswer: round.artwork.culture,
    }));
  return buildQuizQuestions(objects, mode, undefined, Date.now()).map(
    (round) => ({ ...round, km: null as number | null }),
  );
}

export function TeamGames({ objects }: { objects: ArtworkObject[] }) {
  const { lang } = useLanguage();
  const t = TEAM_GAMES[lang];
  const [game, setGame] = useState<{
    mode: Mode;
    rounds: ReturnType<typeof deal>;
  } | null>(null);
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [hits, setHits] = useState(0);
  const [best, setBest] = useState(0);
  const [streak, setStreak] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const advance = useRef<HTMLButtonElement>(null);
  const round = game?.rounds[index];
  const art = round?.artwork;
  useLayoutEffect(() => {
    if (chosen !== null) advance.current?.focus();
    else if (game) heading.current?.focus();
    else trigger.current?.focus();
  }, [game, index, chosen]);

  function start(mode: Mode, button: HTMLButtonElement) {
    trigger.current = button;
    setIndex(0);
    setHits(0);
    setBest(0);
    setScore(0);
    setStreak(0);
    setChosen(null);
    setGame({ mode, rounds: deal(objects, mode) });
  }

  function answer(option: string) {
    if (!round || chosen !== null) return;
    const result = evaluateQuizChoice(
      option,
      round.correctAnswer,
      streak,
      score,
    );
    if (result.isCorrect) {
      setHits(hits + 1);
      setBest(Math.max(best, result.nextStreak));
      if (game.mode === 'geo')
        stampObject(
          round.artwork.id,
          round.artwork.region === 'Región por definir'
            ? undefined
            : round.artwork.region,
        );
    }
    setStreak(result.nextStreak);
    setScore(
      game.mode === 'geo' && result.isCorrect
        ? score + 200 + streak * 50
        : result.nextScore,
    );
    setChosen(option);
  }

  const label = (value: string) =>
    game?.mode === 'where-from'
      ? translateCountry(value, lang)
      : translateCulture(value, lang);
  const knownDistances =
    game?.rounds.flatMap((r) => (r.km === null ? [] : [r.km])) ?? [];
  const caption =
    art &&
    (chosen === null
      ? translateObjectType(art.object_type, lang)
      : localizedTitle(art, lang).text);
  const action =
    'min-h-11 cursor-pointer border-b border-current py-2 font-medium';
  return (
    <section
      id="mas-juegos"
      aria-labelledby="team-heading"
      className="scroll-mt-20 border-y border-[var(--color-ink)] py-7 text-[var(--color-ink)]"
    >
      <h2 id="team-heading" className="font-display text-4xl sm:text-5xl">
        {t.heading}
      </h2>
      <div
        hidden={!!game}
        className={game ? 'hidden' : 'mt-5 grid gap-x-8 md:grid-cols-3'}
      >
        {modes.map(([mode, kind, intro]) => (
          <button
            key={mode}
            type="button"
            onClick={(event) => start(mode, event.currentTarget)}
            className="group grid cursor-pointer grid-cols-[1fr_auto] items-end gap-x-2 border-t border-[var(--color-border)] py-5 text-left hover:text-[var(--color-accent)]"
          >
            <span
              aria-hidden="true"
              className="col-span-2 mb-3 [&_.j]:[animation:none]"
            >
              <Figurine kind={kind} cycleS={1.25} adultHeight={52} />
            </span>
            <span className="font-display text-3xl">{t[mode]}</span>
            <ArrowRight aria-hidden="true" size={20} />
            <span className="col-span-2 mt-2 text-sm">{t[intro]}</span>
          </button>
        ))}
      </div>
      {game && (
        <div className="mt-5 space-y-5 border-t border-[var(--color-border)] pt-5">
          <p className="font-mono-label text-[var(--color-accent)]">
            {t[game.mode]}{' '}
            {round && (
              <>
                {' '}
                · {t.round} {index + 1}/{game.rounds.length}
              </>
            )}{' '}
            · {t.score} {score}
          </p>
          <h3 tabIndex={-1} ref={heading} className="font-display text-3xl">
            {round
              ? game.mode === 'where-from'
                ? t.originQuestion
                : t.cultureQuestion
              : game.rounds.length
                ? t.result
                : t.unavailable}
          </h3>
          {!round && game.rounds.length > 0 && (
            <p>{t.summary(hits, game.rounds.length, best)}</p>
          )}
          {round && art ? (
            <div className="grid gap-5 md:grid-cols-[minmax(0,22rem)_1fr]">
              <figure>
                <ArtworkImage
                  priority
                  fallbackLabel={caption}
                  key={art.id}
                  src={art.image_thumb_400}
                  fullSrc={art.image_full}
                  fallbackSrc={art.image_fallback}
                  alt={caption ?? ''}
                  imgClassName="object-contain"
                  aspectClassName="aspect-[3/2]"
                />
                <figcaption className="mt-2 text-sm">
                  {caption} · {art.museum.name}
                </figcaption>
              </figure>
              <div className="space-y-3">
                <p>
                  {t.hint} ·{' '}
                  {game.mode === 'geo'
                    ? translateCultureRegion(art.region, lang)
                    : game.mode === 'where-from'
                      ? [
                          translateCulture(art.culture, lang),
                          translateEraName(art.era, lang),
                          art.museum.name,
                        ].join(' · ')
                      : [
                          translateMaterial(art.material, lang),
                          translateEraName(art.era, lang),
                          translateEraSuffix(art.date_label, lang),
                        ].join(' · ')}
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {round.options.map((option) => (
                    <button
                      key={option}
                      type="button"
                      disabled={chosen !== null}
                      onClick={() => answer(option)}
                      className="min-h-11 cursor-pointer border border-current px-3 py-2 text-left enabled:hover:bg-[var(--color-ink)] enabled:hover:text-[var(--color-canvas)]"
                    >
                      {label(option)}
                    </button>
                  ))}
                </div>
                <p role="status">
                  {chosen !== null && (
                    <>
                      {chosen === round.correctAnswer ? t.correct : t.answer} ·{' '}
                      {label(round.correctAnswer)}
                    </>
                  )}
                </p>
                {chosen !== null && (
                  <button
                    ref={advance}
                    className={action}
                    onClick={() => {
                      setIndex(index + 1);
                      setChosen(null);
                    }}
                  >
                    {index + 1 === game.rounds.length ? t.finish : t.next}
                  </button>
                )}
              </div>
            </div>
          ) : (
            game.mode === 'geo' &&
            game.rounds.length > 0 && (
              <div>
                {knownDistances.length > 0 && (
                  <p className="font-display text-2xl">
                    {t.total} · ≈{' '}
                    {knownDistances
                      .reduce((sum, km) => sum + km, 0)
                      .toLocaleString(lang)}{' '}
                    km
                  </p>
                )}
                <p>{t.distance}</p>
                <ul className="mt-3 divide-y divide-[var(--color-border)]">
                  {game.rounds.map(({ artwork, km }) => (
                    <li
                      key={artwork.id}
                      className="flex flex-wrap justify-between gap-x-4 py-2"
                    >
                      <span>
                        {localizedTitle(artwork, lang).text} ·{' '}
                        {artwork.museum.name}
                      </span>
                      <span className="font-mono">
                        {km === null
                          ? t.absent
                          : '≈ ' + km.toLocaleString(lang) + ' km'}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )
          )}
          <button
            type="button"
            className={action}
            onClick={() => {
              setChosen(null);
              setGame(null);
            }}
          >
            {t.back}
          </button>
        </div>
      )}
    </section>
  );
}
