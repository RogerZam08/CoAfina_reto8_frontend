import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Search, Menu, X } from 'lucide-react';
import { cn } from '../../../lib/utils';
import { runViewTransition } from '../../../lib/view-transition';
import { useLanguage } from '../../context/LanguageContext';

interface SiteHeaderProps {
  onOpenSearch: () => void;
}

const NAV_ITEMS = [
  { to: '/home', key: 'home' },
  { to: '/map', key: 'map' },
  { to: '/collection', key: 'collection' },
  { to: '/timeline', key: 'timeline' },
  { to: '/games', key: 'games' },
  { to: '/museums', key: 'museums' },
] as const;

export function SiteHeader({ onOpenSearch }: SiteHeaderProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileMenuButtonRef = useRef<HTMLButtonElement | null>(null);
  const { tr } = useLanguage();

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setMobileMenuOpen(false);
        mobileMenuButtonRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const handleNav = (to: string, e: React.MouseEvent) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    if (location.pathname === to) return;
    // Top-bar nav & logo clicks are always fresh navigations (Rule 4: start at scrollY = 0)
    runViewTransition(() => navigate(to), 'forward');
  };

  return (
    <>
    <header className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-[var(--color-canvas)]/94 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left Zone: Brand wordmark */}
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
        </div>

        {/* Center Zone: Single-line navigation */}
        <nav
          aria-label={tr.nav.mainNavAria}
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
                {tr.nav[item.key]}
              </Link>
            );
          })}
        </nav>

        {/* Right Zone: Search trigger + Mobile menu toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label={tr.nav.searchAria}
            className="pressable inline-flex h-10 items-center gap-2 rounded-[8px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] px-3 text-sm text-[var(--color-muted)] hover:border-[var(--color-ink)] hover:text-[var(--color-ink)] cursor-pointer whitespace-nowrap"
          >
            <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden lg:inline">{tr.nav.search}</span>
            <kbd className="hidden lg:inline-flex items-center rounded border border-[var(--color-border)] bg-[var(--color-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--color-muted)]">
              ⌘K
            </kbd>
          </button>

          <button
            ref={mobileMenuButtonRef}
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-panel"
            aria-label={mobileMenuOpen ? tr.nav.closeMenu : tr.nav.openMenu}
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
          aria-label={tr.nav.mobileNavAria}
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
                {tr.nav[item.key]}
              </Link>
            );
          })}
        </nav>
      )}
    </header>
    </>
  );
}
