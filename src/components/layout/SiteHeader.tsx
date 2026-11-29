import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Search, Menu, X } from 'lucide-react';
import { cn } from '../../../lib/utils';
import { runViewTransition } from '../../../lib/view-transition';
import { useCollection } from '../../context/CollectionContext';

interface SiteHeaderProps {
  onOpenSearch: () => void;
}

const NAV_ITEMS = [
  { to: '/home', label: 'Inicio' },
  { to: '/map', label: 'Mapa' },
  { to: '/collection', label: 'Colección' },
  { to: '/timeline', label: 'Línea de tiempo' },
  { to: '/games', label: 'GeoCultura' },
  { to: '/museums', label: 'Para los museos' },
] as const;

/**
 * 197-inspired rolling header index counter:
 * On Collection/Home shows "19"; when navigating to an Object Detail page,
 * smoothly rolls from 19 -> target object index ("07 / 19") over 0.65s.
 */
function RollingArchiveCounter({
  targetIndex,
  total,
}: {
  targetIndex: number | null;
  total: number;
}) {
  const [displayed, setDisplayed] = useState<number>(targetIndex ?? total);

  useEffect(() => {
    const dest = targetIndex ?? total;
    const startVal = displayed;
    if (startVal === dest) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setDisplayed(dest);
      return;
    }

    const startTime = performance.now();
    const duration = 650;
    let raf = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      // --ease-osmo approximation
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayed(Math.round(startVal + (dest - startVal) * eased));
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [targetIndex, total]);

  const padded = String(displayed).padStart(2, '0');
  const totalPadded = String(total).padStart(2, '0');

  return (
    <span
      data-testid="header-rolling-counter"
      aria-label={
        targetIndex !== null
          ? `Obra ${targetIndex} de ${total}`
          : `${total} obras verificadas`
      }
      className="hidden sm:inline-flex items-center font-mono text-[11px] tabular-nums tracking-[0.12em] text-[var(--color-muted)] whitespace-nowrap shrink-0"
    >
      {targetIndex !== null ? `[ ${padded} / ${totalPadded} ]` : `[ ${totalPadded} OBRAS ]`}
    </span>
  );
}

export function SiteHeader({ onOpenSearch }: SiteHeaderProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { objects } = useCollection();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeObjectIndex = useMemo(() => {
    const match = location.pathname.match(/^\/object\/([^/]+)$/);
    if (!match) return null;
    const idx = objects.findIndex((o) => o.id === decodeURIComponent(match[1]));
    return idx >= 0 ? idx + 1 : null;
  }, [location.pathname, objects]);

  const handleNav = (to: string, e: React.MouseEvent) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    if (location.pathname === to) return;
    // Top-bar nav & logo clicks are always fresh navigations (Rule 4: start at scrollY = 0)
    runViewTransition(() => navigate(to), 'forward');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-[var(--color-canvas)]/94 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left Zone: Brand wordmark + rolling 197 archive index */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/home"
            onClick={(e) => handleNav('/home', e)}
            className="flex items-center gap-2 text-[var(--color-ink)] hover:opacity-80 whitespace-nowrap"
          >
            <span className="font-display text-[22px] font-medium tracking-[-0.03em] leading-none">
              AMATOHTLI
            </span>
          </Link>
          <RollingArchiveCounter
            targetIndex={activeObjectIndex}
            total={objects.length || 19}
          />
        </div>

        {/* Center Zone: Single-line navigation */}
        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-1 overflow-x-auto"
        >
          {NAV_ITEMS.map((item) => {
            const active =
              item.to === '/home'
                ? location.pathname === '/home'
                : location.pathname.startsWith(item.to) ||
                  (item.to === '/collection' && location.pathname.startsWith('/object/'));
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={(e) => handleNav(item.to, e)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'whitespace-nowrap shrink-0 rounded-[6px] px-3 py-2 text-[13px] font-medium transition-colors',
                  active
                    ? 'bg-[var(--color-ink)] text-[var(--color-canvas)]'
                    : 'text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface)] hover:text-[var(--color-ink)]'
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Zone: Search trigger + Mobile menu toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Buscar obras, culturas o museos"
            className="pressable inline-flex h-10 items-center gap-2 rounded-[8px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] px-3 text-sm text-[var(--color-muted)] hover:border-[var(--color-ink)] hover:text-[var(--color-ink)] cursor-pointer whitespace-nowrap"
          >
            <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden lg:inline">Buscar</span>
            <kbd className="hidden lg:inline-flex items-center rounded border border-[var(--color-border)] bg-[var(--color-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--color-muted)]">
              ⌘K
            </kbd>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-panel"
            aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
            className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-[8px] border border-[var(--color-border)] text-[var(--color-ink)] hover:bg-[var(--color-surface)] cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          id="mobile-nav-panel"
          aria-label="Navegación móvil"
          className="md:hidden border-t border-[var(--color-border)] bg-[var(--color-canvas-elevated)] px-4 py-3 space-y-1 shadow-[var(--shadow-card)]"
        >
          {NAV_ITEMS.map((item) => {
            const active =
              item.to === '/home'
                ? location.pathname === '/home'
                : location.pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={(e) => handleNav(item.to, e)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'block rounded-[6px] px-3 py-2.5 text-sm font-medium',
                  active
                    ? 'bg-[var(--color-ink)] text-[var(--color-canvas)]'
                    : 'text-[var(--color-ink)] hover:bg-[var(--color-surface)]'
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      )}
    </header>
  );
}
