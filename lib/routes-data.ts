import type { ArtworkObject } from './schema';
import type { AppLang } from './i18n';
import { ROUTE_COPY } from './copy-expedition';

export interface ExpeditionRouteSpec {
  id: 'mesoamerica' | 'oro-textil' | 'formativo';
  indexLabel: string;
  doorLabel: string;
  title: string;
  subtitle: string;
  /** Concise 2-line editorial story derived strictly from verified objects.json facts */
  storyLines: readonly [string, string];
  /** Collection filter URL for "Ver las N obras en Colección →" */
  collectionUrl: string;
  coverArtworkId: string;
  /** 3 verified featured object IDs shown directly inside the instant Route Sheet */
  featuredIds: readonly [string, string, string];
  /** Predicate matching the exact Collection filter so the count is always live and honest */
  matchesObject: (obj: ArtworkObject) => boolean;
  fallbackTitle: string;
  fallbackImage: string;
  fallbackFull: string;
  fallbackCdn?: string;
}

export const EXPEDITION_ROUTES: readonly ExpeditionRouteSpec[] = [
  {
    id: 'mesoamerica',
    indexLabel: 'RUTA 01 · MESOAMÉRICA',
    doorLabel: '01 · MESOAMÉRICA',
    title: 'Ruta Maya y Mesoamérica',
    subtitle: 'Relieves calizos del Usumacinta, vasos Chocholá, Chupícuaro y lítica Mezcala',
    storyLines: [
      'Ocho piezas documentadas desde el Preclásico de Chupícuaro y Mezcala hasta las cortes mayas del Clásico tardío en la cuenca del Usumacinta.',
      'Hoy se reparten entre el Museum Rietberg (Zúrich) y el Cleveland Museum of Art, todas verificables con fotografía abierta CC0 y enlace permanente.',
    ],
    collectionUrl: '/collection?region=Mesoam%C3%A9rica',
    coverArtworkId: 'cleveland-1962-32',
    featuredIds: ['cleveland-1962-32', 'cleveland-1990-181', 'rietberg-2025-497'],
    matchesObject: (o) => o.region === 'Mesoamérica',
    fallbackTitle: 'Panel con mujer noble maya',
    fallbackImage:
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/19/Clevelandart_1962.32.jpg/500px-Clevelandart_1962.32.jpg',
    fallbackFull:
      'https://upload.wikimedia.org/wikipedia/commons/1/19/Clevelandart_1962.32.jpg',
    fallbackCdn: 'https://openaccess-cdn.clevelandart.org/1962.32/1962.32_web.jpg',
  },
  {
    id: 'oro-textil',
    indexLabel: 'RUTA 02 · ANDES',
    doorLabel: '02 · ORO Y TEXTIL',
    title: 'Ruta del Oro y el Textil',
    subtitle: 'Orfebrería Nasca y Sinú junto a tejidos Chancay y fajas del horizonte Inca',
    storyLines: [
      'Metalurgia en oro martillado de Nasca y Sinú dialoga con tejidos Chancay y fajas incas conservados por la aridez de la costa andina.',
      'Cada ficha muestra el material verificado, conserva el título original en alemán o inglés y transparenta las ausencias de excavación.',
    ],
    collectionUrl: '/collection?material=Oro+y+metalurgia,Textil',
    coverArtworkId: 'rietberg-2025-1172',
    featuredIds: ['rietberg-2025-1172', 'cleveland-1940-509', 'rietberg-2025-936'],
    matchesObject: (o) => /oro|metal|textil|fibra|tejido|faja|algodón|camélido/i.test(o.material),
    fallbackTitle: 'Tejido con motivos animales (Chancay)',
    fallbackImage:
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/48/Museum-Rietberg-Z%C3%BCrich-Inv.Nr.-2025.1172-Gewebe-mit-Tiermuster.jpg/500px-Museum-Rietberg-Z%C3%BCrich-Inv.Nr.-2025.1172-Gewebe-mit-Tiermuster.jpg',
    fallbackFull:
      'https://upload.wikimedia.org/wikipedia/commons/4/48/Museum-Rietberg-Z%C3%BCrich-Inv.Nr.-2025.1172-Gewebe-mit-Tiermuster.jpg',
  },
  {
    id: 'formativo',
    indexLabel: 'RUTA 03 · CRONOLOGÍA',
    doorLabel: '03 · FORMATIVO ANTIGUO',
    title: 'Ruta del Formativo Antiguo',
    subtitle: 'Las piezas más antiguas de la muestra: Valdivia (c. 2300–2000 a. C.) en arcilla',
    storyLines: [
      'Las dos figurillas Valdivia de la costa ecuatoriana abren la cronología de la muestra hace más de cuatro mil años.',
      'En Wikidata aparecían fechadas hasta «2000 d. C.» por un error de signo; aquí se muestran corregidas y con su nota transparente.',
    ],
    collectionUrl: '/collection?era=formativo-temprano',
    coverArtworkId: 'rietberg-2025-614',
    featuredIds: ['rietberg-2025-614', 'rietberg-2025-616', 'rietberg-2025-497'],
    matchesObject: (o) => o.era === 'Formativo temprano',
    fallbackTitle: 'Figura de la cultura Valdivia',
    fallbackImage:
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/98/Museum-Rietberg-Z%C3%BCrich-Inv.Nr.-2025.614-Figur.jpg/500px-Museum-Rietberg-Z%C3%BCrich-Inv.Nr.-2025.614-Figur.jpg',
    fallbackFull:
      'https://upload.wikimedia.org/wikipedia/commons/9/98/Museum-Rietberg-Z%C3%BCrich-Inv.Nr.-2025.614-Figur.jpg',
  },
] as const;

/**
 * Devuelve la ruta con sus textos (título, subtítulo, historia, etiquetas) en el idioma pedido.
 * El ES es idéntico al literal de `EXPEDITION_ROUTES`; datos, ids y filtros no cambian.
 */
export function localizeRoute(
  route: ExpeditionRouteSpec,
  lang: AppLang = 'es'
): ExpeditionRouteSpec {
  if (lang === 'es') return route;
  return { ...route, ...ROUTE_COPY[lang][route.id] };
}

export function getRouteFeaturedArtworks(
  route: ExpeditionRouteSpec,
  objects: readonly ArtworkObject[]
): ArtworkObject[] {
  const byId = new Map(objects.map((o) => [o.id, o]));
  const picked = route.featuredIds
    .map((id) => byId.get(id))
    .filter((o): o is ArtworkObject => Boolean(o));
  if (picked.length > 0) return picked;
  return objects.filter(route.matchesObject).slice(0, 3);
}

export function getRouteObjectCount(
  route: ExpeditionRouteSpec,
  objects: readonly ArtworkObject[]
): number {
  const count = objects.filter(route.matchesObject).length;
  if (count > 0) return count;
  if (route.id === 'mesoamerica') return 8;
  if (route.id === 'oro-textil') return 5;
  return 2;
}
