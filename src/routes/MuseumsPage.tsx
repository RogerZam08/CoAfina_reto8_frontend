import { MUSEUM_IDS, MUSEUMS, type MuseumId } from '../../lib/museums';
import { FieldComparison } from '../components/museums/FieldComparison';
import { extractFacets } from '../../lib/collection';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Building2,
  ChevronDown,
  Database,
  FlaskConical,
  Scale,
} from 'lucide-react';
import { useCollection } from '../context/CollectionContext';
import { CollectionValidator } from '../components/museums/CollectionValidator';
import { OpenDataSourcesSection } from '../components/museums/OpenDataSourcesSection';
import { runViewTransition } from '../../lib/view-transition';
import { PassingBarTitle, ScrollPaintedText } from '../components/motion/ScrollPaintedText';
import { cn } from '../../lib/utils';

import type { ArtworkObject } from '../../lib/schema';
import type { AppLang } from '../../lib/i18n';
import { siteCopy, type SampleStats } from '../../lib/copy-site';
import { localizedTitle, translateCountry, translateEraSuffix, translateMaterial, translatePlace } from '../../lib/i18n-data';
import { translateRegionLabel } from '../../lib/i18n';
import { useLanguage } from '../context/LanguageContext';

// Estructura y color de cada capítulo; los textos viven en lib/copy-site.ts (ES/EN).
const RECOMMENDATION_CHAPTERS: readonly {
  id: 'cap-1' | 'cap-2' | 'cap-3';
  bgClass: string;
  dark?: boolean;
  items: readonly ('rec-01' | 'rec-02' | 'rec-03' | 'rec-04' | 'rec-05' | 'rec-06' | 'rec-07' | 'rec-08' | 'rec-09')[];
}[] = [
  { id: 'cap-1', bgClass: 'bg-[#ede5db] text-[#141413]', items: ['rec-01', 'rec-02', 'rec-03'] },
  { id: 'cap-2', bgClass: 'bg-[#f7f6f2] text-[#141413]', items: ['rec-04', 'rec-05', 'rec-06'] },
  { id: 'cap-3', bgClass: 'bg-[#171c24] text-[#f4f3ee]', dark: true, items: ['rec-07', 'rec-08', 'rec-09'] },
];

const TALLER_EXPERIMENTS = [
  { id: 'exp-01', to: '/object/rietberg-2025-936' },
  { id: 'exp-02', to: '/games#geografia' },
  { id: 'exp-03', to: '/collection' },
  { id: 'exp-04', to: '/home' },
] as const;

type MuseumsCopy = ReturnType<typeof siteCopy>['museums'];

function published(value: string | null | undefined, missing: string) {
  const text = value?.trim();
  return !text || /^(?:no publicad|fecha desconocida$|origen sin especificar$|material no especificado$|desconocid[oa]$)/i.test(text)
    ? missing : text;
}

function regionAndCulture(piece: ArtworkObject, lang: AppLang, c: MuseumsCopy['comparator']) {
  const missing = c.missing;
  const region = piece.region && piece.region !== 'Región por definir' ? translateRegionLabel(piece.region, lang) : missing;
  const culture = piece.culture && piece.culture !== 'Cultura sin atribución' ? piece.culture : missing;
  if (region === missing && culture === missing) return missing;
  if (region === missing) return `${c.regionPrefix}: ${missing} · ${culture}`;
  if (culture === missing) return `${region} · ${c.culturePrefix}: ${missing}`;
  return `${region} · ${culture}`;
}

function comparisonFields(lang: AppLang, c: MuseumsCopy['comparator']): { field: string; read: (piece: ArtworkObject) => string }[] {
  const missing = c.missing;
  return [
    { field: c.fields.originalTitle, read: p => p.title_original
      ? `«${p.title_original}» (${p.title_original_lang.toUpperCase()})${p.title_original.includes('?') ? ` · ${c.uncertain}` : ''}` : missing },
    { field: c.fields.dating, read: p => {
      const label = translateEraSuffix(published(p.date_label, missing), lang);
      if (['rietberg-2025-614', 'rietberg-2025-616', 'rietberg-2025-424'].includes(p.id)) return `${label} · ${c.datingCorrected}`;
      return p.date_start === null && label !== missing ? `${label} · ${c.rangeStartMissing}` : label;
    } },
    { field: c.fields.region, read: p => regionAndCulture(p, lang, c) },
    { field: c.fields.place, read: p => {
      const place = published(p.place_of_origin, missing);
      return place === missing ? place : translatePlace(place, lang);
    } },
    { field: c.fields.material, read: p => {
      const material = published(p.material, missing);
      return material === missing ? material : translateMaterial(material, lang);
    } },
    { field: c.fields.dimensions, read: p => /de ancho$/i.test(p.dimensions)
      ? `${lang === 'en' ? p.dimensions.replace(/ de ancho$/i, ' wide') : p.dimensions} · ${c.partialMeasure}` : published(p.dimensions, missing) },
    { field: c.fields.qid, read: p => published(p.wikidata_qid, missing) },
    { field: c.fields.provenance, read: p => p.provenance?.map(item => `${item.period}: ${item.event}`).join(' · ') || missing },
  ];
}

export function MuseumsPage() {
  const { lang, tr } = useLanguage();
  const t = siteCopy(lang).museums;
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();
  const { objects, curatedObjects } = useCollection();

  const museums = useMemo(() => extractFacets(objects).museums, [objects]);

  const [openRecId, setOpenRecId] = useState<string | null>('rec-01');

  const [selectedIds, setSelectedIds] = useState<Partial<Record<MuseumId, string>>>({
    rietberg: 'rietberg-2025-614',
    cleveland: 'cleveland-1962-32',
  });
  const groups = useMemo(() => MUSEUM_IDS.map(id => ({
    id, name: MUSEUMS[id].name, pieces: objects.filter(piece => piece.museum.id === id),
  })).filter(group => group.pieces.length > 0), [objects]);
  const selections = groups.map(group => ({
    ...group, piece: group.pieces.find(piece => piece.id === selectedIds[group.id]) ?? group.pieces[0],
  }));

  const scorecard = useMemo(() => {
    const total = objects.length || 1;
    const withCatalog = objects.filter((o) => Boolean(o.source_url)).length;
    const withDates = objects.filter((o) => o.date_start !== null).length;
    const withDimensions = objects.filter((o) => Boolean(o.dimensions)).length;
    const withWikidata = objects.filter((o) => Boolean(o.wikidata_qid)).length;
    return [
      {
        label: t.scorecard.catalog,
        pct: Math.round((withCatalog / total) * 100),
        count: `${withCatalog}/${objects.length}`,
      },
      {
        label: t.scorecard.dates,
        pct: Math.round((withDates / total) * 100),
        count: `${withDates}/${objects.length}`,
      },
      {
        label: t.scorecard.dimensions,
        pct: Math.round((withDimensions / total) * 100),
        count: `${withDimensions}/${objects.length}`,
      },
      {
        label: t.scorecard.wikidata,
        pct: Math.round((withWikidata / total) * 100),
        count: `${withWikidata}/${objects.length}`,
      },
    ];
  }, [objects, t]);

  const fields = useMemo(() => comparisonFields(lang, t.comparator), [lang, t.comparator]);
  const sampleStats: SampleStats | null = curatedObjects ? {
    total: curatedObjects.length,
    qid: curatedObjects.filter(work => work.wikidata_qid).length,
    amazonia: curatedObjects.filter(work => work.region === 'Amazonía').length,
    cc0: curatedObjects.filter(work => work.license === 'CC0').length,
  } : null;

  return (
    <div className="bg-[var(--color-canvas)] text-[var(--color-ink)]">
      {/* Editorial intro + live scorecard */}
      <div className="mx-auto max-w-6xl space-y-7 px-4 py-6 sm:space-y-12 sm:px-6 sm:py-12 lg:px-8">
        <header className="grid gap-8 border-b border-[var(--color-border)] pb-8 lg:grid-cols-12 lg:items-start">
          <div className="space-y-5 lg:col-span-7">
            <p className="font-mono-label text-[var(--color-muted)]">
              {t.eyebrow}
            </p>
            <PassingBarTitle
              as="h1"
              className="type-section text-[var(--color-ink)]"
            >
              {t.heroTitle}
            </PassingBarTitle>
            <p className="max-w-prose text-base leading-relaxed text-[var(--color-ink-secondary)]">
              {t.heroDek}
            </p>
            <nav aria-label={t.onThisPage} className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-medium">
              {[
                { id: 'recomendaciones-museos', label: t.navRecommendations },
                { id: 'equivalencias-metadatos', label: t.navEquivalences },
                ...(selections.length > 0 ? [{ id: 'comparador-de-museos', label: t.navComparator }] : []),
                { id: 'portal-datos-abiertos', label: t.navOpenData },
                { id: 'aportar-museos', label: t.navValidator },
              ].map(({ id, label }) => (
                <a
                  key={id}
                  href={`#${id}`}
                  className="inline-flex min-h-11 items-center underline decoration-[var(--color-border-strong)] underline-offset-4 hover:decoration-current"
                >
                  {label}
                </a>
              ))}
            </nav>
          </div>

          <aside
            aria-labelledby="connected-heading"
            data-testid="connected-institutions-card"
            className="card-surface space-y-4 p-5 lg:col-span-5"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[var(--color-border)] pb-3">
              <h2 id="connected-heading" className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-ink)]">
                <Database className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
                <span>{t.connected.title}</span>
              </h2>
              <span className="rounded-[5px] bg-[var(--color-surface)] px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[var(--color-ink)]">
                {t.connected.works(objects.length)}
              </span>
            </div>
            <ul className="space-y-2.5">
              {museums.map((m) => (
                <li key={m.id}>
                  <Link
                    to={`/collection?museum=${encodeURIComponent(m.id)}`}
                    aria-label={t.connected.openMuseum(m.name, m.count)}
                    className="flex min-h-11 items-center justify-between gap-3 rounded-[7px] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3 py-2.5 hover:border-[var(--color-ink)]"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Building2 className="h-3.5 w-3.5 shrink-0 text-[var(--color-muted)]" aria-hidden="true" />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-[var(--color-ink)]">{m.name}</span>
                        <span className="block font-mono text-[10px] text-[var(--color-muted)]">
                          {translateCountry(MUSEUMS[m.id].country, lang)}
                        </span>
                      </span>
                    </span>
                    <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-[var(--color-accent)]">
                      {m.count} →
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </aside>
        </header>

        <section aria-labelledby="scorecard-heading" className="space-y-4">
          <div className="flex items-end justify-between gap-4 border-b border-[var(--color-border)] pb-3">
            <div>
              <p className="font-mono-label text-[var(--color-muted)]">
                {t.auditEyebrow}
              </p>
              <h2 id="scorecard-heading" className="mt-1 font-display text-3xl font-medium">
                {t.auditTitle(objects.length)}
              </h2>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {scorecard.map((item) => (
              <div key={item.label} className="card-surface p-5 space-y-3">
                <div className="flex items-baseline justify-between">
                  <span className="font-display text-4xl font-medium tabular-nums">
                    {item.pct}%
                  </span>
                  <span className="font-mono text-xs text-[var(--color-muted)] tabular-nums">
                    {item.count}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-surface)]">
                  <div
                    className="h-full bg-[var(--color-ink)]"
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
                <p className="text-xs text-[var(--color-ink-secondary)]">{item.label}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="max-w-4xl space-y-5">
          <ScrollPaintedText className="font-display text-2xl leading-[1.45] sm:text-3xl">
            {t.lead}
          </ScrollPaintedText>
          <div className="pt-1">
            <Link
              data-testid="museums-guided-btn"
              to="/home?visita=guiada"
              className="btn-journey-accent inline-flex h-11 items-center gap-2 rounded-[8px] px-5 text-sm font-medium cursor-pointer"
            >
              <span>{t.guidedBtn}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      {/* 9 Recommendations in 3 AA Chapters + Proof Chips (Fix 11) */}
      <section
        id="recomendaciones-museos"
        tabIndex={-1}
        aria-labelledby="recommendations-heading"
        data-testid="museums-faq-accordion"
        className="scroll-mt-20"
      >
        <h2 id="recommendations-heading" className="sr-only">
          {t.recommendationsHeading}
        </h2>
        {RECOMMENDATION_CHAPTERS.map((chapter) => {
          const chapterCopy = t.recs[chapter.id];
          return (
          <div
            key={chapter.id}
            className={`border-y border-black/10 py-14 sm:py-16 ${chapter.bgClass}`}
          >
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-6">
              <div className="space-y-1.5">
                <p
                  className={`font-mono-label ${
                    chapter.dark ? 'text-[#f07465]' : 'text-[var(--color-accent)]'
                  }`}
                >
                  [ {chapterCopy.tag} ]
                </p>
                <h3 className="font-display text-3xl font-medium leading-[1.06] sm:text-4xl">
                  {chapterCopy.title}
                </h3>
              </div>

              <div
                className={`divide-y border-y ${
                  chapter.dark ? 'divide-white/15 border-white/15' : 'divide-black/12 border-black/12'
                }`}
              >
                {chapter.items.map((recId) => {
                  const rec = { id: recId, ...t.recs[recId] };
                  const isOpen = openRecId === rec.id;
                  const panelId = `panel-${rec.id}`;
                  return (
                    <div key={rec.id} className="py-1">
                      <button
                        type="button"
                        data-testid={`faq-trigger-${rec.id}`}
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => setOpenRecId((cur) => (cur === rec.id ? null : rec.id))}
                        className="flex w-full items-center justify-between gap-4 py-4 text-left focus-visible:outline-2 focus-visible:outline-[#b52f21] cursor-pointer"
                      >
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 min-w-0">
                          <span className="font-display text-xl font-medium leading-snug sm:text-2xl">
                            {rec.q}
                          </span>
                          <span
                            data-testid={`faq-proof-${rec.id}`}
                            className={cn(
                              'inline-flex items-center rounded-[5px] border px-2 py-0.5 font-mono text-[10px] font-medium whitespace-nowrap',
                              chapter.dark
                                ? 'border-[#f07465]/40 bg-[#f07465]/12 text-[#f7f6f2]'
                                : 'border-black/15 bg-black/[0.05] text-[#3f3d39]'
                            )}
                          >
                            {typeof rec.proof === 'string' ? rec.proof : sampleStats ? rec.proof(sampleStats) : t.loadingSample}
                          </span>
                        </div>
                        <ChevronDown
                          aria-hidden="true"
                          className={cn(
                            'h-5 w-5 shrink-0 transition-transform duration-200',
                            isOpen && 'rotate-180'
                          )}
                        />
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            id={panelId}
                            role="region"
                            initial={prefersReduced ? false : { opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
                            transition={{
                              duration: prefersReduced ? 0 : 0.28,
                              ease: [0.33, 0, 0, 1],
                            }}
                            className="overflow-hidden"
                          >
                            <p
                              className={`pb-5 text-sm leading-relaxed w-3/4 lg:w-1/2 ${
                                chapter.dark ? 'text-[#d4d1c9]' : 'text-[#3f3d39]'
                              }`}
                            >
                              {rec.a}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          );
        })}
      </section>

      {/* FIX 10b (NEW SECTION): "COMPARADOR DE MUSEOS" + Schema Equivalence Table + Taller */}
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 space-y-14">
        {selections.length > 0 && (
          <section
            id="comparador-de-museos"
            tabIndex={-1}
            data-testid="museum-comparator"
            aria-labelledby="comparator-heading"
            className="scroll-mt-20 card-surface p-6 sm:p-8 space-y-6"
          >
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--color-border)] pb-4">
              <div className="space-y-1">
                <p className="inline-flex items-center gap-1.5 font-mono-label text-[var(--color-accent)]">
                  <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.comparator.eyebrow}</span>
                </p>
                <h2 id="comparator-heading" className="font-display text-3xl font-medium">
                  {t.comparator.title}
                </h2>
              </div>
              <p className="max-w-md text-xs leading-relaxed text-[var(--color-muted)]">
                {t.comparator.hint}
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {selections.map(({ id, name, pieces, piece }) => (
                <div key={id} className="min-w-0 space-y-1.5">
                  <label htmlFor={`select-${id}-piece`} className="block text-sm font-semibold">
                    {t.comparator.selectLabel(name, pieces.length)}
                  </label>
                  <select id={`select-${id}-piece`} data-testid={`comparator-select-${id}`}
                    value={piece.id}
                    onChange={event => setSelectedIds({ ...selectedIds, [id]: event.target.value })}
                    className="h-11 w-full rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-3 text-base">
                    {pieces.map(item => (
                      <option key={item.id} value={item.id}>
                        {localizedTitle(item, lang).text} ({item.culture}{item.inventory_number && ` · ${t.comparator.inv} ${item.inventory_number}`})
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
            <FieldComparison headingId="comparator-heading" regionLabel={t.comparator.regionLabel} fieldLabel={t.comparator.fieldLabel}
              columns={selections.map(group => group.name)}
              rows={fields.map(({ field, read }) => ({ field, values: selections.map(({ piece }) => read(piece)) }))} />
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {selections.map(({ id, name, piece }) => (
                <Link key={id} to={`/object/${encodeURIComponent(piece.id)}`}
                  className="text-sm text-[var(--color-accent)] underline underline-offset-4">
                  {t.comparator.openRecord(name, localizedTitle(piece, lang).text)}
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Schema Equivalence Table */}
        <section
          id="equivalencias-metadatos"
          tabIndex={-1}
          aria-labelledby="equivalence-heading"
          className="scroll-mt-20 space-y-4"
        >
          <div>
            <p className="font-mono-label text-[var(--color-muted)]">
              {t.equivalences.eyebrow}
            </p>
            <h2 id="equivalence-heading" className="mt-1 font-display text-3xl font-medium">
              {t.equivalences.title}
            </h2>
          </div>

          <FieldComparison headingId="equivalence-heading" regionLabel={t.equivalences.regionLabel} fieldLabel={t.equivalences.fieldLabel}
            columns={[...MUSEUM_IDS.map(id => MUSEUMS[id].name), t.equivalences.metColumn, t.equivalences.ruleColumn]}
            rows={t.equivalences.rows.map(row => ({
              field: row.amatohtli,
              values: [...MUSEUM_IDS.map(id => row[id] ?? t.equivalences.undocumented), row.met, row.rule],
            }))} />
        </section>

        <OpenDataSourcesSection />

        <section
          id="aportar-museos"
          aria-labelledby="aportar-heading"
          className="scroll-mt-20 border-t border-[var(--color-border)] pt-12 space-y-4"
        >
          <div className="max-w-3xl space-y-2">
            <p className="font-mono-label text-[var(--color-muted)]">{t.contribute.eyebrow}</p>
            <h2 id="aportar-heading" className="font-display text-3xl font-medium">
              {t.contribute.title}
            </h2>
            <p className="text-sm leading-relaxed text-[var(--color-ink-secondary)]">
              {t.contribute.body}
            </p>
          </div>
          <CollectionValidator />
        </section>

        {/* Taller */}
        <section
          aria-labelledby="taller-heading"
          data-testid="museums-taller"
          className="border-t border-[var(--color-border)] pt-12 space-y-5"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="inline-flex items-center gap-1.5 font-mono-label text-[var(--color-muted)]">
                <FlaskConical className="h-3.5 w-3.5 text-[var(--color-accent)]" aria-hidden="true" />
                <span>{t.workshop.eyebrow}</span>
              </p>
              <h2 id="taller-heading" className="font-display text-3xl font-medium">
                {t.workshop.title}
              </h2>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-[var(--color-muted)]">
              {t.workshop.hint}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {TALLER_EXPERIMENTS.map((expDef, idx) => {
              const exp = { ...expDef, ...t.workshop.items[expDef.id] };
              return (
              <div
                key={exp.id}
                className="rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface)]/55 p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <p className="font-mono text-[10px] tracking-[0.12em] text-[var(--color-accent)]">
                    {t.workshop.experiment(idx + 1)}
                  </p>
                  <h3 className="font-display text-xl font-medium text-[var(--color-ink)]">
                    {exp.name}
                  </h3>
                  <p className="text-xs leading-relaxed text-[var(--color-ink-secondary)]">
                    {exp.tests}
                  </p>
                </div>
                <Link
                  to={exp.to}
                  onClick={(e) => {
                    e.preventDefault();
                    runViewTransition(() => navigate(exp.to), 'forward');
                  }}
                  className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--color-ink)] hover:text-[var(--color-accent)] hover:underline"
                >
                  <span>{exp.cta}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
              );
            })}
          </div>
        </section>

        {/* Closing invitation (Decision Log #1: 'forward' intent so /map starts cleanly at top) */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] bg-[#141413] p-6 sm:p-8 text-[#f7f6f2]">
          <div className="space-y-1 max-w-xl">
            <p className="font-mono-label text-[#f07465]">{t.closing.eyebrow}</p>
            <p className="font-display text-2xl font-medium">
              {t.closing.title}
            </p>
          </div>
          <Link
            to="/map"
            onClick={(e) => {
              e.preventDefault();
              runViewTransition(() => navigate('/map'), 'forward');
            }}
            className="btn-journey-accent inline-flex h-11 items-center gap-2 rounded-[8px] px-5 text-sm font-medium"
          >
            <span>{t.closing.cta}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
