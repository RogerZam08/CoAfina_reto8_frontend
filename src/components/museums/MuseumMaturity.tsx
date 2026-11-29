import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { useMemo } from 'react';
import { MATURITY_FIELDS, museumMaturity } from '../../../lib/museum-maturity';
import { siteCopy } from '../../../lib/copy-site';
import { useCollection } from '../../context/CollectionContext';
import { useLanguage } from '../../context/LanguageContext';

/**
 * T-081 · «Madurez de publicación» por museo, la tarjeta del equipo (6190b68) con las cifras
 * del catálogo cargado. Cada barra es un recuento real de obras; la brecha mayor se nombra.
 */
export function MuseumMaturity() {
  const { lang } = useLanguage();
  const t = siteCopy(lang).openData.maturity;
  const { objects } = useCollection();
  const rows = useMemo(() => museumMaturity(objects), [objects]);
  if (rows.length === 0) return null;

  return (
    <div data-testid="museum-maturity" className="space-y-4">
      <div className="max-w-3xl space-y-1.5">
        <h3 className="font-display text-2xl font-medium text-[var(--color-ink)]">{t.title}</h3>
        <p className="text-base leading-relaxed text-[var(--color-ink-secondary)] text-pretty">{t.lead}</p>
      </div>

      <ul className="grid gap-4 md:grid-cols-2">
        {rows.map((row) => (
          <li
            key={row.id}
            data-testid={`maturity-card-${row.id}`}
            className="card-surface flex flex-col gap-5 p-5 sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h4 className="font-display text-xl font-medium leading-tight text-[var(--color-ink)]">{row.name}</h4>
                <p className="mt-0.5 font-mono text-xs text-[var(--color-muted)]">
                  {row.country} · {t.works(row.total)}
                </p>
              </div>
              <p className="shrink-0 text-right">
                <span className="block font-display text-3xl font-medium tabular-nums text-[var(--color-ink)]">
                  {row.average}%
                </span>
                <span className="block font-mono text-xs text-[var(--color-muted)]">{t.average}</span>
              </p>
            </div>

            <dl className="space-y-2.5">
              {MATURITY_FIELDS.map((field) => (
                <div key={field}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                    <dt className="text-[var(--color-ink-secondary)]">{t.fields[field]}</dt>
                    <dd className="font-mono text-xs tabular-nums text-[var(--color-ink)]">
                      {row.pct[field]}%{' '}
                      <span className="text-[var(--color-muted)]">· {t.have(row.have[field], row.total)}</span>
                    </dd>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[var(--color-surface)]" aria-hidden="true">
                    <div
                      className={field === row.weakest && row.pct[field] < 100 ? 'h-full bg-[var(--color-accent)]' : 'h-full bg-[var(--color-ink)]'}
                      style={{ width: `${row.pct[field]}%` }}
                    />
                  </div>
                </div>
              ))}
            </dl>

            <div className="rounded-[6px] border border-[var(--color-border)] bg-[var(--color-canvas)] p-3">
              {row.pct[row.weakest] < 100 ? (
                <>
                  <p className="font-mono text-xs uppercase tracking-[0.08em] text-[var(--color-accent)]">
                    {t.priority} · {t.priorityLine(t.fields[row.weakest], row.pct[row.weakest])}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--color-ink-secondary)] text-pretty">
                    {t.advice[row.weakest]}
                  </p>
                </>
              ) : (
                <p className="text-sm leading-relaxed text-[var(--color-ink-secondary)]">{t.allComplete}</p>
              )}
            </div>

            <Link
              to={`/collection?museum=${encodeURIComponent(row.id)}`}
              className="inline-flex min-h-11 items-center gap-1.5 self-start font-mono text-sm text-[var(--color-ink)] hover:text-[var(--color-accent)] hover:underline"
            >
              <span>{t.openMuseum(row.name)}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
