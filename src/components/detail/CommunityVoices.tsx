import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Field, FieldControl, FieldDescription, FieldError, FieldLabel } from '@ui-sdk/react/field';
import { Input } from '@ui-sdk/react/input';
import { Textarea } from '@ui-sdk/react/textarea';
import { MessageSquarePlus, Send } from 'lucide-react';
import {
  ANONYMOUS_AUTHOR,
  CONTRIBUTION_LANGUAGES,
  CONTRIBUTION_TYPES,
  ContributionError,
  fetchContributions,
  postContribution,
  validateContribution,
  type ContributionDraft,
  type ContributionItem,
  type ContributionType,
  type ContributionValidation,
} from '../../../lib/contributions';
import { voicesCopy } from '../../../lib/copy-voices';
import { safeExternalUrl } from '../../../lib/url-safety';
import { useLanguage } from '../../context/LanguageContext';

const EMPTY_DRAFT: ContributionDraft = {
  autor_nombre: '',
  comunidad_o_rol: '',
  tipo: 'contexto_cultural',
  idioma: 'es',
  contenido: '',
  referencia_url: '',
};

const controlClass =
  'w-full rounded-[6px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] px-3 text-base text-[var(--color-ink)] sm:text-sm data-[invalid]:border-[var(--color-accent)]';
const labelClass = 'block font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--color-ink-secondary)]';
const hintClass = 'text-[11px] leading-relaxed text-[var(--color-muted)]';
const errorClass = 'text-[12px] font-medium text-[var(--color-accent)]';

type LoadState = 'loading' | 'ready' | 'error';

export function CommunityVoices({ artworkId }: { artworkId: string }) {
  const { lang } = useLanguage();
  const k = voicesCopy(lang);
  const uid = useId();
  const formId = `${uid}-form`;
  const formRef = useRef<HTMLFormElement>(null);
  const openButtonRef = useRef<HTMLButtonElement>(null);
  const [items, setItems] = useState<ContributionItem[]>([]);
  const [load, setLoad] = useState<LoadState>('loading');
  const [reloadKey, setReloadKey] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  // T-57: fuera de esta máquina (túnel público) no se aceptan aportes sin moderación; el proxy también rechaza el POST.
  const publicHost = typeof window !== 'undefined' && !['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
  const [draft, setDraft] = useState<ContributionDraft>(EMPTY_DRAFT);
  const [errors, setErrors] = useState<ContributionValidation>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const [focusInvalid, setFocusInvalid] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoad('loading');
    fetchContributions(artworkId, { signal: controller.signal })
      .then((list) => {
        setItems(list);
        setLoad('ready');
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoad('error');
      });
    return () => controller.abort();
  }, [artworkId, reloadKey]);

  useEffect(() => {
    setFormOpen(false);
    setDraft(EMPTY_DRAFT);
    setErrors({});
    setSubmitError(null);
    setStatus('');
  }, [artworkId]);

  useEffect(() => {
    if (!focusInvalid) return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [focusInvalid]);

  useEffect(() => {
    if (formOpen) formRef.current?.querySelector<HTMLElement>('select, textarea, input')?.focus();
  }, [formOpen]);

  const update = useCallback(<K extends keyof ContributionDraft>(key: K, value: ContributionDraft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setErrors((e) => (key in e ? { ...e, [key]: undefined } : e));
  }, []);

  const closeForm = () => {
    setFormOpen(false);
    openButtonRef.current?.focus();
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const found = validateContribution(draft);
    setErrors(found);
    setSubmitError(null);
    if (Object.values(found).some(Boolean)) {
      setFocusInvalid((n) => n + 1);
      return;
    }
    setSubmitting(true);
    setStatus(k.submitting);
    try {
      const item = await postContribution(artworkId, draft);
      setItems((prev) => [item, ...prev]);
      setDraft(EMPTY_DRAFT);
      setStatus(k.success);
      setFormOpen(false);
      openButtonRef.current?.focus();
    } catch (err) {
      const status = err instanceof ContributionError ? err.status : 0;
      const reason =
        status === 404
          ? k.notFound
          : status === 400
            ? lang === 'es' && err instanceof Error
              ? err.message
              : 'the server rejected the fields'
            : k.network;
      setSubmitError(k.submitError(reason));
      setStatus('');
    } finally {
      setSubmitting(false);
    }
  };

  const dateFmt = new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'es-MX', { dateStyle: 'medium' });

  return (
    <section
      id="voces-plurales"
      data-testid="community-voices"
      aria-labelledby={`${uid}-heading`}
      className="scroll-mt-24 space-y-6 border-t border-[var(--color-border)] pt-10"
    >
      <div className="grid gap-4 lg:grid-cols-12 lg:items-end">
        <div className="space-y-1 lg:col-span-7">
          <p className="font-mono-label text-[var(--color-accent)]">{k.eyebrow}</p>
          <h2 id={`${uid}-heading`} className="font-display text-3xl font-medium text-[var(--color-ink)] [text-wrap:balance]">
            {k.heading}
          </h2>
          <p className="max-w-[62ch] pt-1 text-sm leading-relaxed text-[var(--color-ink-secondary)]">{k.intro}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 lg:col-span-5 lg:justify-end">
          {load === 'ready' && (
            <span className="font-mono text-[11px] text-[var(--color-muted)]">{k.count(items.length)}</span>
          )}
          {publicHost ? (
            <p className="max-w-[40ch] text-sm leading-relaxed text-[var(--color-ink-secondary)]" data-testid="voices-public-paused">{k.publicPaused}</p>
          ) : (
          <button
            ref={openButtonRef}
            type="button"
            data-testid="voices-toggle-form"
            aria-expanded={formOpen}
            aria-controls={formId}
            onClick={() => (formOpen ? closeForm() : setFormOpen(true))}
            className="btn-journey-accent pressable inline-flex min-h-11 items-center gap-2 rounded-[8px] px-4 text-sm font-medium cursor-pointer"
          >
            <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
            <span>{formOpen ? k.close : k.open}</span>
          </button>
          )}
        </div>
      </div>

      <p role="status" className="font-mono text-xs text-[var(--color-accent)] empty:hidden" data-testid="voices-status">
        {status}
      </p>

      <form
        ref={formRef}
        id={formId}
        hidden={!formOpen}
        noValidate
        onSubmit={(e) => void handleSubmit(e)}
        aria-labelledby={`${uid}-heading`}
        data-testid="voices-form"
        className="space-y-4 rounded-[12px] border border-[var(--color-ink)] bg-[var(--color-canvas-elevated)] p-5 sm:p-6"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field className="space-y-1.5">
            <FieldLabel className={labelClass}>{k.fields.tipo}</FieldLabel>
            <FieldControl
              render={
                <select value={draft.tipo} onChange={(e) => update('tipo', e.target.value as ContributionType)} />
              }
              name="tipo"
              className={`${controlClass} min-h-11`}
            >
              {CONTRIBUTION_TYPES.map((t) => (
                <option key={t} value={t}>
                  {k.types[t]}
                </option>
              ))}
            </FieldControl>
          </Field>
          <Field className="space-y-1.5">
            <FieldLabel className={labelClass}>{k.fields.idioma}</FieldLabel>
            <FieldControl
              render={
                <select value={draft.idioma} onChange={(e) => update('idioma', e.target.value)} />
              }
              name="idioma"
              className={`${controlClass} min-h-11`}
            >
              {CONTRIBUTION_LANGUAGES.map((code) => (
                <option key={code} value={code}>
                  {k.languages[code]}
                </option>
              ))}
            </FieldControl>
          </Field>
        </div>

        <Field className="space-y-1.5" invalid={errors.contenido ? true : undefined}>
          <FieldLabel className={labelClass}>{k.fields.contenido}</FieldLabel>
          <FieldDescription className={hintClass}>{k.fields.contenidoHint}</FieldDescription>
          <Textarea
            name="contenido"
            rows={4}
            value={draft.contenido}
            onValueChange={(v: string) => update('contenido', v)}
            lang={draft.idioma}
            className={`${controlClass} resize-y py-2.5`}
          />
          {errors.contenido && (
            <FieldError match className={errorClass}>
              {k.errors[errors.contenido]}
            </FieldError>
          )}
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field className="space-y-1.5" invalid={errors.autor_nombre ? true : undefined}>
            <FieldLabel className={labelClass}>
              {k.fields.autor} <span className="normal-case tracking-normal text-[var(--color-muted)]">({k.fields.optional})</span>
            </FieldLabel>
            <Input
              name="autor_nombre"
              autoComplete="name"
              value={draft.autor_nombre}
              onValueChange={(v: string) => update('autor_nombre', v)}
              className={`${controlClass} min-h-11`}
            />
            <FieldDescription className={hintClass}>{k.fields.autorHint}</FieldDescription>
            {errors.autor_nombre && (
              <FieldError match className={errorClass}>
                {k.errors[errors.autor_nombre]}
              </FieldError>
            )}
          </Field>
          <Field className="space-y-1.5">
            <FieldLabel className={labelClass}>
              {k.fields.rol} <span className="normal-case tracking-normal text-[var(--color-muted)]">({k.fields.optional})</span>
            </FieldLabel>
            <Input
              name="comunidad_o_rol"
              autoComplete="organization-title"
              value={draft.comunidad_o_rol}
              onValueChange={(v: string) => update('comunidad_o_rol', v)}
              className={`${controlClass} min-h-11`}
            />
          </Field>
        </div>

        <Field className="space-y-1.5" invalid={errors.referencia_url ? true : undefined}>
          <FieldLabel className={labelClass}>
            {k.fields.url} <span className="normal-case tracking-normal text-[var(--color-muted)]">({k.fields.optional})</span>
          </FieldLabel>
          <Input
            name="referencia_url"
            type="url"
            inputMode="url"
            autoCapitalize="none"
            spellCheck={false}
            value={draft.referencia_url}
            onValueChange={(v: string) => update('referencia_url', v)}
            className={`${controlClass} min-h-11`}
          />
          <FieldDescription className={hintClass}>{k.fields.urlHint}</FieldDescription>
          {errors.referencia_url && (
            <FieldError match className={errorClass}>
              {k.errors[errors.referencia_url]}
            </FieldError>
          )}
        </Field>

        {submitError && (
          <p
            role="alert"
            data-testid="voices-submit-error"
            className="rounded-[8px] border border-[var(--color-accent)]/45 bg-[var(--color-accent-soft)]/50 px-3 py-2 text-sm font-medium text-[var(--color-accent)]"
          >
            {submitError}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            data-testid="voices-submit"
            className="btn-journey-accent pressable inline-flex min-h-11 items-center gap-2 rounded-[8px] px-5 text-sm font-medium cursor-pointer disabled:opacity-60"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>{submitting ? k.submitting : k.submit}</span>
          </button>
        </div>
      </form>

      {load === 'loading' && <p className={hintClass}>{k.loading}</p>}

      {load === 'error' && (
        <div className="flex flex-wrap items-center gap-3 rounded-[10px] border border-dashed border-[var(--color-border-strong)] p-4">
          <p className="text-sm text-[var(--color-ink-secondary)]">{k.loadError}</p>
          <button
            type="button"
            onClick={() => setReloadKey((n) => n + 1)}
            className="pressable min-h-11 rounded-[6px] border border-[var(--color-ink)] px-3 font-mono text-[11px] font-semibold text-[var(--color-ink)] cursor-pointer"
          >
            {k.retry}
          </button>
        </div>
      )}

      {load === 'ready' && items.length === 0 && (
        <div data-testid="voices-empty" className="rounded-[10px] border border-dashed border-[var(--color-border-strong)] p-5">
          <p className="font-display text-lg font-medium text-[var(--color-ink)]">{k.emptyTitle}</p>
          <p className="mt-1 text-sm text-[var(--color-ink-secondary)]">{k.emptyBody}</p>
        </div>
      )}

      {load === 'ready' && items.length > 0 && (
        <ul data-testid="voices-list" className="grid gap-4 md:grid-cols-2">
          {items.map((note) => {
            const href = safeExternalUrl(note.referencia_url);
            const typeLabel = k.types[note.tipo as ContributionType] ?? note.tipo;
            const date = note.created_at ? new Date(note.created_at) : null;
            return (
              <li key={note.id} className="card-surface flex flex-col gap-3 p-5">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--color-accent)]">
                  {typeLabel}
                  {note.idioma ? ` · ${k.languages[note.idioma] ?? note.idioma}` : ''}
                </p>
                <blockquote
                  lang={note.idioma ?? undefined}
                  className="font-display text-lg leading-snug text-[var(--color-ink)] [overflow-wrap:anywhere]"
                >
                  {note.contenido}
                </blockquote>
                <p className="mt-auto border-t border-[var(--color-border)] pt-2 font-mono text-[11px] text-[var(--color-ink-secondary)]">
                  — {note.autor_nombre === ANONYMOUS_AUTHOR ? k.anonymous : note.autor_nombre}
                  {note.comunidad_o_rol ? ` · ${note.comunidad_o_rol}` : ''}
                  {date && !Number.isNaN(date.getTime()) ? (
                    <>
                      {' · '}
                      <time dateTime={note.created_at ?? undefined}>{dateFmt.format(date)}</time>
                    </>
                  ) : null}
                </p>
                {href && (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-[11px] text-[var(--color-accent)] underline-offset-2 hover:underline"
                  >
                    {k.source} ↗
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
