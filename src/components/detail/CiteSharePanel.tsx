import { useRef, useState } from 'react';
import { Check, Copy, ExternalLink, Share2 } from 'lucide-react';
import { safeExternalUrl } from '../../../lib/url-safety';
import {
  buildApaCitation,
  buildBibtexCitation,
  buildWikidataUrl,
  buildWikimediaAttribution,
} from '../../../lib/citations';
import type { ArtworkObject } from '../../../lib/schema';
import { cn } from '../../../lib/utils';
import { useLanguage } from '../../context/LanguageContext';

function legacyCopyFallback(text: string): boolean {
  if (typeof document === 'undefined') return false;
  const previousFocus = document.activeElement as HTMLElement | null;
  const field = Object.assign(document.createElement('textarea'), { value: text });
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
  document.body.append(field);
  field.select();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    field.remove();
    previousFocus?.focus?.({ preventScroll: true });
  }
}

interface CiteSharePanelProps {
  artwork: ArtworkObject;
}

/**
 * Accessible citation & attribution toolbar (APA, BibTeX, Wikimedia CC, Wikidata, Web Share)
 * adhering strictly to `copy-button` and `toolbar` guidance (`role="status"` live region outside button).
 */
export function CiteSharePanel({ artwork }: CiteSharePanelProps) {
  const { lang, tr } = useLanguage();
  const [copiedId, setCopiedId] = useState<'apa' | 'bibtex' | 'wiki' | null>(null);
  const [liveMessage, setLiveMessage] = useState('');
  const lastAnnouncementRef = useRef('');
  const timerRef = useRef<number | null>(null);

  const wikidataUrl = safeExternalUrl(buildWikidataUrl(artwork));

  const announce = (msg: string) => {
    let text = msg;
    // Ensure VoiceOver announces repeated copy confirmations reliably
    if (text === lastAnnouncementRef.current) {
      text = `${text}\u00A0`;
    }
    lastAnnouncementRef.current = text;
    setLiveMessage(text);
  };

  const handleCopy = async (kind: 'apa' | 'bibtex' | 'wiki', payload: string) => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(payload);
        ok = true;
      }
    } catch {
      ok = false;
    }

    if (!ok) {
      ok = legacyCopyFallback(payload);
    }

    if (ok) {
      setCopiedId(kind);
      announce(`${tr.detail.copiedFeedback} (${kind.toUpperCase()})`);
      timerRef.current = window.setTimeout(() => {
        setCopiedId(null);
      }, 2200);
    } else {
      announce(tr.detail.copyErrorFeedback);
    }
  };

  const handleShare = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : artwork.source_url;
    const shareTitle = `${artwork.title_es} — Amatohtli`;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: shareTitle,
          text: buildApaCitation(artwork, lang),
          url,
        });
        announce(tr.detail.sharedFeedback);
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        // Share unsupported or failed in context -> fall back to copying URL
      }
    }
    await handleCopy('apa', `${shareTitle}\n${url}`);
  };

  const buttons = [
    {
      id: 'apa' as const,
      label: tr.detail.copyApa,
      value: buildApaCitation(artwork, lang),
      testId: 'copy-apa-btn',
    },
    {
      id: 'bibtex' as const,
      label: tr.detail.copyBibtex,
      value: buildBibtexCitation(artwork),
      testId: 'copy-bibtex-btn',
    },
    {
      id: 'wiki' as const,
      label: tr.detail.copyWikimedia,
      value: buildWikimediaAttribution(artwork, lang),
      testId: 'copy-wikimedia-btn',
    },
  ];

  return (
    <div
      data-testid="cite-share-panel"
      className="rounded-[10px] border border-white/15 bg-white/[0.04] p-3.5 space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#b8b5ad]">
          [ {tr.detail.citeEyebrow} ]
        </p>
        {/* Dedicated live region outside buttons so screen readers announce copy/share reliably */}
        <span
          role="status"
          aria-live="polite"
          data-testid="cite-share-status"
          className={cn(
            'font-mono text-[10px] transition-opacity duration-200 text-emerald-300',
            liveMessage ? 'opacity-100' : 'opacity-0'
          )}
        >
          {liveMessage}
        </span>
      </div>

      <div
        role="toolbar"
        aria-label={tr.detail.citeEyebrow}
        className="flex flex-wrap items-center gap-2"
      >
        {buttons.map((btn) => {
          const isCopied = copiedId === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              data-testid={btn.testId}
              data-copied={isCopied ? '' : undefined}
              onClick={() => void handleCopy(btn.id, btn.value)}
              className="pressable inline-flex min-h-9 items-center gap-1.5 rounded-[6px] border border-white/20 bg-white/8 px-3 py-1.5 font-mono text-[11px] text-[#f7f6f2] hover:bg-white/16 cursor-pointer"
            >
              {isCopied ? (
                <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5 shrink-0 text-[#b8b5ad]" aria-hidden="true" />
              )}
              <span>{btn.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          data-testid="share-record-btn"
          onClick={() => void handleShare()}
          className="pressable inline-flex min-h-9 items-center gap-1.5 rounded-[6px] border border-white/20 bg-white/8 px-3 py-1.5 font-mono text-[11px] text-[#f7f6f2] hover:bg-white/16 cursor-pointer"
        >
          <Share2 className="h-3.5 w-3.5 shrink-0 text-[#b8b5ad]" aria-hidden="true" />
          <span>{tr.detail.shareBtn}</span>
        </button>

        {wikidataUrl && (
          <a
            href={wikidataUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-[6px] border border-white/20 px-3 py-1.5 font-mono text-[11px] text-[#f07465] hover:bg-white/10"
          >
            <span>{tr.detail.wikidataLink}</span>
            <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
          </a>
        )}
      </div>
    </div>
  );
}
