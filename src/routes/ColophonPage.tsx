import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { primarySourceLink } from '../../lib/attribution';
import { useCollection } from '../context/CollectionContext';
import { useLanguage } from '../context/LanguageContext';
import { siteCopy } from '../../lib/copy-site';
import { safeExternalUrl } from '../../lib/url-safety';

export function ColophonPage() {
  const { lang } = useLanguage();
  const t = siteCopy(lang).colophon;
  const { objects, curatedObjects, loading, syncing, syncFailed, retrySync } = useCollection();
  const perMuseum = [...objects.reduce((m, work) => m.set(work.museum.name, (m.get(work.museum.name) ?? 0) + 1), new Map<string, number>())]
    .sort((x, y) => y[1] - x[1]);
  const sources = new Map(objects.map(work => [work.museum.id, work]));
  const licenses = [...new Set(objects.map(work => work.license?.replace(/^CC0 1\.0$/, 'CC0')).filter(Boolean))].sort();
  const linked = objects.filter(work => work.wikidata_qid).length;
  const complete = !loading && !syncing && !syncFailed && curatedObjects !== null;

  const catalogLabel = complete ? t.worksCount(objects.length)
    : loading || syncing ? t.loading : t.unavailable;

  return (
    <article data-testid="colophon-page" className="mx-auto max-w-5xl space-y-9 px-4 py-8 text-[var(--color-ink)] sm:px-6 lg:px-8">
      <header className="space-y-3">
        <p className="font-mono-label text-[var(--color-accent)]">{t.eyebrow}</p>
        <h1 className="type-section">{t.title}</h1>
        <p className="max-w-[65ch] text-base leading-relaxed">{t.intro}</p>
      </header>

      <section className="space-y-3 border-t border-[var(--color-border)] pt-5">
        <h2 className="font-display text-3xl">{t.sourcesTitle}</h2>
        <p>{t.sourcesHint}</p>
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          {[...sources.values()].map(work => {
            const source = work.museum.id === 'birmingham'
              ? { href: 'https://www.artsbma.org/collection/urn-representing-cosijo-the-god-of-rain/', institutional: true }
              : primarySourceLink(work);
            const safeHref = safeExternalUrl(source.href);
            return (
              <li key={work.museum.id}>
                {safeHref ? (
                  <a
                    className="underline underline-offset-4"
                    href={safeHref}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {work.museum.name}{!source.institutional && t.commonsFile}
                  </a>
                ) : (
                  <span>{work.museum.name}{!source.institutional && t.commonsFile}</span>
                )}
              </li>
            );
          })}
        </ul>
        <p className="max-w-[65ch] leading-relaxed"><strong>{t.licensesLabel}</strong> {licenses.length > 0 && t.licensesFound(licenses.join(', '))}{t.licensesNote}</p>
        <p className="max-w-[65ch] leading-relaxed"><strong>{t.ownLicenseLabel}</strong> {t.ownLicense}</p>
      </section>

      <div className="grid gap-5 sm:grid-cols-2">
        <section className="space-y-2">
          <h2 className="font-display text-2xl">{t.knownTitle}</h2>
          <p className="leading-relaxed">{t.knownBody}</p>
        </section>
        <section className="space-y-2">
          <h2 className="font-display text-2xl">{t.missingTitle}</h2>
          <p className="leading-relaxed">{t.missingBody}</p>
        </section>
      </div>

      <section aria-label={t.scopeAria} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="card-surface space-y-2 p-5">
            <h2 className="font-display text-2xl">{t.museumsTitle}</h2>
            <p className="font-display text-3xl tabular-nums">{complete ? t.museumsCount(sources.size) : catalogLabel}</p>
            {complete && (
              <ul className="space-y-0.5 text-sm">
                {perMuseum.map(([name, n]) => <li key={name} className="flex justify-between gap-4"><span>{name}</span><span className="tabular-nums">{n}</span></li>)}
              </ul>
            )}
          </div>
          <div className="card-surface space-y-2 p-5">
            <h2 className="font-display text-2xl">{t.syncedTitle}</h2>
            <p className="font-display text-3xl tabular-nums">{catalogLabel}</p>
            {complete && <p>{t.syncedDetail(sources.size, linked, objects.length)}</p>}
            {syncFailed && <button className="underline underline-offset-4" onClick={retrySync}>{t.retry}</button>}
          </div>
        </div>
        <Link to="/collection" className="btn-journey-accent inline-flex min-h-11 items-center gap-2 rounded-lg px-4">{t.explore} <ArrowRight size={16} aria-hidden="true" /></Link>
      </section>

      <section className="space-y-2 border-t border-[var(--color-border)] pt-5">
        <h2 className="font-display text-2xl">{t.teamTitle}</h2>
        <p className="max-w-[65ch] leading-relaxed">{t.teamBody} {t.teamGames}</p>
      </section>
    </article>
  );
}
