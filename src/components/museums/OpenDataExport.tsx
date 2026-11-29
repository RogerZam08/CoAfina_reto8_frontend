import { useMemo, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { EXPORT_FORMATS, buildExport, type ExportFormat } from '../../../lib/exporters';
import { siteCopy } from '../../../lib/copy-site';
import { useCollection } from '../../context/CollectionContext';
import { useLanguage } from '../../context/LanguageContext';

/**
 * T-067 · Descarga del catálogo cargado en JSON, CSV, GeoJSON y Markdown (idea de Anghelo, f54e985).
 * El archivo se arma en el navegador con `lib/exporters.ts`; no hay llamada al servidor.
 */
export function OpenDataExport() {
  const { lang } = useLanguage();
  const t = siteCopy(lang).openData.export;
  const { objects, loading } = useCollection();
  const [status, setStatus] = useState('');
  const lastStatus = useRef('');

  const stats = useMemo(
    () => ({
      museums: new Set(objects.map((o) => o.museum.id)).size,
      withCoords: objects.filter((o) => o.coordinates).length,
    }),
    [objects]
  );
  const ready = objects.length > 0;

  const announce = (message: string) => {
    // Un mensaje repetido se vuelve a anunciar si cambia algo invisible.
    const text = message === lastStatus.current ? `${message} ` : message;
    lastStatus.current = text;
    setStatus(text);
  };

  const download = (format: ExportFormat) => {
    try {
      const file = buildExport(format, objects, lang);
      const url = URL.createObjectURL(new Blob([file.content], { type: file.mime }));
      const link = Object.assign(document.createElement('a'), { href: url, download: file.filename });
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      announce(t.done(file.filename, file.count));
    } catch {
      announce(t.failed);
    }
  };

  return (
    <div
      data-testid="open-data-export"
      aria-labelledby="open-data-export-heading"
      role="group"
      className="card-surface space-y-4 p-5 sm:p-6"
    >
      <div className="max-w-3xl space-y-1.5">
        <h3 id="open-data-export-heading" className="font-display text-2xl font-medium text-[var(--color-ink)]">
          {t.title}
        </h3>
        <p className="text-base leading-relaxed text-[var(--color-ink-secondary)] text-pretty">
          {ready ? t.lead(objects.length, stats.museums) : loading ? t.loading : t.empty}
        </p>
      </div>

      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {EXPORT_FORMATS.map((format) => {
          const copy = t.formats[format];
          return (
            <li key={format}>
              <button
                type="button"
                disabled={!ready}
                onClick={() => download(format)}
                aria-label={t.download(copy.label)}
                data-testid={`export-${format}`}
                className="coarse-target group flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 rounded-[8px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] px-4 py-3 text-left hover:bg-[var(--color-ink)] hover:text-[var(--color-canvas)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-[var(--color-canvas)] disabled:hover:text-[var(--color-ink)]"
              >
                <span className="min-w-0">
                  <span className="block font-mono text-sm font-semibold">{copy.label}</span>
                  <span className="block text-sm text-[var(--color-ink-secondary)] group-hover:text-inherit group-disabled:text-[var(--color-ink-secondary)]">
                    {copy.hint}
                  </span>
                </span>
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>

      <p role="status" aria-live="polite" className="min-h-5 font-mono text-xs text-[var(--color-ink)]">
        {status}
      </p>

      <ul className="space-y-1 text-sm leading-relaxed text-[var(--color-muted)]">
        <li>{t.licenseNote}</li>
        <li>{t.missingNote}</li>
        {ready && <li>{t.coordsNote(stats.withCoords, objects.length)}</li>}
      </ul>
    </div>
  );
}
