import { useEffect, useState } from 'react';
import { Check, Layers } from 'lucide-react';
import { buildLocalThemesResponse, fetchThemes, type ThemesResponse } from '../../../lib/api';
import { cn } from '../../../lib/utils';
import { useCollection } from '../../context/CollectionContext';
import { useLanguage } from '../../context/LanguageContext';

/**
 * Multi-theme extension PoC showcase (R9 · AnexoAma26), reading GET /api/themes
 * with instant local deterministic fallback.
 */
export function MultiThemeShowcase() {
  const { objects } = useCollection();
  const { lang, tr } = useLanguage();

  const [data, setData] = useState<ThemesResponse>(() =>
    buildLocalThemesResponse(objects, lang)
  );
  const [selectedSlug, setSelectedSlug] = useState<string>('arte-precolombino');

  useEffect(() => {
    let cancelled = false;
    void fetchThemes(lang, objects).then((res) => {
      if (!cancelled) setData(res);
    });
    return () => {
      cancelled = true;
    };
  }, [lang, objects]);

  const activeTheme =
    data.themes.find((t) => t.slug === selectedSlug) ?? data.themes[0] ?? null;

  return (
    <section
      id="multi-tematica"
      data-testid="multi-theme-showcase"
      aria-labelledby="multi-theme-heading"
      className="card-surface p-6 sm:p-8 space-y-5"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--color-border)] pb-4">
        <div className="space-y-1 max-w-2xl">
          <p className="inline-flex items-center gap-1.5 font-mono-label text-[var(--color-accent)]">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            <span>[ {tr.themes.eyebrow} ]</span>
          </p>
          <h2 id="multi-theme-heading" className="font-display text-3xl font-medium text-[var(--color-ink)]">
            {tr.themes.title}
          </h2>
          <p className="text-xs leading-relaxed text-[var(--color-muted)]">
            {tr.themes.subtitle}
          </p>
        </div>
      </div>

      <div
        role="group"
        aria-label={tr.themes.title}
        className="grid gap-3 md:grid-cols-3"
      >
        {data.themes.map((theme) => {
          const selected = activeTheme?.slug === theme.slug;
          return (
            <button
              key={theme.slug}
              type="button"
              data-testid={`theme-card-${theme.slug}`}
              aria-pressed={selected}
              onClick={() => setSelectedSlug(theme.slug)}
              className={cn(
                'pressable rounded-[10px] border p-4 text-left transition-colors cursor-pointer space-y-2',
                selected
                  ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-canvas)]'
                  : 'border-[var(--color-border-strong)] bg-[var(--color-canvas)] text-[var(--color-ink)] hover:border-[var(--color-accent)]'
              )}
            >
              <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                <span
                  className={cn(
                    'rounded-[4px] border px-2 py-0.5 uppercase',
                    theme.status === 'active'
                      ? selected
                        ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                        : 'border-emerald-600/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : selected
                        ? 'border-white/25 bg-white/10 text-[#d4d1c9]'
                        : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-muted)]'
                  )}
                >
                  {theme.status === 'active' ? tr.themes.statusActive : tr.themes.statusPoc}
                </span>
                {theme.total_artworks > 0 && (
                  <span className="tabular-nums opacity-80">
                    {theme.total_artworks} · {theme.total_museums}{' '}
                    {lang === 'en' ? 'museums' : 'museos'}
                  </span>
                )}
              </div>
              <h3 className="font-display text-xl font-medium">{theme.title}</h3>
              <p
                className={cn(
                  'text-xs leading-relaxed',
                  selected ? 'text-[#d4d1c9]' : 'text-[var(--color-ink-secondary)]'
                )}
              >
                {theme.subtitle}
              </p>
            </button>
          );
        })}
      </div>

      {activeTheme && (
        <div className="rounded-[10px] border border-[var(--color-border)] bg-[var(--color-canvas)] p-5 grid gap-5 md:grid-cols-2">
          <div className="space-y-3">
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase text-[var(--color-muted)]">
                {tr.themes.policyLabel}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--color-ink)]">
                {activeTheme.curatorial_policy}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase text-[var(--color-muted)]">
                {tr.themes.inclusionLabel}
              </p>
              <ul className="mt-1 space-y-1 text-xs text-[var(--color-ink-secondary)]">
                {activeTheme.inclusion_criteria.map((c) => (
                  <li key={c} className="inline-flex items-start gap-1.5 mr-3">
                    <Check className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[var(--color-accent)]" aria-hidden="true" />
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase text-[var(--color-muted)]">
                {tr.themes.exclusionLabel}
              </p>
              <ul className="mt-1 space-y-1 text-xs text-[var(--color-ink-secondary)]">
                {activeTheme.exclusion_examples.map((ex) => (
                  <li key={ex}>• {ex}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase text-[var(--color-muted)]">
                {tr.themes.fieldsLabel}
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5 font-mono text-[10px]">
                {activeTheme.required_fields.map((f) => (
                  <span
                    key={f}
                    className="rounded border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2 py-0.5 text-[var(--color-ink)]"
                  >
                    {f}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
