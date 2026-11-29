import { useId, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, FileCode2, FileText, Upload } from 'lucide-react';
import { downloadBlob } from '../../../lib/url-safety';
import {
  SAMPLE_MUSEUM_CSV,
  SAMPLE_MUSEUM_JSON,
  buildValidatorReportMarkdown,
  evaluateMuseumCollectionInput,
  validationTierLabel,
} from '../../../lib/museum-validator';
import { cn } from '../../../lib/utils';
import { useLanguage } from '../../context/LanguageContext';

// T-033 · validador abierto de Anghelo (daa612b), integrado en /museums#aportar-museos.

const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB

/**
 * Interactive 100% client-side CSV (RFC-4180) & JSON readiness validator
 * scoring museum records across the 5 Amatohtli editorial pillars (Bronce/Plata/Oro).
 */
export function CollectionValidator() {
  const { lang, tr } = useLanguage();
  const uid = useId();
  const fileId = `${uid}-file`;
  const textareaId = `${uid}-raw`;

  const [rawInput, setRawInput] = useState(SAMPLE_MUSEUM_CSV);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const { report, error } = useMemo(
    () => evaluateMuseumCollectionInput(rawInput, lang),
    [rawInput, lang]
  );
  const displayError = uploadError ?? error;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError(
        lang === 'en'
          ? 'The selected file exceeds the 2 MB browser limit.'
          : 'El archivo seleccionado supera el límite de 2 MB.'
      );
      return;
    }
    setUploadError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawInput(reader.result);
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  return (
    <section
      id="validador-museos"
      data-testid="collection-validator-section"
      aria-labelledby="validator-heading"
      className="card-surface p-6 sm:p-8 space-y-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--color-border)] pb-4">
        <div className="space-y-1 max-w-2xl">
          <p className="font-mono-label text-[var(--color-accent)]">
            [ {tr.validator.eyebrow} ]
          </p>
          <h3 id="validator-heading" className="font-display text-2xl font-medium text-[var(--color-ink)]">
            {tr.validator.title}
          </h3>
          <p className="text-xs leading-relaxed text-[var(--color-muted)]">
            {tr.validator.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="validator-sample-csv"
            onClick={() => setRawInput(SAMPLE_MUSEUM_CSV)}
            className="pressable rounded-[6px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-3 py-1.5 font-mono text-[11px] text-[var(--color-ink)] hover:border-[var(--color-ink)] cursor-pointer"
          >
            {tr.validator.loadSampleCsv}
          </button>
          <button
            type="button"
            data-testid="validator-sample-json"
            onClick={() => setRawInput(SAMPLE_MUSEUM_JSON)}
            className="pressable rounded-[6px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-3 py-1.5 font-mono text-[11px] text-[var(--color-ink)] hover:border-[var(--color-ink)] cursor-pointer"
          >
            {tr.validator.loadSampleJson}
          </button>
          {rawInput && (
            <button
              type="button"
              onClick={() => setRawInput('')}
              className="rounded-[6px] px-2.5 py-1.5 font-mono text-[11px] text-[var(--color-muted)] hover:text-[var(--color-ink)] cursor-pointer"
            >
              {tr.validator.clearBtn}
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Input controls */}
        <div className="lg:col-span-6 space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor={fileId}
              className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[var(--color-ink)]"
            >
              <Upload className="h-3.5 w-3.5 text-[var(--color-accent)]" aria-hidden="true" />
              <span>{tr.validator.fileLabel}</span>
            </label>
            <input
              id={fileId}
              data-testid="validator-file-input"
              type="file"
              accept=".csv,.json,text/csv,application/json"
              onChange={handleFileChange}
              className="block w-full rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-3 py-2 text-xs text-[var(--color-ink)] file:mr-3 file:rounded-[5px] file:border-0 file:bg-[var(--color-surface)] file:px-3 file:py-1 file:font-mono file:text-[11px] file:text-[var(--color-ink)] cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={textareaId}
              className="block font-mono text-[11px] font-semibold text-[var(--color-ink)]"
            >
              {tr.validator.pasteLabel}
            </label>
            <textarea
              id={textareaId}
              data-testid="validator-raw-input"
              rows={9}
              value={rawInput}
              onChange={(e) => {
                setUploadError(null);
                setRawInput(e.target.value);
              }}
              placeholder={tr.validator.pastePlaceholder}
              spellCheck={false}
              className="w-full rounded-[8px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] p-3 font-mono text-[11px] leading-relaxed text-[var(--color-ink)] focus:outline-none focus:border-[var(--color-ink)]"
            />
          </div>

          {displayError && (
            <p
              role="alert"
              className="rounded-[7px] border border-[var(--color-accent)]/40 bg-[var(--color-accent-soft)]/50 px-3 py-2 font-mono text-xs text-[var(--color-accent)]"
            >
              {displayError}
            </p>
          )}
        </div>

        {/* Right: Evaluation Scorecard & Downloads */}
        <div className="lg:col-span-6 space-y-4">
          {report ? (
            <div className="rounded-[10px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] p-5 space-y-5">
              <div className="grid grid-cols-3 gap-3 border-b border-[var(--color-border)] pb-4 text-center sm:text-left">
                <div>
                  <p className="font-mono text-[10px] uppercase text-[var(--color-muted)]">
                    {tr.validator.scoreLabel}
                  </p>
                  <p
                    data-testid="validator-score"
                    className="font-display text-3xl font-medium tabular-nums text-[var(--color-ink)]"
                  >
                    {report.score}/100
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase text-[var(--color-muted)]">
                    {tr.validator.tierLabel}
                  </p>
                  <span
                    data-testid="validator-tier"
                    className={cn(
                      'mt-1 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-xs font-semibold',
                      report.tier === 'Oro'
                        ? 'border-amber-600/40 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                        : report.tier === 'Plata'
                          ? 'border-slate-500/40 bg-slate-500/15 text-[var(--color-ink)]'
                          : 'border-[var(--color-accent)]/40 bg-[var(--color-accent)]/10 text-[var(--color-accent)]'
                    )}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{validationTierLabel(report.tier, lang)}</span>
                  </span>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase text-[var(--color-muted)]">
                    {tr.validator.recordsLabel}
                  </p>
                  <p className="font-display text-3xl font-medium tabular-nums text-[var(--color-ink)]">
                    {report.totalRecords}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                {report.pillars.map((pillar) => (
                  <div key={pillar.id} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                      <span className="text-[var(--color-ink)]">
                        {lang === 'en' ? pillar.labelEn : pillar.labelEs}
                      </span>
                      <span className="tabular-nums text-[var(--color-muted)]">
                        {pillar.score}% ({pillar.passedCount}/{pillar.totalCount})
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-surface)]">
                      <div
                        className="h-full bg-[var(--color-accent)] transition-all duration-300"
                        style={{ width: `${pillar.score}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {report.warnings.length > 0 && (
                <div className="rounded-[8px] border border-[var(--color-border)] bg-[var(--color-surface)]/55 p-3 space-y-1.5">
                  <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase text-[var(--color-accent)]">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {tr.validator.warningsLabel} ({report.warnings.length})
                    </span>
                  </p>
                  <ul className="space-y-1 text-[11px] leading-relaxed text-[var(--color-ink-secondary)]">
                    {report.warnings.map((w, idx) => (
                      <li key={idx}>• {w}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 border-t border-[var(--color-border)] pt-3">
                <button
                  type="button"
                  data-testid="validator-download-json"
                  onClick={() =>
                    downloadBlob(
                      JSON.stringify(report.harmonizedRecords, null, 2),
                      'application/json;charset=utf-8',
                      lang === 'en' ? 'amatohtli-harmonized.json' : 'amatohtli-armonizado.json'
                    )
                  }
                  className="btn-journey-accent coarse-target inline-flex h-10 items-center gap-1.5 rounded-[7px] px-4 text-xs font-medium cursor-pointer"
                >
                  <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tr.validator.downloadJson}</span>
                </button>
                <button
                  type="button"
                  data-testid="validator-download-md"
                  onClick={() =>
                    downloadBlob(
                      buildValidatorReportMarkdown(report, lang),
                      'text/markdown;charset=utf-8',
                      lang === 'en' ? 'amatohtli-validation.md' : 'amatohtli-validacion.md'
                    )
                  }
                  className="pressable coarse-target inline-flex h-10 items-center gap-1.5 rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-4 font-mono text-xs text-[var(--color-ink)] hover:border-[var(--color-ink)] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tr.validator.downloadMd}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex h-full min-h-[240px] items-center justify-center rounded-[10px] border border-dashed border-[var(--color-border-strong)] bg-[var(--color-canvas)] p-6 text-center text-xs text-[var(--color-muted)]">
              <div className="space-y-2 max-w-xs">
                <FileText className="mx-auto h-6 w-6 text-[var(--color-muted)]" aria-hidden="true" />
                <p>{tr.validator.pastePlaceholder}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
