import { Suspense, lazy, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigationType, useOutlet } from 'react-router';
import { MotionConfig } from 'motion/react';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';
import { LanguageProvider, useLanguage } from '../../context/LanguageContext';
import '../procession/procession.css';
import { JurorModeBar } from '../JurorModeBar';
import { useCollection } from '../../context/CollectionContext';
import { preloadRoute } from '../../routes/route-modules';
import { routeTitle } from '../../../lib/route-titles';
import { localizedTitle } from '../../../lib/i18n-data';
import {
  consumeRouteTransitionIntent,
  type NavigationDirection,
} from '../../../lib/view-transition';

const CommandPalette = lazy(() =>
  import('../ui/CommandPalette').then((m) => ({ default: m.CommandPalette }))
);

function preloadLink(target: EventTarget | null, pathname: string, previousTarget?: EventTarget | null) {
  const link = target instanceof Element ? target.closest<HTMLAnchorElement>('a[href]') : null;
  if (!link || link.origin !== window.location.origin || link.pathname === pathname) return;
  if (previousTarget instanceof Node && link.contains(previousTarget)) return;
  preloadRoute(link.pathname);
}

// Browser traversal restores individual entries. Explicit «Volver» uses the last position of the route.
const entryScrollPositions = new Map<string, number>();
const routeScrollPositions = new Map<string, number>();

/**
 * T-033: el idioma ES/EN (trabajo de Anghelo) vive solo en el interior; la Puerta no carga
 * el diccionario y su presupuesto de peso no cambia.
 */
export function AppShell() {
  return (
    <LanguageProvider>
      <AppShellFrame />
    </LanguageProvider>
  );
}

function AppShellFrame() {
  const { commandOpen, setCommandOpen, ensureLoaded, loading, syncing, objects } = useCollection();
  const location = useLocation();
  const navigationType = useNavigationType();
  const outlet = useOutlet();
  const { lang } = useLanguage();
  const skipLabel = lang === 'en' ? 'Skip to main content' : 'Ir al contenido principal';

  const [navDirection, setNavDirection] = useState<NavigationDirection>('forward');
  const activeEntry = useRef(location);
  const entryIndex = useRef<number | undefined>(window.history.state?.idx);
  const restoredScroll = useRef(false);
  const waitingForMuseumCatalog = location.pathname === '/museums' && (loading || syncing);
  // T-057: la restauración de foco Colección→Detalle→Atrás (T-032 Q08) manda sobre el foco de ruta.
  const restoringFocus = useRef(false);
  const lastFocusedPath = useRef(location.pathname);
  const [routeAnnouncement, setRouteAnnouncement] = useState('');

  // T-057 (WCAG 2.4.2): el título de la pestaña sigue a la ruta, al idioma y, en Detalle, a la pieza.
  const objectId = useMemo(() => {
    if (!location.pathname.startsWith('/object/')) return null;
    const raw = location.pathname.slice('/object/'.length);
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw; // URL mal formada: el título cae a «Obra», sin romper la ruta.
    }
  }, [location.pathname]);
  const objectTitle = useMemo(() => {
    const artwork = objectId ? objects.find((o) => o.id === objectId) : undefined;
    return artwork ? localizedTitle(artwork, lang).text : null;
  }, [objectId, objects, lang]);
  const documentTitle = routeTitle(location.pathname, lang, objectTitle);
  useEffect(() => {
    document.title = documentTitle;
  }, [documentTitle]);

  useLayoutEffect(() => {
    const previousRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';

    const saveScroll = () => {
      const { key, pathname } = activeEntry.current;
      entryScrollPositions.set(key, window.scrollY);
      routeScrollPositions.set(pathname, window.scrollY);
    };
    const onScroll = () => {
      // A scroll caused by DOM replacement must not overwrite the outgoing entry.
      if ((window.history.state?.key ?? 'default') === activeEntry.current.key) saveScroll();
    };
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
      if (link?.origin === window.location.origin && !link.hasAttribute('download') &&
        (!link.target || link.target === '_self')) saveScroll();
    };
    // popstate already exposes the destination URL. Save under the last committed entry.
    document.addEventListener('click', onClick, true);
    window.addEventListener('popstate', saveScroll, true);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('popstate', saveScroll, true);
      window.removeEventListener('scroll', onScroll);
      window.history.scrollRestoration = previousRestoration;
    };
  }, []);

  useEffect(() => {
    ensureLoaded();
  }, [ensureLoaded]);

  useLayoutEffect(() => {
    const previous = activeEntry.current;
    const previousIndex = entryIndex.current;
    const nextIndex = Number(window.history.state?.idx);
    const changesRoute = previous.pathname !== location.pathname;
    const traversesHistory = navigationType === 'POP';
    activeEntry.current = location;
    entryIndex.current = nextIndex;

    const { direction } = consumeRouteTransitionIntent();
    if (changesRoute) {
      setNavDirection(traversesHistory && previousIndex !== undefined && nextIndex < previousIndex
        ? 'back'
        : direction);
    }

    const savedY = traversesHistory
      ? entryScrollPositions.get(location.key)
      : direction === 'back' && changesRoute
        ? routeScrollPositions.get(location.pathname)
        : undefined;

    restoredScroll.current = savedY !== undefined;
    if (savedY !== undefined || (!location.hash && changesRoute)) {
      window.scrollTo({ top: savedY ?? 0, behavior: 'instant' });
    }

    const origin = previous.state?.fromCollection;
    const focusTarget = typeof origin?.focusTarget === 'string' ? origin.focusTarget : null;
    restoringFocus.current = Boolean(traversesHistory && location.pathname === '/collection' &&
      previous.pathname.startsWith('/object/') && origin?.key === location.key && focusTarget !== null);
    if (!restoringFocus.current || focusTarget === null) return;

    const main = document.getElementById('main-content');
    if (!main) return;
    const selector = `[data-collection-focus="${CSS.escape(focusTarget)}"]`;
    const restoreFocus = () => {
      const trigger = main.querySelector<HTMLElement>(selector);
      if (!trigger) return false;
      if (document.activeElement === document.body) trigger.focus({ preventScroll: true });
      return true;
    };
    if (restoreFocus()) return;

    const observer = new MutationObserver(() => {
      if (restoreFocus()) observer.disconnect();
    });
    observer.observe(main, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [location, navigationType]);

  useLayoutEffect(() => {
    if (!location.hash || restoredScroll.current || waitingForMuseumCatalog) return;

    const targetId = location.hash.slice(1);
    let cancelled = false;
    let frame = 0;
    const findAnchor = () => {
      const target = document.getElementById(targetId);
      if (!target) return false;
      frame = requestAnimationFrame(() => {
        // Wait for the route transform and font metrics before computing the anchor offset.
        const animations = target.closest('.shell-sheet')?.getAnimations() ?? [];
        void Promise.allSettled([
          document.fonts.ready,
          ...animations.map((animation) => animation.finished),
        ]).then(() => {
          if (cancelled || !target.isConnected) return;
          if (target.hasAttribute('tabindex')) target.focus({ preventScroll: true });
          const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          target.scrollIntoView({ block: 'start', behavior: reduced ? 'instant' : 'smooth' });
        });
      });
      return true;
    };

    const observer = new MutationObserver(() => {
      if (findAnchor()) observer.disconnect();
    });
    if (!findAnchor()) {
      const main = document.getElementById('main-content');
      if (main) observer.observe(main, { childList: true, subtree: true });
    }
    const timeout = window.setTimeout(() => observer.disconnect(), 8000);
    return () => {
      cancelled = true;
      observer.disconnect();
      window.clearTimeout(timeout);
      window.cancelAnimationFrame(frame);
    };
  }, [location, waitingForMuseumCatalog]);

  // T-057 (WCAG 2.4.3): al cambiar de ruta el foco pasa al h1 de la vista nueva (o a <main> si no
  // tiene). No actúa en la carga inicial, en Puerta→Inicio (Inicio enfoca su h1), con ancla (#hash)
  // ni cuando se restaura el foco del disparador al volver a la Colección.
  useEffect(() => {
    if (lastFocusedPath.current === location.pathname) return;
    lastFocusedPath.current = location.pathname;
    setRouteAnnouncement('');
    if (location.hash || location.state?.fromDoor || restoringFocus.current) return;
    const main = document.getElementById('main-content');
    if (!main) return;

    const focusRoute = (fallback: boolean) => {
      const active = document.activeElement;
      // Si la vista ya enfocó algo propio dentro de <main>, se respeta.
      if (active && active !== main && main.contains(active)) return true;
      const heading = main.querySelector<HTMLElement>('h1');
      const target = heading ?? (fallback ? main : null);
      if (!target) return false;
      if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
      target.setAttribute('data-route-focus', '');
      target.focus({ preventScroll: true });
      // <main> no tiene nombre: sin h1 se anuncia el título de la vista.
      if (!heading) setRouteAnnouncement(document.title);
      return true;
    };

    if (focusRoute(false)) return;
    // La vista carga por partes (Suspense / datos): se espera su h1 hasta 4 s y luego <main>.
    const observer = new MutationObserver(() => {
      if (focusRoute(false)) observer.disconnect();
    });
    observer.observe(main, { childList: true, subtree: true });
    const timeout = window.setTimeout(() => {
      observer.disconnect();
      focusRoute(true);
    }, 4000);
    return () => {
      observer.disconnect();
      window.clearTimeout(timeout);
    };
  }, [location]);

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

  const fromDoorToHome = Boolean(location.state?.fromDoor) && location.pathname === '/home';

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="flex min-h-screen flex-col bg-[var(--color-canvas)] text-[var(--color-ink)]"
        onPointerOver={(event) => {
          if (event.pointerType !== 'touch') preloadLink(event.target, location.pathname, event.relatedTarget);
        }}
        onFocus={(event) => preloadLink(event.target, location.pathname)}
      >
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-[8px] focus:bg-[var(--color-ink)] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-[var(--color-canvas)]"
        >
          {skipLabel}
        </a>

        <SiteHeader onOpenSearch={() => setCommandOpen(true)} />

        <main
          id="main-content"
          tabIndex={-1}
          data-transition-system="polpharma-sheet"
          data-transition-dir={navDirection}
          data-transition-curve="var(--ease-osmo)"
          data-transition-duration={navDirection === 'back' ? '300ms' : '450ms'}
          className="relative z-30 flex-1 overflow-x-clip outline-none"
        >
          <div
            key={location.pathname + ':veil'}
            aria-hidden="true"
            data-testid="route-sheet-veil"
            className={`shell-veil pointer-events-none absolute inset-0 z-10 bg-[var(--color-ink)]${
              fromDoorToHome ? ' shell-veil--from-door' : ''
            }`}
          />
          <div
            key={location.pathname}
            className={`shell-sheet relative z-20 min-h-[calc(100vh-4rem)] bg-[var(--color-canvas)]${
              fromDoorToHome ? ' shell-sheet--from-door' : ''
            }`}
          >
            {outlet}
          </div>
        </main>

        <SiteFooter />

        <div role="status" className="sr-only">{routeAnnouncement}</div>

        <JurorModeBar />

        {commandOpen && (
          <Suspense fallback={null}>
            <CommandPalette />
          </Suspense>
        )}
      </div>
    </MotionConfig>
  );
}
