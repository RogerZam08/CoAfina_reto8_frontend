import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Search, Sparkles, Menu, X } from 'lucide-react';
import { cn } from '../../../lib/utils';
import { runViewTransition } from '../../../lib/view-transition';
import { useCollection } from '../../context/CollectionContext';
import { useLanguage } from '../../context/LanguageContext';

interface SiteHeaderProps {
  onOpenSearch: () => void;
  onOpenGuide: () => void;
}

function RollingArchiveCounter({
  targetIndex,
  total,
}: {
  targetIndex: number | null;
  total: number;
}) {
  const { lang, tr } = useLanguage();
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
          ? lang === 'en'
            ? `Artwork ${targetIndex} of ${total}`
            : `Obra ${targetIndex} de ${total}`
          : `${total} ${tr.nav.rollingLabelTotal}`
      }
      className="hidden sm:inline-flex items-center font-mono text-[11px] tabular-nums tracking-[0.12em] text-[var(--color-muted)] whitespace-nowrap shrink-0"
    >
      {targetIndex !== null ? `[ ${padded} / ${totalPadded} ]` : `[ ${totalPadded} ${tr.nav.rollingWorksBadge} ]`}
    </span>
  );
}

export function SiteHeader({ onOpenSearch, onOpenGuide }: SiteHeaderProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { objects } = useCollection();
  const { lang, setLang, tr } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = useMemo(
    () =>
      [
        { to: '/home', label: tr.nav.home },
        { to: '/map', label: tr.nav.map },
        { to: '/collection', label: tr.nav.collection },
        { to: '/timeline', label: tr.nav.timeline },
        { to: '/games', label: tr.nav.games },
        { to: '/museums', label: tr.nav.museums },
      ] as const,
    [tr]
  );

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
    runViewTransition(() => navigate(to), 'forward');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-[var(--color-canvas)]/94 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 lg:gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            to="/home"
            onClick={(e) => handleNav('/home', e)}
            className="flex items-center gap-2 text-[var(--color-ink)] hover:opacity-80 whitespace-nowrap"
          >
            <span className="font-display text-[20px] lg:text-[22px] font-medium tracking-[-0.03em] leading-none">
              AMATOHTLI
            </span>
          </Link>
          <RollingArchiveCounter
            targetIndex={activeObjectIndex}
            total={objects.length}
          />
        </div>

        <nav
          aria-label={tr.nav.mainNavAria}
          className="hidden md:flex items-center gap-0.5 lg:gap-1"
        >
          {navItems.map((item) => {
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
                  'whitespace-nowrap shrink-0 rounded-[6px] px-2 lg:px-3 py-2 text-[12px] lg:text-[13px] font-medium transition-colors',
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

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div
            role="group"
            aria-label={tr.nav.langSwitchAria}
            data-testid="lang-toggle-btn"
            className="inline-flex h-10 items-center rounded-[8px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] p-0.5 font-mono text-[11px]"
          >
            {(['es', 'en'] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                aria-pressed={lang === code}
                data-testid={`lang-btn-${code}`}
                className={cn(
                  'rounded-[6px] px-2 py-1.5 uppercase cursor-pointer transition-colors',
                  lang === code
                    ? 'bg-[var(--color-ink)] text-[var(--color-canvas)] font-semibold'
                    : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
                )}
              >
                {code}
              </button>
            ))}
          </div>

          <button
            type="button"
            data-testid="header-open-guide-btn"
            onClick={onOpenGuide}
            aria-label={tr.nav.guideAria}
            className="pressable inline-flex h-10 items-center gap-1.5 rounded-[8px] border border-[var(--color-accent)]/40 bg-[var(--color-accent-soft)] px-2.5 sm:px-3 text-xs font-medium text-[var(--color-accent)] hover:bg-[var(--color-accent)] hover:text-white cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{tr.nav.guide}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSearch}
            aria-label={tr.nav.searchAria}
            className="pressable inline-flex h-10 items-center gap-2 rounded-[8px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] px-2.5 sm:px-3 text-sm text-[var(--color-muted)] hover:border-[var(--color-ink)] hover:text-[var(--color-ink)] cursor-pointer whitespace-nowrap"
          >
            <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden lg:inline">{tr.nav.search}</span>
            <kbd className="hidden lg:inline-flex items-center rounded border border-[var(--color-border)] bg-[var(--color-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--color-muted)]">
              ⌘K
            </kbd>
          </button>

          <button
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
          {navItems.map((item) => {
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
