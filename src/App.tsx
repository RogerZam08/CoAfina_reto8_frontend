import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { CollectionProvider } from './context/CollectionContext';
import { DoorPage } from './routes/DoorPage';
import { preloadRoute, routeModules } from './routes/route-modules';
import { AppShellRoute, HomeRoute, preloadShell } from './routes/interior';

// Lazy-load AppShell + every interior route so the Door entrance downloads zero interior JS/JSON
// AppShell e Inicio se precargan desde la portada y no suspenden al llegar (T-051, routes/interior.ts).
const AppShell = AppShellRoute;
const HomePage = HomeRoute;
const MapPage = lazy(routeModules.map);
const CollectionPage = lazy(routeModules.collection);
const ObjectDetailPage = lazy(routeModules.object);
const TimelinePage = lazy(routeModules.timeline);
const GamesPage = lazy(routeModules.games);
const MuseumsPage = lazy(routeModules.museums);
const ColophonPage = lazy(routeModules.colofon);
const LegalPage = lazy(routeModules.legal);

// T-052: en un enlace directo a una sala interior, el chunk de la sala se pedía recién cuando AppShell
// terminaba de cargar y pintar (dos viajes en cadena). Se piden a la vez; la Puerta (/) sigue sin bajar nada interior.
if (typeof window !== 'undefined' && window.location.pathname !== '/') {
  preloadShell();
  preloadRoute(window.location.pathname);
}

const LEGAL_ROUTES = [
  { path: '/derechos-de-autor', section: 'copyright' },
  { path: '/privacidad', section: 'privacy' },
  { path: '/aviso-legal', section: 'legal' },
] as const;

/** Lee el idioma sin cargar lib/i18n (el peso de la portada importa). */
function storedLangIsEnglish(): boolean {
  try {
    return window.localStorage.getItem('amatohtli-lang') === 'en';
  } catch {
    return false;
  }
}

function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-label={storedLangIsEnglish() ? 'Loading section' : 'Cargando sección'}
      className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-6"
    >
      <div className="h-8 w-64 animate-pulse rounded bg-[var(--color-surface)]" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="aspect-square animate-pulse rounded-[12px] bg-[var(--color-surface)]"
          />
        ))}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <CollectionProvider>
        <Routes>
          <Route path="/" element={<DoorPage />} />
          <Route
            element={
              <Suspense fallback={<RouteLoadingFallback />}>
                <AppShell />
              </Suspense>
            }
          >
            <Route
              path="/home"
              element={
                <Suspense fallback={<RouteLoadingFallback />}>
                  <HomePage />
                </Suspense>
              }
            />
            <Route
              path="/map"
              element={
                <Suspense fallback={<RouteLoadingFallback />}>
                  <MapPage />
                </Suspense>
              }
            />
            <Route
              path="/collection"
              element={
                <Suspense fallback={<RouteLoadingFallback />}>
                  <CollectionPage />
                </Suspense>
              }
            />
            <Route
              path="/object/:id"
              element={
                <Suspense fallback={<RouteLoadingFallback />}>
                  <ObjectDetailPage />
                </Suspense>
              }
            />
            <Route
              path="/timeline"
              element={
                <Suspense fallback={<RouteLoadingFallback />}>
                  <TimelinePage />
                </Suspense>
              }
            />
            <Route
              path="/games"
              element={
                <Suspense fallback={<RouteLoadingFallback />}>
                  <GamesPage />
                </Suspense>
              }
            />
            <Route
              path="/museums"
              element={
                <Suspense fallback={<RouteLoadingFallback />}>
                  <MuseumsPage />
                </Suspense>
              }
            />
            <Route
              path="/colofon"
              element={
                <Suspense fallback={<RouteLoadingFallback />}>
                  <ColophonPage />
                </Suspense>
              }
            />
            {LEGAL_ROUTES.map((route) => (
              <Route
                key={route.path}
                path={route.path}
                element={
                  <Suspense fallback={<RouteLoadingFallback />}>
                    <LegalPage section={route.section} />
                  </Suspense>
                }
              />
            ))}
          </Route>
          <Route path="*" element={<Navigate to="/home" replace />} />
        </Routes>
      </CollectionProvider>
    </BrowserRouter>
  );
}
