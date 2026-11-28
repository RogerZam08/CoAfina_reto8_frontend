import { useState } from 'react';
import { ArrowRight, Bookmark, Compass, Search, X } from 'lucide-react';
import { dismissTourForever, isTourDismissed } from '../../lib/storage';

const TOUR_STEPS = [
  {
    id: 'search',
    step: '1 de 3',
    icon: Search,
    anchorHint: 'Buscador (/)',
    title: 'Busca por cultura, material o museo',
    body: 'Pulsa / para escribir aquí o ⌘K en cualquier pantalla para abrir la paleta rápida.',
  },
  {
    id: 'map',
    step: '2 de 3',
    icon: Compass,
    anchorHint: 'Mapa cultural',
    title: 'Sigue el viaje de origen a museo',
    body: 'En el mapa verás las 19 piezas por región y los arcos hasta Zúrich y Cleveland.',
  },
  {
    id: 'save',
    step: '3 de 3',
    icon: Bookmark,
    anchorHint: 'Guardar sin cuenta',
    title: 'Reúne tu recorrido localmente',
    body: 'Guarda piezas y colecciona sellos de expedición en tu navegador, sin registro.',
  },
] as const;

/**
 * Contextual first-visit tooltip tour (never a top banner blocking the hero).
 * Anchored discreetly at bottom-right so the visitor can step through search -> map -> save
 * or dismiss in one click without pushing the page down.
 */
export function OnboardingTour() {
  const [visible, setVisible] = useState(() => !isTourDismissed());
  const [stepIndex, setStepIndex] = useState(0);

  if (!visible) return null;

  const current = TOUR_STEPS[stepIndex];
  const Icon = current.icon;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  const handleDismiss = () => {
    dismissTourForever();
    setVisible(false);
  };

  return (
    <aside
      role="region"
      aria-label="Guía contextual de primera visita"
      data-testid="contextual-tour"
      className="fixed bottom-4 right-4 z-40 w-[min(92vw,340px)] rounded-[12px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)]/98 p-4 shadow-[var(--shadow-overlay)] backdrop-blur-xs"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-[var(--color-ochre-text)]">
          <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            {current.anchorHint} · {current.step}
          </span>
        </div>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Omitir guía"
          className="inline-flex h-6 w-6 items-center justify-center rounded-[6px] text-[var(--color-muted)] hover:bg-[var(--color-surface)] hover:text-[var(--color-ink)] cursor-pointer"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <p className="mt-1.5 font-display text-sm font-semibold text-[var(--color-ink)]">
        {current.title}
      </p>
      <p className="mt-1 text-xs leading-relaxed text-[var(--color-muted)]">{current.body}</p>

      <div className="mt-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleDismiss}
          className="text-xs font-medium text-[var(--color-muted)] hover:text-[var(--color-ink)] hover:underline cursor-pointer"
        >
          Omitir
        </button>
        <button
          type="button"
          onClick={() => {
            if (isLast) {
              handleDismiss();
            } else {
              setStepIndex((i) => i + 1);
            }
          }}
          className="pressable inline-flex h-8 items-center gap-1 rounded-[7px] bg-[var(--color-primary)] px-3 text-xs font-medium text-white hover:bg-[var(--color-primary-hover)] cursor-pointer"
        >
          <span>{isLast ? 'Listo' : 'Siguiente'}</span>
          {!isLast && <ArrowRight className="h-3 w-3" aria-hidden="true" />}
        </button>
      </div>
    </aside>
  );
}
