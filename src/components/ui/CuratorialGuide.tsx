import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  ArrowRight,
  ExternalLink,
  MessageSquareText,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import {
  postAiGuide,
  type AiGuideCitation,
  type AiGuideResponse,
} from '../../../lib/api';
import { runViewTransition } from '../../../lib/view-transition';
import { useCollection } from '../../context/CollectionContext';
import { useLanguage } from '../../context/LanguageContext';
import { cn } from '../../../lib/utils';

const SUGGESTED_QUESTIONS_BY_LANG = {
  es: [
    '¿Qué piezas del Museum Rietberg tienen corrección cronológica?',
    '¿Qué obras en oro o textil hay en los Andes?',
    '¿Qué conserva el Birmingham Museum of Art?',
    '¿Por qué Amazonía o la copa Kuba (2025.336) no están en la colección?',
  ],
  en: [
    'Which Museum Rietberg pieces have corrected dates?',
    'What gold or textile works exist in the Andes?',
    'What does the Birmingham Museum of Art preserve?',
    'Why are Amazonia or the Kuba cup (2025.336) excluded?',
  ],
} as const;

interface CuratorialGuideProps {
  /** 'panel' renders inline (e.g. inside GamesPage); 'drawer' renders as a global modal drawer. */
  variant?: 'panel' | 'drawer';
  open?: boolean;
  onClose?: () => void;
  contextArtworkId?: string;
  contextMuseum?: string;
  contextRegion?: string;
}

export function CuratorialGuide({
  variant = 'panel',
  open = true,
  onClose,
  contextArtworkId,
  contextMuseum,
  contextRegion,
}: CuratorialGuideProps) {
  const navigate = useNavigate();
  const { objects } = useCollection();
  const { lang, tr } = useLanguage();
  const uid = useId();
  const queryInputId = `${uid}-query`;
  const drawerTitleId = `${uid}-drawer-title`;
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  const [question, setQuestion] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reply, setReply] = useState<AiGuideResponse | null>(null);
  const lastQueryRef = useRef<string | null>(null);
  const prevLangRef = useRef(lang);

  // Compute an initial verified response once objects finish loading or language changes
  useEffect(() => {
    if (objects.length === 0) return;
    const langChanged = prevLangRef.current !== lang;
    if (reply !== null && !langChanged) return;
    prevLangRef.current = lang;
    let cancelled = false;
    void postAiGuide(
      {
        question: lastQueryRef.current ?? 'Valdivia',
        artworkId: contextArtworkId,
        museum: contextMuseum,
        region: contextRegion,
        lang,
      },
      objects
    ).then((res) => {
      if (!cancelled) setReply(res);
    });
    return () => {
      cancelled = true;
    };
  }, [objects, reply, contextArtworkId, contextMuseum, contextRegion, lang]);

  // Native <dialog> modal lifecycle (showModal, close sync, and Safari light-dismiss fallback)
  useEffect(() => {
    if (variant !== 'drawer') return;
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }

    const handleClose = () => {
      onClose?.();
    };
    dialog.addEventListener('close', handleClose);

    // Fallback for browsers without native `closedby="any"` support (Safari)
    let cleanupBackdrop: (() => void) | undefined;
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const handleClick = (event: MouseEvent) => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const isDialogContent =
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width;
        if (!isDialogContent) {
          dialog.close();
        }
      };
      dialog.addEventListener('click', handleClick);
      cleanupBackdrop = () => dialog.removeEventListener('click', handleClick);
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      cleanupBackdrop?.();
    };
  }, [variant, open, onClose]);

  const askQuestion = async (rawQ: string) => {
    const trimmed = rawQ.trim();
    if (!trimmed) return;
    lastQueryRef.current = trimmed;
    setQuestion(trimmed);
    setSubmitting(true);
    try {
      const res = await postAiGuide(
        {
          question: trimmed,
          artworkId: contextArtworkId,
          museum: contextMuseum,
          region: contextRegion,
          lang,
        },
        objects
      );
      setReply(res);
    } finally {
      setSubmitting(false);
    }
  };

  const openCitation = (c: AiGuideCitation) => {
    if (variant === 'drawer') onClose?.();
    runViewTransition(() => navigate(`/object/${encodeURIComponent(c.id)}`), 'forward');
  };

  const body = (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
          <p className="font-mono-label text-[10px] text-[var(--color-muted)]">
            [ {tr.guide.eyebrow} ]
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span
            data-testid="guide-mode-chip"
            className="inline-flex items-center gap-1 rounded-[5px] border border-emerald-600/40 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-medium text-emerald-700 dark:text-emerald-300"
          >
            {tr.guide.modeBadge}
          </span>
          {reply?.intent && (
            <span
              data-testid="guide-intent-chip"
              className="inline-flex items-center rounded-[5px] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2 py-0.5 font-mono text-[10px] text-[var(--color-ink-secondary)]"
            >
              {reply.intent}
            </span>
          )}
        </div>
      </div>

      {variant === 'panel' && (
        <>
          <h2 id="data-guide-heading" className="font-display text-2xl font-medium text-[var(--color-ink)]">
            {tr.guide.panelTitle}
          </h2>
          <p className="text-xs leading-relaxed text-[var(--color-muted)]">
            {tr.guide.panelSubtitle}
          </p>
        </>
      )}

      {/* Suggested Prompts */}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={tr.guide.suggestedAria}>
        {(reply?.followUpQuestions?.length
          ? reply.followUpQuestions
          : SUGGESTED_QUESTIONS_BY_LANG[lang]
        )
          .slice(0, 4)
          .map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => void askQuestion(q)}
              className="pressable rounded-[6px] border border-[var(--color-border)] bg-[var(--color-canvas)] px-2.5 py-1 text-left font-mono text-[10px] text-[var(--color-ink-secondary)] hover:border-[var(--color-ink)] hover:text-[var(--color-ink)] cursor-pointer"
            >
              {q}
            </button>
          ))}
      </div>

      {/* Input Form inside semantic <search> landmark */}
      <search aria-label={tr.guide.inputLabel}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void askQuestion(question);
          }}
          className="flex flex-col gap-2 sm:flex-row"
        >
          <div className="relative flex-1">
            <label htmlFor={queryInputId} className="visually-hidden">
              {tr.guide.inputLabel}
            </label>
            <MessageSquareText
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]"
              aria-hidden="true"
            />
            <input
              id={queryInputId}
              name="question"
              type="search"
              enterKeyHint="search"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  // IME safety check + WebKit bug 165004 keyCode 229 fallback
                  if (e.nativeEvent.isComposing || e.keyCode === 229) {
                    return;
                  }
                  e.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder={tr.guide.placeholder}
              className="h-10 w-full rounded-[7px] border border-[var(--color-border-strong)] bg-[var(--color-canvas)] pl-9 pr-3 text-base sm:text-sm text-[var(--color-ink)] focus:outline-none focus:border-[var(--color-ink)]"
            />
          </div>
          <button
            type="submit"
            disabled={submitting || !question.trim()}
            className="btn-journey-accent coarse-target inline-flex h-10 items-center justify-center gap-1.5 rounded-[7px] px-4 text-xs font-medium cursor-pointer disabled:opacity-45"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{submitting ? tr.guide.submitting : tr.guide.submit}</span>
          </button>
        </form>
      </search>

      {/* Answer */}
      <div
        data-testid="curatorial-guide-answer"
        className="rounded-[8px] border border-[var(--color-border)] bg-[var(--color-canvas)] p-4 text-xs leading-relaxed whitespace-pre-line text-[var(--color-ink-secondary)]"
      >
        {reply
          ? reply.answer
          : tr.guide.loading}
      </div>

      {/* Clickable Citations */}
      {reply && reply.citations.length > 0 && (
        <div className="space-y-2">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--color-muted)]">
            {tr.guide.citations} ({reply.citations.length})
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {reply.citations.map((cit) => (
              <div
                key={cit.id}
                className="flex items-start justify-between gap-2 rounded-[8px] border border-[var(--color-border)] bg-[var(--color-canvas-elevated)] p-3 text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => openCitation(cit)}
                    className="font-display text-sm font-medium text-[var(--color-ink)] hover:text-[var(--color-accent)] hover:underline text-left cursor-pointer"
                  >
                    {cit.title}
                  </button>
                  <p className="font-mono text-[10px] text-[var(--color-muted)] truncate">
                    {cit.culture} · {cit.region} · {cit.museum}
                  </p>
                  <p className="font-mono text-[10px] text-[var(--color-ink-secondary)]">
                    INV. {cit.inventory_number}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openCitation(cit)}
                    aria-label={`Abrir ficha interna de ${cit.title}`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--color-border)] text-[var(--color-ink)] hover:bg-[var(--color-surface)] cursor-pointer"
                  >
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  {cit.source_url && (
                    <a
                      href={cit.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Catálogo oficial de ${cit.title}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded border border-[var(--color-border)] text-[var(--color-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface)]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  if (variant === 'panel') {
    return (
      <section aria-labelledby="data-guide-heading" className="card-surface p-6">
        {body}
      </section>
    );
  }

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, unknown>)}
      aria-labelledby={drawerTitleId}
      data-testid="curatorial-guide-drawer"
      className="m-0 mt-auto hidden open:flex h-[88dvh] max-h-[88dvh] w-full max-w-none flex-col overflow-hidden rounded-t-[16px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] p-0 text-[var(--color-ink)] shadow-[var(--shadow-overlay)] sm:mt-0 sm:ml-auto sm:h-dvh sm:max-h-dvh sm:max-w-[540px] sm:rounded-none sm:border-l"
    >
      {open && (
        <>
          <div className="flex items-center justify-between gap-3 border-b border-[var(--color-border)] px-5 py-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--color-accent)]">
                [ {tr.guide.eyebrow} ]
              </p>
              <h1
                id={drawerTitleId}
                className="font-display text-xl font-medium text-[var(--color-ink)]"
              >
                {tr.guide.drawerTitle}
              </h1>
            </div>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label={tr.guide.closeDrawerAria}
              className="coarse-target inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-[var(--color-border)] text-[var(--color-ink)] hover:bg-[var(--color-surface)] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-5">{body}</div>
        </>
      )}
    </dialog>
  );
}
