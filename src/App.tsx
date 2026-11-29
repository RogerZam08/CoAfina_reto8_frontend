import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { CollectionProvider } from './context/CollectionContext';
import { LanguageProvider } from './context/LanguageContext';
import { DoorPage } from './routes/DoorPage';

// Lazy-load AppShell + every interior route so the Door entrance downloads zero interior JS/JSON
const AppShell = lazy(() =>
  import('./components/layout/AppShell').then((m) => ({ default: m.AppShell }))
);
const HomePage = lazy(() =>
  import('./routes/HomePage').then((m) => ({ default: m.HomePage }))
);
const MapPage = lazy(() =>
  import('./routes/MapPage').then((m) => ({ default: m.MapPage }))
);
const CollectionPage = lazy(() =>
  import('./routes/CollectionPage').then((m) => ({ default: m.CollectionPage }))
);
const ObjectDetailPage = lazy(() =>
  import('./routes/ObjectDetailPage').then((m) => ({ default: m.ObjectDetailPage }))
);
const TimelinePage = lazy(() =>
  import('./routes/TimelinePage').then((m) => ({ default: m.TimelinePage }))
);
const GamesPage = lazy(() =>
  import('./routes/GamesPage').then((m) => ({ default: m.GamesPage }))
);
const MuseumsPage = lazy(() =>
  import('./routes/MuseumsPage').then((m) => ({ default: m.MuseumsPage }))
);
const LegalPage = lazy(() =>
  import('./routes/LegalPage').then((m) => ({ default: m.LegalPage }))
);

function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-label="Cargando sección"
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
      <LanguageProvider>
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
              path="/derechos-de-autor"
              element={
                <Suspense fallback={<RouteLoadingFallback />}>
                  <LegalPage section="copyright" />
                </Suspense>
              }
            />
            <Route
              path="/privacidad"
              element={
                <Suspense fallback={<RouteLoadingFallback />}>
                  <LegalPage section="privacy" />
                </Suspense>
              }
            />
            <Route
              path="/aviso-legal"
              element={
                <Suspense fallback={<RouteLoadingFallback />}>
                  <LegalPage section="legal" />
                </Suspense>
              }
            />
          </Route>
          <Route path="*" element={<Navigate to="/home" replace />} />
        </Routes>
        </CollectionProvider>
      </LanguageProvider>
    </BrowserRouter>
  );
}
