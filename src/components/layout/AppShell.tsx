import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useNavigationType, useOutlet } from 'react-router';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react';
import { RefreshCw } from 'lucide-react';
import { SiteHeader } from './SiteHeader';
import { RoomModeSwitcher } from '../RoomModeSwitcher';
import { ExpeditionThread } from '../ExpeditionThread';
import { useCollection } from '../../context/CollectionContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  consumeRouteTransitionIntent,
  runViewTransition,
  type NavigationDirection,
} from '../../../lib/view-transition';

const CommandPalette = lazy(() =>
  import('../ui/CommandPalette').then((m) => ({ default: m.CommandPalette }))
);
const CuratorialGuide = lazy(() =>
  import('../ui/CuratorialGuide').then((m) => ({ default: m.CuratorialGuide }))
);

const PARALLAX_EASE = [0.7, 0.05, 0.13, 1] as const;

const routeScrollPositions = new Map<string, number>();

export function AppShell() {
  const { tr } = useLanguage();
  const {
    objects,
    dataSource,
    isSyncing,
    retrySync,
    commandOpen,
    setCommandOpen,
    guideOpen,
    setGuideOpen,
    ensureLoaded,
  } = useCollection();
  const location = useLocation();
  const navigate = useNavigate();
  const navigationType = useNavigationType();
  const outlet = useOutlet();
  const prefersReduced = useReducedMotion();

  const [navDirection, setNavDirection] = useState<NavigationDirection>('forward');
  const [veilVisible, setVeilVisible] = useState(false);
  const lastPathRef = useRef<string>(location.pathname);

  useEffect(() => {
    const onScroll = () => {
      routeScrollPositions.set(location.pathname, window.scrollY);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      routeScrollPositions.set(location.pathname, window.scrollY);
      window.removeEventListener('scroll', onScroll);
    };
  }, [location.pathname]);

  useEffect(() => {
    ensureLoaded();
  }, [ensureLoaded]);

  useEffect(() => {
    const prevPath = lastPathRef.current;
    const isSameRoute = prevPath === location.pathname;
    lastPathRef.current = location.pathname;

    const intent = consumeRouteTransitionIntent();
    const isGenuineBack = !isSameRoute && (intent.direction === 'back' || navigationType === 'POP');
    setNavDirection(isGenuineBack ? 'back' : intent.direction);

    if (location.hash) {
      const targetId = location.hash.replace(/^#/, '');
      window.requestAnimationFrame(() => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
        }
      });
    } else if (isSameRoute) {
      // Preserve scroll on query filter updates
    } else if (isGenuineBack) {
      const savedY = routeScrollPositions.get(location.pathname) ?? 0;
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: savedY, behavior: 'instant' as ScrollBehavior });
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      });
    }

    if (prefersReduced || isSameRoute) {
      setVeilVisible(false);
      return;
    }

    setVeilVisible(true);
    const timer = window.setTimeout(() => setVeilVisible(false), 1200);
    return () => window.clearTimeout(timer);
  }, [location.pathname, location.hash, navigationType, prefersReduced]);

  // Single global Cmd+K / Ctrl+K handler
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        ensureLoaded();
        setCommandOpen(!commandOpen);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [commandOpen, ensureLoaded, setCommandOpen]);

  const museumSummary = useMemo(() => {
    const names = Array.from(new Set(objects.map((o) => o.museum.name)));
    if (names.length === 0) return 'Museum Rietberg, Cleveland Museum of Art, Birmingham Museum of Art y Museo Chileno de Arte Precolombino';
    return names.join(' · ');
  }, [objects]);

  const sheetDuration = prefersReduced ? 0.2 : navDirection === 'back' ? 0.9 : 1.2;

  const sheetInitial = prefersReduced
    ? { opacity: 0 }
    : {
        y: navDirection === 'forward' ? '28vh' : '-16vh',
        opacity: 0.92,
      };

  const sheetAnimate = prefersReduced
    ? { opacity: 1, transition: { duration: 0.2 } }
    : {
        y: 0,
        opacity: 1,
        transition: {
          duration: sheetDuration,
          ease: PARALLAX_EASE,
        },
      };

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen flex-col bg-[var(--color-canvas)] text-[var(--color-ink)]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-[8px] focus:bg-[var(--color-ink)] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-[var(--color-canvas)]"
        >
          Ir al contenido principal
        </a>

        <SiteHeader
          onOpenSearch={() => setCommandOpen(true)}
          onOpenGuide={() => setGuideOpen(true)}
        />

        <main
          id="main-content"
          tabIndex={-1}
          data-transition-system="polpharma-sheet"
          data-transition-dir={navDirection}
          data-transition-curve="cubic-bezier(0.7, 0.05, 0.13, 1)"
          data-transition-duration={`${Math.round(sheetDuration * 1000)}ms`}
          className="relative z-30 flex-1 overflow-x-clip outline-none"
        >
          <AnimatePresence>
            {veilVisible && !prefersReduced && (
              <motion.div
                aria-hidden="true"
                data-testid="route-sheet-veil"
                initial={{ opacity: 0.8 }}
                animate={{ opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.0, ease: PARALLAX_EASE }}
                className="absolute inset-x-0 top-0 bottom-0 z-10 bg-[#141413]"
              />
            )}
          </AnimatePresence>

          <motion.div
            key={location.pathname}
            initial={sheetInitial}
            animate={sheetAnimate}
            style={{
              backgroundColor: 'var(--color-canvas)',
              willChange: prefersReduced ? 'auto' : 'transform, opacity',
            }}
            className="relative z-20 min-h-[calc(100vh-4rem)]"
          >
            {outlet}
          </motion.div>
        </main>

        <footer
          data-testid="site-footer"
          className="relative z-30 overflow-hidden border-t border-[var(--color-border)] bg-[var(--color-canvas-elevated)]/96"
        >
          <ExpeditionThread variant="footer" className="pt-2" />

          <div className="relative z-10 mx-auto flex max-w-7xl flex-col gap-5 px-4 pt-6 pb-10 text-xs text-[var(--color-muted)] sm:px-6 lg:px-8">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2.5">
                  <p className="font-display text-2xl font-medium tracking-[-0.03em] text-[var(--color-ink)]">
                    AMATOHTLI
                  </p>
                  {dataSource === 'curated-offline' && !isSyncing && (
                    <button
                      type="button"
                      onClick={retrySync}
                      className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--color-accent)] hover:underline cursor-pointer"
                    >
                      <RefreshCw className="h-3 w-3" aria-hidden="true" />
                      <span>{tr.nav.retrySync}</span>
                    </button>
                  )}
                </div>
                <p>
                  {tr.nav.footerExplorePrefix} {objects.length} {tr.nav.footerVerifiedSuffix} · {museumSummary} {tr.nav.footerLicenseSuffix}
                </p>
              </div>
              <div className="shrink-0">
                <RoomModeSwitcher compact />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--color-border)] pt-4">
              <span className="font-mono text-[11px]">
                {tr.nav.footerColophon}
              </span>
              <div className="flex flex-wrap items-center gap-4 text-[var(--color-ink-secondary)]">
                <Link
                  to="/"
                  onClick={(e) => {
                    e.preventDefault();
                    runViewTransition(() => navigate('/'), 'forward');
                  }}
                  className="hover:text-[var(--color-ink)] hover:underline"
                >
                  {tr.nav.footerBackDoor}
                </Link>
                <Link
                  to="/museums"
                  onClick={(e) => {
                    e.preventDefault();
                    runViewTransition(() => navigate('/museums'), 'forward');
                  }}
                  className="hover:text-[var(--color-ink)] hover:underline"
                >
                  {tr.nav.museums}
                </Link>
                <Link
                  to="/collection"
                  onClick={(e) => {
                    e.preventDefault();
                    runViewTransition(() => navigate('/collection'), 'forward');
                  }}
                  className="hover:text-[var(--color-ink)] hover:underline"
                >
                  {tr.nav.collection}
                </Link>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border)]/70 pt-3.5 text-[11px]">
              <span className="text-[var(--color-muted)]">
                {tr.nav.footerRightsNotice}
              </span>
              <nav
                aria-label={tr.nav.footerLegalNavAria}
                data-testid="footer-legal-nav"
                className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[var(--color-ink-secondary)]"
              >
                {[
                  { path: '/derechos-de-autor', label: tr.nav.footerCopyright },
                  { path: '/privacidad', label: tr.nav.footerPrivacy },
                  { path: '/aviso-legal', label: tr.nav.footerLegal },
                ].map((item) => {
                  const isActive = location.pathname === item.path;
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={(e) => {
                        e.preventDefault();
                        if (!isActive) {
                          runViewTransition(() => navigate(item.path), 'forward');
                        }
                      }}
                      className={
                        isActive
                          ? 'font-medium text-[var(--color-ink)] underline underline-offset-4'
                          : 'hover:text-[var(--color-ink)] hover:underline underline-offset-4'
                      }
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </div>
          </div>
        </footer>

        {commandOpen && (
          <Suspense fallback={null}>
            <CommandPalette />
          </Suspense>
        )}

        {guideOpen && (
          <Suspense fallback={null}>
            <CuratorialGuide
              variant="drawer"
              open={guideOpen}
              onClose={() => setGuideOpen(false)}
            />
          </Suspense>
        )}
      </div>
    </MotionConfig>
  );
}
