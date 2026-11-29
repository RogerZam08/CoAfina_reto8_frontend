import { ExternalLink } from 'lucide-react';
import { datasetStatusLabel, openDatasetSources, type DatasetStatus } from '../../../lib/open-datasets';
import { siteCopy } from '../../../lib/copy-site';
import { useLanguage } from '../../context/LanguageContext';
import { cn } from '../../../lib/utils';
import { safeExternalUrl } from '../../../lib/url-safety';

/**
 * T-033 · Portal de datos abiertos y «Acerca de / Fuentes del reto»
 * (trabajo de Jorge Ortega, 66dcbb1). Cada fuente dice si está integrada, en integración
 * o solo evaluada; nada evaluado se presenta como parte de la muestra.
 */
const STATUS_TONE: Record<DatasetStatus, string> = {
  integrada: 'border-[var(--color-ink)] text-[var(--color-ink)]',
  'por-api': 'border-[var(--color-ink)] text-[var(--color-ink)]',
  'en-integracion': 'border-[var(--color-accent)] text-[var(--color-accent)]',
  evaluada: 'border-[var(--color-border-strong)] text-[var(--color-muted)]',
};

/** Los rótulos de cada enlace viven en lib/copy-site.ts (`openData.links`, mismo orden). */
const CHALLENGE_HREFS = [
  'https://docs.google.com/document/d/1j3tZ9cQ2uQCjePdvnopcKzJEbNQBt5gBmCgrl-dJ3zU/edit?usp=sharing',
  'https://tinyurl.com/AnexoAma26',
  'https://meta.wikimedia.org/wiki/Wiki_Loves_Collective_Memories',
  'https://w.wiki/QwUw',
  'https://atlas-textil.cultura.gob.mx/',
  'https://github.com/BrandoLightx23/AMATOHTLI_FRONTEND',
] as const;

export function OpenDataSourcesSection() {
  const { lang } = useLanguage();
  const t = siteCopy(lang).openData;
  return (
    <section
      id="portal-datos-abiertos"
      aria-labelledby="open-data-portal-heading"
      data-testid="museums-open-data-portal"
      className="scroll-mt-20 space-y-8 border-t border-[var(--color-border)] pt-14"
    >
      <div className="max-w-3xl space-y-2">
        <p className="font-mono-label text-[var(--color-muted)]">{t.eyebrow}</p>
        <h2 id="open-data-portal-heading" className="font-display text-3xl font-medium text-balance sm:text-4xl">
          {t.title}
        </h2>
        <p className="text-base leading-relaxed text-[var(--color-ink-secondary)] text-pretty">
          {t.intro}
        </p>
      </div>

      <ul className="space-y-3 md:hidden" aria-label={t.caption}>
        {openDatasetSources(lang).map((src) => {
          const safeSrcUrl = safeExternalUrl(src.url);
          return (
          <li key={src.id} className="card-surface space-y-3 p-4 [overflow-wrap:anywhere]">
            {safeSrcUrl ? (
              <a
                href={safeSrcUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-start gap-1.5 py-2 text-base font-medium text-[var(--color-ink)] underline underline-offset-4"
              >
                <span>{src.name}</span>
                <ExternalLink className="mt-1 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>
            ) : (
              <span className="inline-flex min-h-11 items-start gap-1.5 py-2 text-base font-medium text-[var(--color-ink)]">{src.name}</span>
            )}
            <p className="text-sm leading-relaxed text-[var(--color-ink-secondary)] text-pretty">{src.description}</p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <span className={cn('inline-flex rounded-[5px] border px-2 py-0.5 font-mono text-xs font-semibold', STATUS_TONE[src.status])}>
                {datasetStatusLabel(src.status, lang)}
              </span>
              <span className="font-mono text-xs text-[var(--color-muted)]">{src.channel}</span>
            </div>
            <p className="text-sm text-[var(--color-ink-secondary)]">
              {src.license} · {src.format} · <span className="tabular-nums">{src.approx_size}</span>
            </p>
          </li>
          );
        })}
      </ul>

      <div
        tabIndex={0}
        role="region"
        aria-label={t.caption}
        className="card-surface hidden overflow-x-auto focus-visible:outline-2 focus-visible:outline-[var(--color-accent)] md:block"
      >
        <table className="w-full min-w-[760px] border-collapse text-left text-sm">
          <caption id="open-datasets-caption" className="sr-only">
            {t.caption}
          </caption>
          <thead>
            <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface)] font-mono text-xs uppercase text-[var(--color-muted)]">
              <th scope="col" className="w-[44%] px-4 py-3">{t.colSource}</th>
              <th scope="col" className="px-4 py-3">{t.colStatus}</th>
              <th scope="col" className="px-4 py-3">{t.colLicense}</th>
              <th scope="col" className="px-4 py-3">{t.colFormat}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border)]">
            {openDatasetSources(lang).map((src) => {
              const safeSrcUrl = safeExternalUrl(src.url);
              return (
              <tr key={src.id} className="align-top">
                <th scope="row" className="px-4 py-3.5 font-normal">
                  {safeSrcUrl ? (
                    <a
                      href={safeSrcUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-start gap-1.5 font-medium text-[var(--color-ink)] hover:text-[var(--color-accent)] hover:underline"
                    >
                      <span>{src.name}</span>
                      <ExternalLink className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="inline-flex items-start gap-1.5 font-medium text-[var(--color-ink)]">{src.name}</span>
                  )}
                  <p className="mt-1 max-w-md text-[var(--color-ink-secondary)] text-pretty">{src.description}</p>
                </th>
                <td className="px-4 py-3.5">
                  <span
                    className={cn(
                      'inline-flex whitespace-nowrap rounded-[5px] border px-2 py-0.5 font-mono text-xs font-semibold',
                      STATUS_TONE[src.status]
                    )}
                  >
                    {datasetStatusLabel(src.status, lang)}
                  </span>
                  <p className="mt-1.5 font-mono text-xs text-[var(--color-muted)]">{src.channel}</p>
                </td>
                <td className="px-4 py-3.5 text-[var(--color-ink-secondary)]">{src.license}</td>
                <td className="px-4 py-3.5 text-[var(--color-muted)]">
                  {src.format}
                  <span className="mt-1 block tabular-nums">{src.approx_size}</span>
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div id="acerca-de" className="grid gap-8 lg:grid-cols-12" data-testid="museums-acerca">
        <div className="lg:col-span-7 space-y-4 text-base leading-relaxed text-[var(--color-ink-secondary)]">
          <h3 className="font-display text-2xl font-medium text-[var(--color-ink)]">{t.aboutTitle}</h3>
          <p>
            {t.about1[0]}<span className="text-[var(--color-ink)]">{t.about1[1]}</span>{t.about1[2]}
          </p>
          <p>{t.purposesIntro}</p>
          <ol className="list-decimal space-y-2 pl-5">
            <li>{t.purpose1}</li>
            <li>
              {t.purpose2[0]}<span className="text-[var(--color-ink)]">{t.purpose2[1]}</span>{t.purpose2[2]}
            </li>
            <li>{t.purpose3}</li>
          </ol>
          <p className="text-sm text-[var(--color-muted)]">
            {t.credits}
          </p>
        </div>
        <div className="lg:col-span-5 space-y-3">
          <h3 className="font-display text-xl font-medium text-[var(--color-ink)]">{t.linksTitle}</h3>
          <ul className="space-y-1 text-sm">
            {CHALLENGE_HREFS.map((href, index) => {
              const safeHref = safeExternalUrl(href);
              if (!safeHref) return null;
              return (
              <li key={href}>
                <a
                  href={safeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1.5 text-[var(--color-accent)] underline-offset-4 hover:underline"
                >
                  <span>{t.links[index]}</span>
                  <ExternalLink className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                </a>
              </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
