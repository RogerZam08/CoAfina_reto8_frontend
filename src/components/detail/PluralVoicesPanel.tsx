import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { BookOpen, Globe2, MessageSquarePlus, Send, Users } from 'lucide-react';
import {
  ContributionApiError,
  fetchContributions,
  postContribution,
  safeExternalUrl,
  type ContributionItem,
  type ContributionType,
} from '../../../lib/api';
import type { ArtworkObject } from '../../../lib/schema';
import { cn } from '../../../lib/utils';
import { useLanguage } from '../../context/LanguageContext';

const CONTRIBUTION_LABELS: Record<ContributionType, string> = {
  contexto_cultural: 'Contexto cultural',
  nombre_originario: 'Nombre en lengua originaria',
  correccion_ficha: 'Corrección de ficha',
  memoria_oral: 'Memoria oral / comunitaria',
};

const LANGUAGE_OPTIONS = [
  { code: 'nah', label: 'Náhuatl (nah)' },
  { code: 'qu', label: 'Quechua (qu)' },
  { code: 'yua', label: 'Maya yucateco (yua)' },
  { code: 'zap', label: 'Zapoteco (zap)' },
  { code: 'mix', label: 'Mixteco (mix)' },
  { code: 'pua', label: 'Purépecha (pua)' },
  { code: 'arn', label: 'Mapudungun (arn)' },
  { code: 'gn', label: 'Guaraní (gn)' },
  { code: 'es', label: 'Español (es)' },
  { code: 'en', label: 'English (en)' },
] as const;

interface PluralVoicesPanelProps {
  artwork: ArtworkObject;
  onIndigenousNamesChange?: (items: ContributionItem[]) => void;
}

/**
 * Variante 3 — Voces Plurales y Repatriación Digital:
 * Contrasta el registro institucional del museo custodio con el contexto de origen
 * y habilita aportes comunitarios verificables (GET/POST /api/artworks/:id/contributions).
 */
export function PluralVoicesPanel({ artwork, onIndigenousNamesChange }: PluralVoicesPanelProps) {
  const { tr } = useLanguage();
  const uid = useId();
  const autorInputRef = useRef<HTMLInputElement | null>(null);
  const contenidoInputRef = useRef<HTMLTextAreaElement | null>(null);
  const urlInputRef = useRef<HTMLInputElement | null>(null);
  const onIndigenousNamesChangeRef = useRef(onIndigenousNamesChange);
  onIndigenousNamesChangeRef.current = onIndigenousNamesChange;

  const [allItems, setAllItems] = useState<ContributionItem[]>([]);
  const [source, setSource] = useState<'live' | 'local'>('local');
  const [loading, setLoading] = useState(true);
  const [filterTipo, setFilterTipo] = useState<string | null>(null);
  const [filterIdioma, setFilterIdioma] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [autorNombre, setAutorNombre] = useState('');
  const [comunidadRol, setComunidadRol] = useState('');
  const [tipo, setTipo] = useState<ContributionType>('contexto_cultural');
  const [idioma, setIdioma] = useState('es');
  const [contenido, setContenido] = useState('');
  const [referenciaUrl, setReferenciaUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Synced post-interaction errors (only set on blur or failed submit, cleared on input)
  const [autorError, setAutorError] = useState<string | null>(null);
  const [contenidoError, setContenidoError] = useState<string | null>(null);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [liveErrorAnnouncement, setLiveErrorAnnouncement] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setFeedbackMsg(null);
    setSubmitError(null);
    void fetchContributions(artwork.id, { signal: controller.signal }).then((res) => {
      if (controller.signal.aborted) return;
      setAllItems(res.items);
      setSource(res.source);
      setLoading(false);
    });
    return () => {
      controller.abort();
    };
  }, [artwork.id]);

  useEffect(() => {
    onIndigenousNamesChangeRef.current?.(
      allItems.filter((item) => item.tipo === 'nombre_originario')
    );
  }, [allItems]);

  const items = useMemo(() => {
    if (!filterTipo && !filterIdioma) return allItems;
    return allItems.filter((item) => {
      if (filterTipo && item.tipo !== filterTipo) return false;
      if (filterIdioma && (item.idioma ?? '').toLowerCase() !== filterIdioma.toLowerCase()) {
        return false;
      }
      return true;
    });
  }, [allItems, filterTipo, filterIdioma]);

  const validateAutor = (val: string) =>
    val.trim().length < 2
      ? 'Escribe un nombre o colectivo (mínimo 2 caracteres).'
      : null;

  const validateContenido = (val: string) =>
    val.trim().length < 8
      ? 'Describe el aporte cultural con al menos 8 caracteres.'
      : null;

  const validateUrl = (val: string) => {
    const trimmed = val.trim();
    if (!trimmed) return null;
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:'
        ? null
        : 'Usa una URL completa con https:// o http://.';
    } catch {
      return 'Formato de enlace inválido. Ejemplo: https://museo.org/ficha';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errAutor = validateAutor(autorNombre);
    const errContenido = validateContenido(contenido);
    const errUrl = validateUrl(referenciaUrl);

    setAutorError(errAutor);
    setContenidoError(errContenido);
    setUrlError(errUrl);

    if (errAutor || errContenido || errUrl) {
      setLiveErrorAnnouncement(errAutor ?? errContenido ?? errUrl ?? 'Revisa los campos marcados.');
      if (errAutor) autorInputRef.current?.focus();
      else if (errContenido) contenidoInputRef.current?.focus();
      else if (errUrl) urlInputRef.current?.focus();
      return;
    }

    setLiveErrorAnnouncement('');
    setSubmitting(true);
    setFeedbackMsg(null);
    setSubmitError(null);
    try {
      const res = await postContribution(artwork.id, {
        autor_nombre: autorNombre.trim(),
        comunidad_o_rol: comunidadRol.trim() || undefined,
        tipo,
        idioma: idioma.trim() || 'es',
        contenido: contenido.trim(),
        referencia_url: referenciaUrl.trim() || undefined,
      });
      setAllItems((prev) => [res.item, ...prev]);
      setSource(res.source);
      setAutorNombre('');
      setComunidadRol('');
      setContenido('');
      setReferenciaUrl('');
      setAutorError(null);
      setContenidoError(null);
      setUrlError(null);
      setFormOpen(false);
      setFeedbackMsg(
        res.source === 'live'
          ? 'Aporte guardado en el registro comunitario del backend.'
          : 'Aporte guardado localmente en tu navegador (modo respaldo offline).'
      );
    } catch (err) {
      const msg =
        err instanceof ContributionApiError
          ? err.message
          : 'No se pudo registrar el aporte. Intenta nuevamente.';
      setSubmitError(msg);
      setLiveErrorAnnouncement(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const autorId = `${uid}-autor`;
  const autorErrorId = `${uid}-autor-err`;
  const comunidadId = `${uid}-comunidad`;
  const tipoId = `${uid}-tipo`;
  const idiomaId = `${uid}-idioma`;
  const contenidoId = `${uid}-contenido`;
  const contenidoHintId = `${uid}-contenido-hint`;
  const contenidoErrorId = `${uid}-contenido-err`;
  const urlId = `${uid}-url`;
  const urlHintId = `${uid}-url-hint`;
  const urlErrorId = `${uid}-url-err`;

  return (
    <section
      id="voces-plurales"
      data-testid="plural-voices-panel"
      aria-labelledby="plural-voices-heading"
      className="deferred-section rounded-[14px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] p-6 sm:p-8 space-y-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--color-border)] pb-4">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 font-mono-label text-[var(--color-accent)]">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            <span>[ {tr.pluralVoices.eyebrow} ]</span>
          </p>
          <h2 id="plural-voices-heading" className="font-display text-3xl font-medium text-[var(--color-ink)]">
            {tr.pluralVoices.title}
          </h2>
        </div>

        <button
          type="button"
          data-testid="toggle-contribution-form-btn"
          aria-expanded={formOpen}
          onClick={() => setFormOpen((v) => !v)}
          className="btn-journey-accent coarse-target inline-flex h-10 items-center gap-2 rounded-[8px] px-4 text-xs font-medium cursor-pointer"
        >
          <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
          <span>{formOpen ? tr.pluralVoices.closeForm : tr.pluralVoices.openForm}</span>
        </button>
      </div>

      {/* Single polite live region for dynamic validation error announcements */}
      <div aria-live="polite" className="visually-hidden">
        {liveErrorAnnouncement}
      </div>

      {/* Dual perspective contrast */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface)]/55 p-4 space-y-2">
          <div className="flex items-center justify-between font-mono text-[10px] text-[var(--color-muted)]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-ink)]">
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              {tr.pluralVoices.custodianLabel}
            </span>
            <span>{artwork.title_original_lang.toUpperCase()}</span>
          </div>
          <p
            lang={artwork.title_original ? artwork.title_original_lang : 'es'}
            className="font-display text-lg font-medium text-[var(--color-ink)]"
          >
            {artwork.title_original ?? artwork.title_es}
          </p>
          <p className="text-xs leading-relaxed text-[var(--color-ink-secondary)]">
            Conservada en <strong>{artwork.museum.name}</strong> ({artwork.museum.city ?? artwork.museum.country}), inventario{' '}
            <span className="font-mono">{artwork.inventory_number}</span>. Crédito institucional: {artwork.credits}.
          </p>
        </div>

        <div className="rounded-[10px] border border-[var(--color-accent)]/30 bg-[var(--color-accent-soft)]/35 p-4 space-y-2">
          <div className="flex items-center justify-between font-mono text-[10px] text-[var(--color-accent)]">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
              {tr.pluralVoices.originLabel}
            </span>
            <span>{artwork.region.toUpperCase()}</span>
          </div>
          <p className="font-display text-lg font-medium text-[var(--color-ink)]">
            Tradición {artwork.culture} · {artwork.place_of_origin}
          </p>
          <p className="text-xs leading-relaxed text-[var(--color-ink-secondary)]">
            Horizonte: {artwork.era} ({artwork.date_label}). Amatohtli abre este espacio para que investigadores locales, comunidades descendientes y docentes aporten nombres propios, uso ritual o contexto que suele omitirse en los inventarios externos.
          </p>
        </div>
      </div>

      {/* Contribution Form */}
      {formOpen && (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          noValidate
          data-testid="contribution-form"
          aria-labelledby="plural-voices-heading"
          className="rounded-[10px] border border-[var(--color-ink)] bg-[var(--color-canvas)] p-5 space-y-4"
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1 text-xs">
              <label
                htmlFor={autorId}
                className="block font-mono text-[10px] uppercase text-[var(--color-muted)]"
              >
                Nombre o colectivo <span aria-hidden="true">*</span>
              </label>
              <input
                ref={autorInputRef}
                id={autorId}
                name="autor_nombre"
                type="text"
                required
                minLength={2}
                value={autorNombre}
                aria-invalid={autorError ? 'true' : 'false'}
                aria-describedby={autorError ? autorErrorId : undefined}
                onChange={(e) => {
                  setAutorNombre(e.target.value);
                  if (autorError) setAutorError(null);
                }}
                onBlur={() => {
                  if (autorNombre.length > 0) setAutorError(validateAutor(autorNombre));
                }}
                placeholder="Ej. Colectivo Ñuu Savi"
                className={cn(
                  'h-10 w-full rounded-[6px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] px-3 text-base sm:text-xs text-[var(--color-ink)]',
                  autorError && 'user-invalid-fallback'
                )}
              />
              {autorError && (
                <p id={autorErrorId} className="text-[11px] font-medium text-[var(--color-accent)]">
                  <span role="img" aria-label="Error">❌</span> {autorError}
                </p>
              )}
            </div>

            <div className="space-y-1 text-xs">
              <label
                htmlFor={comunidadId}
                className="block font-mono text-[10px] uppercase text-[var(--color-muted)]"
              >
                Comunidad o rol
              </label>
              <input
                id={comunidadId}
                name="comunidad_o_rol"
                type="text"
                value={comunidadRol}
                onChange={(e) => setComunidadRol(e.target.value)}
                placeholder="Ej. Cronista local, arqueología"
                className="h-10 w-full rounded-[6px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] px-3 text-base sm:text-xs text-[var(--color-ink)]"
              />
            </div>

            <div className="space-y-1 text-xs">
              <label
                htmlFor={tipoId}
                className="block font-mono text-[10px] uppercase text-[var(--color-muted)]"
              >
                Tipo de aporte
              </label>
              <select
                id={tipoId}
                name="tipo"
                value={tipo}
                onChange={(e) => setTipo(e.target.value as ContributionType)}
                className="h-10 w-full rounded-[6px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] px-2.5 text-base sm:text-xs text-[var(--color-ink)]"
              >
                {Object.entries(CONTRIBUTION_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1 text-xs">
              <label
                htmlFor={idiomaId}
                className="block font-mono text-[10px] uppercase text-[var(--color-muted)]"
              >
                Idioma / lengua originaria
              </label>
              <select
                id={idiomaId}
                name="idioma"
                value={idioma}
                onChange={(e) => setIdioma(e.target.value)}
                className="h-10 w-full rounded-[6px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] px-2.5 text-base sm:text-xs text-[var(--color-ink)]"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1 text-xs">
            <label
              htmlFor={contenidoId}
              className="block font-mono text-[10px] uppercase text-[var(--color-muted)]"
            >
              Aporte cultural, denominación originaria o corrección <span aria-hidden="true">*</span>
            </label>
            <p id={contenidoHintId} className="text-[11px] text-[var(--color-muted)]">
              Mínimo 8 caracteres. Indica contexto de uso, nombre originario o corrección verificable.
            </p>
            <textarea
              ref={contenidoInputRef}
              id={contenidoId}
              name="contenido"
              required
              minLength={8}
              rows={3}
              value={contenido}
              aria-invalid={contenidoError ? 'true' : 'false'}
              aria-describedby={
                contenidoError ? `${contenidoHintId} ${contenidoErrorId}` : contenidoHintId
              }
              onChange={(e) => {
                setContenido(e.target.value);
                if (contenidoError) setContenidoError(null);
              }}
              onBlur={() => {
                if (contenido.length > 0) setContenidoError(validateContenido(contenido));
              }}
              placeholder="Comparte el contexto de uso, nombre en lengua originaria o observación sobre la pieza…"
              className={cn(
                'w-full resize-y rounded-[6px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] p-3 text-base sm:text-xs text-[var(--color-ink)]',
                contenidoError && 'user-invalid-fallback'
              )}
            />
            {contenidoError && (
              <p id={contenidoErrorId} className="text-[11px] font-medium text-[var(--color-accent)]">
                <span role="img" aria-label="Error">❌</span> {contenidoError}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex-1 space-y-1 text-xs">
              <label
                htmlFor={urlId}
                className="block font-mono text-[10px] uppercase text-[var(--color-muted)]"
              >
                Referencia o fuente (opcional URL)
              </label>
              <p id={urlHintId} className="text-[11px] text-[var(--color-muted)]">
                Formato opcional: https://institucion.org/recurso
              </p>
              <input
                ref={urlInputRef}
                id={urlId}
                name="referencia_url"
                type="url"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                value={referenciaUrl}
                aria-invalid={urlError ? 'true' : 'false'}
                aria-describedby={urlError ? `${urlHintId} ${urlErrorId}` : urlHintId}
                onChange={(e) => {
                  setReferenciaUrl(e.target.value);
                  if (urlError) setUrlError(null);
                }}
                onBlur={() => {
                  if (referenciaUrl.length > 0) setUrlError(validateUrl(referenciaUrl));
                }}
                placeholder="https://..."
                className={cn(
                  'h-10 w-full rounded-[6px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] px-3 text-base sm:text-xs text-[var(--color-ink)]',
                  urlError && 'user-invalid-fallback'
                )}
              />
              {urlError && (
                <p id={urlErrorId} className="text-[11px] font-medium text-[var(--color-accent)]">
                  <span role="img" aria-label="Error">❌</span> {urlError}
                </p>
              )}
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="btn-journey-accent coarse-target inline-flex h-10 items-center justify-center gap-1.5 rounded-[7px] px-4 text-xs font-medium cursor-pointer disabled:opacity-45"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{submitting ? tr.pluralVoices.submitting : tr.pluralVoices.submit}</span>
            </button>
          </div>
          {submitError && (
            <p
              role="alert"
              data-testid="contribution-submit-error"
              className="rounded-[7px] border border-[var(--color-accent)]/45 bg-[var(--color-accent-soft)]/55 px-3 py-2 text-xs font-medium text-[var(--color-accent)]"
            >
              {submitError}
            </p>
          )}
        </form>
      )}

      {feedbackMsg && (
        <p role="status" className="font-mono text-xs text-[var(--color-accent)]">
          {feedbackMsg}
        </p>
      )}

      {/* Community Notes List + Indigenous Language Filter Chips */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
            <button
              type="button"
              aria-pressed={filterTipo === null && filterIdioma === null}
              onClick={() => {
                setFilterTipo(null);
                setFilterIdioma(null);
              }}
              className={cn(
                'rounded-[5px] border px-2 py-0.5 cursor-pointer',
                filterTipo === null && filterIdioma === null
                  ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-canvas)]'
                  : 'border-[var(--color-border)] bg-[var(--color-canvas)] text-[var(--color-muted)]'
              )}
            >
              Todos
            </button>
            <button
              type="button"
              data-testid="filter-contrib-indigenous-btn"
              aria-pressed={filterTipo === 'nombre_originario'}
              onClick={() =>
                setFilterTipo((t) => (t === 'nombre_originario' ? null : 'nombre_originario'))
              }
              className={cn(
                'rounded-[5px] border px-2 py-0.5 cursor-pointer',
                filterTipo === 'nombre_originario'
                  ? 'border-[var(--color-accent)] bg-[var(--color-accent)] text-white'
                  : 'border-[var(--color-border)] bg-[var(--color-canvas)] text-[var(--color-ink-secondary)]'
              )}
            >
              Nombre originario
            </button>
            {LANGUAGE_OPTIONS.slice(0, 8).map((opt) => (
              <button
                key={opt.code}
                type="button"
                aria-pressed={filterIdioma === opt.code}
                onClick={() => setFilterIdioma((prev) => (prev === opt.code ? null : opt.code))}
                className={cn(
                  'rounded-[5px] border px-2 py-0.5 cursor-pointer',
                  filterIdioma === opt.code
                    ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-canvas)]'
                    : 'border-[var(--color-border)] bg-[var(--color-canvas)] text-[var(--color-muted)] hover:border-[var(--color-ink)]'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <span className="font-mono text-[10px] text-[var(--color-muted)]">
            ({items.length}) · {source === 'live' ? 'Sincronizado con API' : 'Almacenamiento local'}
          </span>
        </div>

        {loading ? (
          <div className="h-20 animate-pulse rounded-[8px] bg-[var(--color-surface)]" />
        ) : items.length > 0 ? (
          <ul className="space-y-2.5">
            {items.map((note) => (
              <li
                key={note.id}
                className="rounded-[10px] border border-[var(--color-border)] bg-[var(--color-canvas)] p-4 space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-xs text-[var(--color-ink)]">
                      {note.autor_nombre}
                    </span>
                    {note.comunidad_o_rol && (
                      <span className="text-[11px] text-[var(--color-muted)]">
                        · {note.comunidad_o_rol}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 font-mono text-[10px]">
                    <span className="rounded border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-0.5 text-[var(--color-ink-secondary)]">
                      {CONTRIBUTION_LABELS[note.tipo] ?? note.tipo}
                    </span>
                    {note.idioma && (
                      <span className="rounded border border-[var(--color-border)] px-1.5 py-0.5 uppercase text-[var(--color-muted)]">
                        {note.idioma}
                      </span>
                    )}
                  </div>
                </div>
                <p
                  lang={note.idioma || undefined}
                  className="text-xs leading-relaxed text-[var(--color-ink-secondary)]"
                >
                  {note.contenido}
                </p>
                {safeExternalUrl(note.referencia_url) && (
                  <a
                    href={safeExternalUrl(note.referencia_url)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      'inline-block font-mono text-[10px] text-[var(--color-accent)] hover:underline'
                    )}
                  >
                    Fuente enlazada ↗
                  </a>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-[8px] border border-dashed border-[var(--color-border-strong)] p-4 text-xs text-[var(--color-muted)]">
            Aún no hay aportes comunitarios registrados para esta obra. Puedes añadir el primer contexto cultural, nombre en lengua originaria o memoria local.
          </p>
        )}
      </div>
    </section>
  );
}
