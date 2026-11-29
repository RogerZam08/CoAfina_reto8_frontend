import { Link, useNavigate } from 'react-router';
import {
  ArrowLeft,
  BookOpen,
  Building2,
  Database,
  FileCheck2,
  HardDrive,
  Scale,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import {
  LEGAL_TABS,
  getLegalSectionCopy,
  type LegalSection,
  type TableSpec,
} from '../../lib/copy-legal';
import { runViewTransition } from '../../lib/view-transition';
import { cn } from '../../lib/utils';

export type { LegalSection };

function getSectionIcon(section: LegalSection) {
  if (section === 'copyright') return Scale;
  if (section === 'privacy') return ShieldCheck;
  return FileCheck2;
}

function LegalDataTable({ table }: { table: TableSpec }) {
  return (
    <div className="card-surface table-wrapper focus-visible:outline-2 focus-visible:outline-[var(--color-accent)]">
      <table className="w-full min-w-[620px] border-collapse text-left text-xs sm:text-sm">
        <caption className="border-b border-[var(--color-border)] bg-[var(--color-surface)]/55 px-4 py-3 text-left font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--color-muted)]">
          {table.caption}
        </caption>
        <thead>
          <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface)]/40">
            {table.headers.map((header) => (
              <th
                key={header}
                scope="col"
                className="px-4 py-3 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--color-ink)]"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-border)]/80">
          {table.rows.map((row) => (
            <tr key={row[0]} className="align-top hover:bg-[var(--color-surface)]/25">
              {row.map((cell, cellIdx) => (
                <td
                  key={`${row[0]}-${cellIdx}`}
                  className={cn(
                    'px-4 py-3 leading-relaxed',
                    cellIdx === 0
                      ? 'font-mono text-[12px] font-medium text-[var(--color-ink)]'
                      : 'text-[var(--color-ink-secondary)]'
                  )}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function LegalPage({ section }: { section: LegalSection }) {
  const { lang } = useLanguage();
  const navigate = useNavigate();

  const copy = getLegalSectionCopy(section, lang);
  const SectionIcon = getSectionIcon(section);

  // T-057: el título de la pestaña lo fija AppShell por ruta e idioma (lib/route-titles.ts).

  return (
    <div data-testid={`legal-page-${section}`} className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/home"
          onClick={(e) => {
            e.preventDefault();
            runViewTransition(() => navigate('/home'), 'back');
          }}
          className="inline-flex items-center gap-2 font-mono text-xs text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{lang === 'en' ? 'Back to Amatohtli' : 'Volver a Amatohtli'}</span>
        </Link>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1 font-mono text-[11px] text-[var(--color-muted)]">
          <HardDrive className="h-3 w-3 text-[var(--color-accent)]" aria-hidden="true" />
          <span>{copy.updated}</span>
        </span>
      </div>

      <header className="card-surface p-6 sm:p-8 space-y-5">
        <div className="space-y-2.5">
          <p className="inline-flex items-center gap-2 font-mono-label text-[var(--color-accent)]">
            <SectionIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>[ {copy.eyebrow} ]</span>
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.025em] text-[var(--color-ink)]">
            {copy.title}
          </h1>
          <p className="max-w-3xl text-sm sm:text-base leading-relaxed text-[var(--color-ink-secondary)]">
            {copy.lead}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          {copy.highlights.map((chip) => (
            <span
              key={chip}
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--color-border)] bg-[var(--color-canvas)] px-2.5 py-1 font-mono text-[11px] text-[var(--color-ink-secondary)]"
            >
              <Sparkles className="h-3 w-3 text-[var(--color-accent)]" aria-hidden="true" />
              <span>{chip}</span>
            </span>
          ))}
        </div>

        <nav
          aria-label={lang === 'en' ? 'Legal documents' : 'Documentos legales'}
          className="grid grid-cols-1 gap-2 border-t border-[var(--color-border)] pt-4 sm:grid-cols-3"
        >
          {LEGAL_TABS.map((tab) => {
            const isActive = tab.id === section;
            const TabIcon = getSectionIcon(tab.id);
            return (
              <Link
                key={tab.id}
                to={tab.path}
                aria-current={isActive ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  if (!isActive) {
                    runViewTransition(() => navigate(tab.path), 'forward');
                  }
                }}
                className={cn(
                  'pressable flex flex-col gap-1 rounded-[8px] border px-3.5 py-2.5 transition-colors',
                  isActive
                    ? 'border-[var(--color-accent)] bg-[var(--color-accent-soft)]/55 text-[var(--color-ink)]'
                    : 'border-[var(--color-border)] bg-[var(--color-canvas)] text-[var(--color-ink-secondary)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-ink)]'
                )}
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-ink)]">
                  <TabIcon
                    className={cn(
                      'h-3.5 w-3.5 shrink-0',
                      isActive ? 'text-[var(--color-accent)]' : 'text-[var(--color-muted)]'
                    )}
                    aria-hidden="true"
                  />
                  <span>{tab.label[lang]}</span>
                </span>
                <span className="text-[11px] leading-snug text-[var(--color-muted)]">
                  {tab.shortDesc[lang]}
                </span>
              </Link>
            );
          })}
        </nav>
      </header>

      <div className="space-y-5">
        {copy.blocks.map((block, idx) => (
          <div key={block.id} className="space-y-5">
            <section
              aria-labelledby={`legal-heading-${section}-${block.id}`}
              className="card-surface p-6 sm:p-7 space-y-3"
            >
              <p className="font-mono-label text-[var(--color-accent)]">[ {block.tag} ]</p>
              <h2
                id={`legal-heading-${section}-${block.id}`}
                className="font-display text-2xl font-medium text-[var(--color-ink)]"
              >
                {block.title}
              </h2>

              <div className="space-y-3 text-sm leading-relaxed text-[var(--color-ink-secondary)]">
                {block.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>

              {block.bullets && block.bullets.length > 0 && (
                <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-[var(--color-ink-secondary)]">
                  {block.bullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
              )}

              {block.callout && (
                <div className="rounded-[8px] border border-[var(--color-border-strong)] bg-[var(--color-surface)]/65 px-4 py-3 text-xs leading-relaxed text-[var(--color-ink)]">
                  {block.callout}
                </div>
              )}
            </section>

            {copy.table && copy.tablePositionAfterIndex === idx && (
              <LegalDataTable table={copy.table} />
            )}
          </div>
        ))}
      </div>

      <section
        aria-label={lang === 'en' ? 'Related catalog tools' : 'Accesos relacionados del catálogo'}
        className="card-surface flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 font-mono-label text-[var(--color-muted)]">
            <Database className="h-3.5 w-3.5 text-[var(--color-accent)]" aria-hidden="true" />
            <span>{lang === 'en' ? 'TRANSPARENT ARCHIVE' : 'ARCHIVO TRANSPARENTE'}</span>
          </p>
          <p className="text-xs sm:text-sm text-[var(--color-ink-secondary)]">
            {lang === 'en'
              ? 'See the open data sources, the metadata equivalences and the client-side museum validator.'
              : 'Consulta los datasets abiertos, esquemas de atribución por museo y el validador local.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            to="/collection"
            onClick={(e) => {
              e.preventDefault();
              runViewTransition(() => navigate('/collection'), 'forward');
            }}
            className="pressable inline-flex items-center gap-1.5 rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-3.5 py-2 text-xs font-medium text-[var(--color-ink)] hover:border-[var(--color-ink)]"
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{lang === 'en' ? 'Explore collection' : 'Explorar colección'}</span>
          </Link>
          <Link
            to="/museums"
            onClick={(e) => {
              e.preventDefault();
              runViewTransition(() => navigate('/museums'), 'forward');
            }}
            className="pressable inline-flex items-center gap-1.5 rounded-[7px] bg-[var(--color-primary)] px-3.5 py-2 text-xs font-medium text-[var(--color-canvas)] hover:bg-[var(--color-primary-hover)]"
          >
            <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{lang === 'en' ? 'For Museums & API' : 'Para los museos y API'}</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
