import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useNavigationType, useOutlet } from 'react-router';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react';
import { SiteHeader } from './SiteHeader';
import { RoomModeSwitcher } from '../RoomModeSwitcher';
import { ExpeditionThread } from '../ExpeditionThread';
import { useCollection } from '../../context/CollectionContext';
import {
  consumeRouteTransitionIntent,
  runViewTransition,
  type NavigationDirection,
} from '../../../lib/view-transition';

const CommandPalette = lazy(() =>
  import('../ui/CommandPalette').then((m) => ({ default: m.CommandPalette }))
);

const PARALLAX_EASE = [0.7, 0.05, 0.13, 1] as const;

// In-memory scroll map keyed by pathname so genuine back navigations restore exact scrollY
const routeScrollPositions = new Map<string, number>();

export function AppShell() {
  const { commandOpen, setCommandOpen, ensureLoaded } = useCollection();
  const location = useLocation();
  const navigate = useNavigate();
  const navigationType = useNavigationType();
  const outlet = useOutlet();
  const prefersReduced = useReducedMotion();

  const [navDirection, setNavDirection] = useState<NavigationDirection>('forward');
  const [veilVisible, setVeilVisible] = useState(false);
  const lastPathRef = useRef<string>(location.pathname);

  // Continuously track current route's scroll position so leaving saves exact offset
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

  // Ensure verified 19-object dataset is loaded as soon as any interior route mounts
  useEffect(() => {
    ensureLoaded();
  }, [ensureLoaded]);

  /**
   * Explicit 4-rule scroll contract (v6 Fix 2):
   *  1. Hash navigation (`#ficha-transparente`, `#guardian`) -> scroll to target element
   *     (elements declare `scroll-margin-top` to clear the 64px sticky header).
   *  2. Same-route navigation (filter/query change on `/collection`, `prevPath === pathname`) ->
   *     keep current scroll position without jumping.
   *  3. Genuine back navigation (native browser Back `navigationType === 'POP'` OR an explicit
   *     "← Volver" button that set a one-shot `'back'` intent) -> restore saved `scrollY`.
   *  4. Fresh navigation to a different route (nav link, logo, route sheet, search) ->
   *     `window.scrollTo({ top: 0 })`, always. No exceptions.
   */
  useEffect(() => {
    const prevPath = lastPathRef.current;
    const isSameRoute = prevPath === location.pathname;
    lastPathRef.current = location.pathname;

    // One-shot read: resets intent back to 'forward' immediately after reading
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
      // Rule 2: filter/query param change on the same route — preserve scroll
    } else if (isGenuineBack) {
      // Rule 3: browser back or explicit one-shot "← Volver" — restore saved scrollY
      const savedY = routeScrollPositions.get(location.pathname) ?? 0;
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: savedY, behavior: 'instant' as ScrollBehavior });
      });
    } else {
      // Rule 4: fresh navigation to a different route — always start at top (0)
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

        <SiteHeader onOpenSearch={() => setCommandOpen(true)} />

        <main
          id="main-content"
          tabIndex={-1}
          data-transition-system="polpharma-sheet"
          data-transition-dir={navDirection}
          data-transition-curve="cubic-bezier(0.7, 0.05, 0.13, 1)"
          data-transition-duration={`${Math.round(sheetDuration * 1000)}ms`}
          className="relative z-30 flex-1 overflow-x-clip outline-none"
        >
          {/* Scoped Polpharma directional veil under rising sheet (not a fixed fullscreen boot cover) */}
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
          {/* v6 Fix 9: crisp 2px dark ink thread line at top edge — zero pink wave */}
          <ExpeditionThread variant="footer" className="pt-2" />

          <div className="relative z-10 mx-auto flex max-w-7xl flex-col gap-5 px-4 pt-6 pb-10 text-xs text-[var(--color-muted)] sm:px-6 lg:px-8">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1 max-w-xl">
                <p className="font-display text-2xl font-medium tracking-[-0.03em] text-[var(--color-ink)]">
                  AMATOHTLI
                </p>
                <p>
                  Archivo multimuseo de arte precolombino · Museum Rietberg (Zúrich), Cleveland Museum of Art y Birmingham Museum of Art (CC0 / CC BY-SA).
                </p>
              </div>
              <div className="shrink-0">
                <RoomModeSwitcher compact />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--color-border)] pt-4">
              <span className="font-mono text-[11px]">
                SIN REGISTRO · METADATOS VERIFICABLES · ENLACES PERMANENTES DE CATÁLOGO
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
                  Volver a la puerta
                </Link>
                <Link
                  to="/museums"
                  onClick={(e) => {
                    e.preventDefault();
                    runViewTransition(() => navigate('/museums'), 'forward');
                  }}
                  className="hover:text-[var(--color-ink)] hover:underline"
                >
                  Para los museos
                </Link>
                <Link
                  to="/collection"
                  onClick={(e) => {
                    e.preventDefault();
                    runViewTransition(() => navigate('/collection'), 'forward');
                  }}
                  className="hover:text-[var(--color-ink)] hover:underline"
                >
                  Explorar colección
                </Link>
              </div>
            </div>
          </div>
        </footer>

        {commandOpen && (
          <Suspense fallback={null}>
            <CommandPalette />
          </Suspense>
        )}
      </div>
    </MotionConfig>
  );
}
