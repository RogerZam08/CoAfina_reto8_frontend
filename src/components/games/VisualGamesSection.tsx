import { Suspense, lazy, useState } from 'react';
import { ArrowRight, Grid3X3, Layers, Link2 } from 'lucide-react';
import type { ArtworkObject } from '../../../lib/schema';
import { VISUAL_GAMES_COPY } from '../../../lib/copy-games';
import { useLanguage } from '../../context/LanguageContext';

type VisualGameKind = 'memorama' | 'match-piece' | 'museo-match';

const MemoramaGame = lazy(() => import('./MemoramaGame'));
const MatchPieceGame = lazy(() => import('./MatchPieceGame'));
const MuseoMatchGame = lazy(() => import('./MuseoMatchGame'));

export function VisualGamesSection({
  objects,
  loading = false,
}: {
  objects: readonly ArtworkObject[];
  loading?: boolean;
}) {
  const { lang } = useLanguage();
  const t = VISUAL_GAMES_COPY[lang];
  const [activeGame, setActiveGame] = useState<VisualGameKind | null>(null);

  const items = [
    { id: 'memorama', icon: Layers, copy: t.memorama },
    { id: 'match-piece', icon: Link2, copy: t.matchPiece },
    { id: 'museo-match', icon: Grid3X3, copy: t.museoMatch },
  ] as const;

  return (
    <section
      id="retos-visuales"
      data-testid="visual-games-section"
      aria-labelledby="visual-games-heading"
      className="scroll-mt-24 space-y-5 border-t border-[var(--color-border-strong)] pt-8 text-[var(--color-ink)]"
    >
      <div className="max-w-2xl space-y-1.5">
        <p className="font-mono-label text-[var(--color-accent)]">[ {t.eyebrow} ]</p>
        <h2 id="visual-games-heading" className="font-display text-3xl sm:text-4xl">
          {t.heading}
        </h2>
        <p className="text-sm leading-relaxed text-[var(--color-ink-secondary)]">{t.lead}</p>
      </div>

      {!activeGame ? (
        <div className="grid gap-3 md:grid-cols-3">
          {items.map(({ id, icon: Icon, copy }) => (
            <button
              key={id}
              type="button"
              disabled={loading && objects.length === 0}
              data-testid={`visual-launch-${id}`}
              onClick={() => setActiveGame(id)}
              className="group flex min-w-0 cursor-pointer flex-col justify-between gap-3 rounded-[10px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] p-4 text-left transition-colors hover:border-[var(--color-ink)] focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] sm:p-5"
            >
              <div className="space-y-2">
                <Icon className="h-5 w-5 text-[var(--color-accent)]" aria-hidden="true" />
                <span className="block font-display text-2xl leading-tight text-[var(--color-ink)]">
                  {copy.title}
                </span>
                <span className="block text-sm leading-relaxed text-[var(--color-ink-secondary)]">
                  {copy.intro}
                </span>
              </div>
              <span className="inline-flex min-h-6 items-center gap-2 text-sm font-medium text-[var(--color-accent)]">
                {copy.play}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </button>
          ))}
        </div>
      ) : (
        <Suspense
          fallback={
            <div
              role="status"
              className="card-surface h-48 animate-pulse rounded-[12px] bg-[var(--color-surface)]/50"
            />
          }
        >
          {activeGame === 'memorama' && (
            <MemoramaGame objects={objects} lang={lang} onBack={() => setActiveGame(null)} />
          )}
          {activeGame === 'match-piece' && (
            <MatchPieceGame objects={objects} lang={lang} onBack={() => setActiveGame(null)} />
          )}
          {activeGame === 'museo-match' && (
            <MuseoMatchGame objects={objects} lang={lang} onBack={() => setActiveGame(null)} />
          )}
        </Suspense>
      )}
    </section>
  );
}
