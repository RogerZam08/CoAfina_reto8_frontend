import { createElement, lazy, useState, type ComponentType } from 'react';
import type React from 'react';
import { routeModules } from './route-modules';

/**
 * `lazy` que no suspende si su módulo ya se precargó (T-051). Con `React.lazy` a secas, el primer
 * render siempre suspende y el `Suspense` recién montado enseña su esqueleto: al salir de la portada
 * se veían ~340 ms de página vacía, sin portada ni figuras. La portada precarga el Inicio; al navegar,
 * React monta el Inicio en la transición mientras la banda sigue en pantalla.
 * El componente elegido se fija al montar para no remontar el árbol cuando el módulo llega después.
 */
// Las rutas no reciben props: el componente se tipa sin ellas.
type RouteComponent = ComponentType<Record<string, never>>;

function preloadableLazy(factory: () => Promise<{ default: () => React.ReactNode }>) {
  let loaded: RouteComponent | null = null;
  let pending: Promise<{ default: RouteComponent }> | null = null;
  const load = () =>
    (pending ??= factory().then((m) => {
      loaded = m.default as RouteComponent;
      return { default: loaded };
    }));
  const Lazy = lazy(load);
  function PreloadableRoute() {
    const [Component] = useState<RouteComponent>(() => loaded ?? Lazy);
    return createElement(Component);
  }
  const preload = () => {
    void load().catch(() => {
      pending = null;
    });
  };
  return { Route: PreloadableRoute, preload };
}

const shell = preloadableLazy(() => import('../components/layout/AppShell').then((m) => ({ default: m.AppShell })));
const home = preloadableLazy(routeModules.home);

export const AppShellRoute = shell.Route;
export const HomeRoute = home.Route;

/** Enlace directo a una sala interior (T-052): pide la cabecera a la vez que la sala. */
export const preloadShell = shell.preload;

/** La portada lo llama al montarse: cabecera e Inicio quedan listos antes del clic. */
export function preloadInterior() {
  shell.preload();
  home.preload();
}
