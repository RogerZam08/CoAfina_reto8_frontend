import { useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Check, X } from 'lucide-react';
import { buildQuizQuestions, evaluateQuizChoice, extractOriginCountry, type QuizMode } from '../../lib/quiz-games';
import { GEOCULTURA_COPY, TEAM_GAMES } from '../../lib/copy-games';
import type { ArtworkObject } from '../../lib/schema';
import {
  localizedTitle, translateCountry, translateCulture, translateCultureRegion, translateEraName, translateEraSuffix, translateMaterial, translatePlace,
} from '../../lib/i18n-data';
import { useLanguage } from '../context/LanguageContext';
import { figurineSrc, type FigurineKind } from './procession/Figurine';
import { ExplorerProfileGame } from './ExplorerProfileGame';
import { QuizFrame, QuizOptions, RoundTrack } from './QuizRound';

const games = [
  ['guess-culture', 'chancay', 'cultureIntro'],
  ['where-from', 'nayarit', 'originIntro'],
  ['profile', 'valdivia', 'profileIntro'],
] as const satisfies readonly [QuizMode | 'profile', FigurineKind, string][];

type Result = ReturnType<typeof evaluateQuizChoice> & { chosen: string; correct: boolean };

export function TeamGames({ objects, loading = false }: { objects: ArtworkObject[]; loading?: boolean }) {
  const { lang } = useLanguage();
  const t = TEAM_GAMES[lang];
  const g = GEOCULTURA_COPY[lang];
  const reduce = useReducedMotion();
  const profileOpen = useLocation().hash === '#perfil';
  const profileTrigger = useRef<HTMLAnchorElement>(null);
  const wasProfileOpen = useRef(profileOpen);
  useLayoutEffect(() => {
    if (wasProfileOpen.current && !profileOpen) profileTrigger.current?.focus();
    wasProfileOpen.current = profileOpen;
  }, [profileOpen]);
  const [game, setGame] = useState<{ mode: QuizMode; rounds: ReturnType<typeof buildQuizQuestions> } | null>(null);
  const [index, setIndex] = useState(0);
  const [history, setHistory] = useState<Result[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const advance = useRef<HTMLButtonElement>(null);
  const round = game?.rounds[index];
  const art = round?.artwork;
  const result = history[index];
  const score = history.at(-1)?.nextScore ?? 0;
  useLayoutEffect(() => {
    if (game && result && advance.current) {
      const button = advance.current;
      button.focus({ preventScroll: true });
      const { top, bottom } = button.getBoundingClientRect();
      if (bottom > window.innerHeight || top < 72) {
        button.scrollIntoView({ block: 'end', behavior: reduce ? 'instant' : 'smooth' });
      }
    }
    else if (game) heading.current?.focus();
    else trigger.current?.focus();
  }, [game, index, result, reduce]);

  function start(mode: QuizMode) {
    setHistory([]);
    setIndex(0);
    setGame({ mode, rounds: buildQuizQuestions(objects, mode, undefined, Date.now()) });
  }

  function answer(chosen: string) {
    if (!round) return;
    setHistory(previous => {
      if (previous.length !== index) return previous;
      const last = previous.at(-1);
      const evaluation = evaluateQuizChoice(chosen, round.correctAnswer, last?.nextStreak ?? 0, last?.nextScore ?? 0);
      return [...previous, { ...evaluation, chosen, correct: evaluation.isCorrect }];
    });
  }

  const waiting = loading && objects.length === 0;
  const isOrigin = game?.mode === 'where-from';
  const label = (value: string) => isOrigin ? translateCountry(value, lang) : translateCulture(value, lang);
  const place = art && translatePlace(art.place_of_origin, lang);
  const extraClues = art ? [
    translateEraName(art.era, lang),
    art.region !== 'Región por definir' ? translateCultureRegion(art.region, lang) : '',
    isOrigin ? art.museum.name : '',
  ].filter(Boolean) : [];
  const action = 'inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-[7px] px-4 text-sm font-medium';
  const card = 'group grid min-w-0 cursor-pointer grid-cols-[1fr_auto] items-center gap-x-4 rounded-[10px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] p-4 text-left hover:border-[var(--color-ink)] sm:p-5';
  return (
    <section id="mas-juegos" aria-labelledby="team-heading"
      className="scroll-mt-24 space-y-5 border-t border-[var(--color-border-strong)] pt-7 text-[var(--color-ink)]"
      onKeyDown={e => {
        if (profileOpen || !round || result || e.repeat || e.altKey || e.ctrlKey || e.metaKey || !/^[1-4]$/.test(e.key)) return;
        e.preventDefault();
        answer(round.options[Number(e.key) - 1]);
      }}>
      <h2 id="team-heading" className="font-display text-3xl sm:text-4xl">{t.heading}</h2>
      {waiting && <p role="status">{g.loading}</p>}
      <div hidden={!!game || profileOpen} className={game || profileOpen ? 'hidden' : 'grid gap-3 md:grid-cols-3'}>
        {games.map(([mode, kind, intro]) => {
          const content = <>
            <span className="font-display text-2xl leading-tight">{t[mode]}</span>
            <img alt="" src={figurineSrc(kind, 160)} className="row-span-3 h-20 w-14 object-contain" />
            <span className="mt-2 text-sm leading-relaxed text-[var(--color-ink-secondary)]">{t[intro]}</span>
            <span className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-[var(--color-accent)]">
              {mode === 'profile' ? t.discover : t.play}<ArrowRight aria-hidden="true" size={15} />
            </span>
          </>;
          return mode === 'profile'
            ? <Link key={mode} ref={profileTrigger} to="#perfil" className={card}>{content}</Link>
            : <button type="button" disabled={waiting} key={mode} data-game={mode} className={card}
                onClick={e => { trigger.current = e.currentTarget; start(mode); }}>{content}</button>;
        })}
      </div>
      {profileOpen && !waiting && <ExplorerProfileGame objects={objects} />}
      {!profileOpen && game && <div className="card-surface space-y-4 p-4 sm:p-6">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border)] pb-3">
          <p className="font-display text-2xl">{t[game.mode]}</p>
          <div className="flex items-center gap-4 font-mono text-xs">
            {game.rounds.length > 0 && <div className="text-center">
              {t.round} {Math.min(index + 1, game.rounds.length)}/{game.rounds.length}
              <RoundTrack total={game.rounds.length} index={index} history={history} />
            </div>}
            <span>{score} {t.score.toLowerCase()}</span>
          </div>
        </header>
        {art && round ? <motion.article key={art.id} data-artwork-id={art.id}
          initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduce ? 0 : 0.32, ease: [0.33, 0, 0, 1] }}
          className="grid items-start gap-4 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)] md:gap-x-7">
          <h3 id="team-question" ref={heading} tabIndex={-1}
            className="scroll-mt-24 font-display text-2xl leading-tight md:col-start-2 sm:text-3xl">
            {isOrigin ? t.originQuestion : t.cultureQuestion}
          </h3>
          <div className="space-y-2 md:col-start-1 md:row-span-2 md:row-start-1">
            <QuizFrame artwork={art} outcome={result ? result.correct ? 'correct' : 'wrong' : null} />
            <p className="text-sm text-[var(--color-ink-secondary)]"><strong>{t.hint}</strong> · {
              [isOrigin ? translateCulture(art.culture, lang) : translateMaterial(art.material, lang),
               translateEraSuffix(art.date_label, lang)].filter(Boolean).join(' · ')
            }</p>
            {!result && extraClues.length > 0 && <details className="text-sm text-[var(--color-ink-secondary)]">
              <summary className="min-h-11 cursor-pointer py-3 underline underline-offset-4">{t.moreClues}</summary>
              <p>{extraClues.join(' · ')}</p>
            </details>}
          </div>
          <div className="space-y-3">
            <QuizOptions questionId="team-question" options={round.options} chosen={result?.chosen ?? null}
              correct={option => option === round.correctAnswer} label={label} onAnswer={answer} />
            {!result && <p className="font-mono text-xs text-[var(--color-muted)]">{g.shortcutHint}</p>}
            <div role="status" aria-atomic="true">
              {result && <div className="space-y-2 border-l-2 border-[var(--color-accent)] pl-4">
                <p className="font-mono-label">{result.correct ? g.hit : g.miss} · {g.earned(result.pointsAwarded)}{result.nextStreak > 1 && ' · ' + g.streak(result.nextStreak)}</p>
                <h4 className="font-display text-xl">{localizedTitle(art, lang).text}</h4>
                <p className="text-sm leading-relaxed">
                  {!result.correct && t.picked(label(result.chosen))}{' '}
                  {isOrigin ? t.originRecord(place ?? '', label(round.correctAnswer))
                    : t.cultureRecord(art.museum.name, label(round.correctAnswer))}{' '}
                  {isOrigin ? g.kept(art.museum.name, translateCountry(art.museum.country, lang))
                    : place && extractOriginCountry(art.place_of_origin) && t.provenance(place)}
                </p>
                <p className="font-mono text-xs">{art.museum.name} · {art.inventory_number}</p>
              </div>}
            </div>
            {result && <div className="flex flex-wrap items-center justify-between gap-2">
              <Link className="inline-flex min-h-11 items-center text-sm underline" to={'/object/' + encodeURIComponent(art.id)}>{g.record}</Link>
              <button type="button" ref={advance} className={action + ' btn-journey-accent scroll-mb-4'} onClick={() => setIndex(index + 1)}>
                {index + 1 === game.rounds.length ? t.finish : t.next}<ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>}
          </div>
        </motion.article> : <div className="space-y-4">
          <h3 ref={heading} tabIndex={-1} className="scroll-mt-24 font-display text-3xl">{history.length ? t.result : t.unavailable}</h3>
          {!!history.length && <>
            <p>{t.summary(history.filter(r => r.correct).length, history.length, Math.max(...history.map(r => r.nextStreak)))}</p>
            <ol className="divide-y divide-[var(--color-border)]">
              {history.map((r, i) => {
                const q = game.rounds[i];
                const Icon = r.correct ? Check : X;
                return <li key={q.artwork.id} className="flex items-start gap-3 py-2">
                  <Icon size={18} aria-label={r.correct ? g.hit : g.miss} role="img" />
                  <span><Link className="underline" to={'/object/' + encodeURIComponent(q.artwork.id)}>{localizedTitle(q.artwork, lang).text}</Link>
                    <span className="block text-sm">{label(q.correctAnswer)}{!r.correct && ' · ' + t.picked(label(r.chosen))}</span>
                  </span>
                </li>;
              })}
            </ol>
          </>}
          <button type="button" className={action + ' btn-journey-accent'} onClick={() => start(game.mode)}>{g.restart}</button>
        </div>}
        <button type="button" className="min-h-11 cursor-pointer text-sm underline underline-offset-4" onClick={() => setGame(null)}>{t.back}</button>
      </div>}
    </section>
  );
}
