// Share the import functions between the router and preloading by link intent.
export const routeModules = {
  home: () => import('./HomePage').then((module) => ({ default: module.HomePage })),
  map: () => import('./MapPage').then((module) => ({ default: module.MapPage })),
  collection: () => import('./CollectionPage').then((module) => ({ default: module.CollectionPage })),
  object: () => import('./ObjectDetailPage').then((module) => ({ default: module.ObjectDetailPage })),
  timeline: () => import('./TimelinePage').then((module) => ({ default: module.TimelinePage })),
  games: () => import('./GamesPage').then((module) => ({ default: module.GamesPage })),
  museums: () => import('./MuseumsPage').then((module) => ({ default: module.MuseumsPage })),
  colofon: () => import('./ColophonPage').then((module) => ({ default: module.ColophonPage })),
  // T-033 (Anghelo, cd74300): derechos de autor, privacidad y avisos legales.
  legal: () => import('./LegalPage').then((module) => ({ default: module.LegalPage })),
};

export function preloadRoute(pathname: string) {
  const segment = pathname.split('/')[1];
  if (Object.hasOwn(routeModules, segment)) {
    const load = routeModules[segment as keyof typeof routeModules];
    void load().catch(() => { /* Navigation handles a failed route load. */ });
  }
}
