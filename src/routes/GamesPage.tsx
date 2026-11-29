import { TeamGames } from '../components/TeamGames';
import { useMemo, useState } from 'react';
import { Search, Sparkles } from 'lucide-react';
import { useCollection } from '../context/CollectionContext';
import { answerFromCollectionData } from '../../lib/collection';
import { GeoCulturaGame } from '../components/GeoCulturaGame';
import { VisualGamesSection } from '../components/games/VisualGamesSection';
import { useLanguage } from '../context/LanguageContext';
import { COPY_GAMES } from '../../lib/copy-games';

export function GamesPage() {
  const { objects, loading } = useCollection();
  const { lang } = useLanguage();
  const t = COPY_GAMES[lang].page;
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
      <TeamGames objects={objects} loading={loading} />
      <VisualGamesSection objects={objects} loading={loading} />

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
