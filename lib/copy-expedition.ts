/**
 * Textos de interfaz de las rutas de expedición, la hoja de ruta, la visita guiada
 * y la cinta del hilo (T-053). El ES es el texto literal que ya existía; el EN sigue
 * el vocabulario de lib/i18n.ts («works», «record», «Collection»).
 * Las frases con variables son funciones que devuelven la frase entera.
 */
import type { AppLang } from './i18n';

export interface RouteCopy {
  indexLabel: string;
  doorLabel: string;
  title: string;
  subtitle: string;
  storyLines: readonly [string, string];
  fallbackTitle: string;
}

export type RouteCopyId = 'mesoamerica' | 'oro-textil' | 'formativo';

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

export const ROUTE_COPY: Record<AppLang, Record<RouteCopyId, RouteCopy>> = {
  es: {
    mesoamerica: {
      indexLabel: 'RUTA 01 · MESOAMÉRICA',
      doorLabel: '01 · MESOAMÉRICA',
      title: 'Ruta Maya y Mesoamérica',
      subtitle: 'Relieves calizos del Usumacinta, vasos Chocholá, Chupícuaro y lítica Mezcala',
      storyLines: [
        'Ocho piezas documentadas desde el Preclásico de Chupícuaro y Mezcala hasta las cortes mayas del Clásico tardío en la cuenca del Usumacinta.',
        'Hoy se reparten entre el Museum Rietberg (Zúrich) y el Cleveland Museum of Art, todas verificables con fotografía abierta CC0 y enlace permanente.',
      ],
      fallbackTitle: 'Panel con mujer noble maya',
    },
    'oro-textil': {
      indexLabel: 'RUTA 02 · ANDES',
      doorLabel: '02 · ORO Y TEXTIL',
      title: 'Ruta del Oro y el Textil',
      subtitle: 'Orfebrería Nasca y Sinú junto a tejidos Chancay y fajas del horizonte Inca',
      storyLines: [
        'Metalurgia en oro martillado de Nasca y Sinú dialoga con tejidos Chancay y fajas incas conservados por la aridez de la costa andina.',
        'Cada ficha muestra el material verificado, conserva el título original en alemán o inglés y transparenta las ausencias de excavación.',
      ],
      fallbackTitle: 'Tejido con motivos animales (Chancay)',
    },
    formativo: {
      indexLabel: 'RUTA 03 · CRONOLOGÍA',
      doorLabel: '03 · FORMATIVO ANTIGUO',
      title: 'Ruta del Formativo Antiguo',
      subtitle: 'Las piezas más antiguas de la muestra: Valdivia (c. 2300–2000 a. C.) en arcilla',
      storyLines: [
        'Las dos figurillas Valdivia de la costa ecuatoriana abren la cronología de la muestra hace más de cuatro mil años.',
        'En Wikidata aparecían fechadas hasta «2000 d. C.» por un error de signo; aquí se muestran corregidas y con su nota transparente.',
      ],
      fallbackTitle: 'Figura de la cultura Valdivia',
    },
  },
  en: {
    mesoamerica: {
      indexLabel: 'ROUTE 01 · MESOAMERICA',
      doorLabel: '01 · MESOAMERICA',
      title: 'Maya and Mesoamerica route',
      subtitle: 'Limestone reliefs from the Usumacinta, Chocholá vessels, Chupícuaro and Mezcala stonework',
      storyLines: [
        'Eight documented pieces, from the Preclassic of Chupícuaro and Mezcala to the Maya courts of the Late Classic in the Usumacinta basin.',
        'Today they are split between the Museum Rietberg (Zurich) and the Cleveland Museum of Art. Each one is verifiable, with an open CC0 photograph and a permanent link.',
      ],
      fallbackTitle: 'Panel with a Maya noblewoman',
    },
    'oro-textil': {
      indexLabel: 'ROUTE 02 · ANDES',
      doorLabel: '02 · GOLD AND TEXTILE',
      title: 'Gold and textile route',
      subtitle: 'Nasca and Sinú metalwork beside Chancay textiles and Inca-horizon sashes',
      storyLines: [
        'Hammered gold from Nasca and Sinú sits beside Chancay textiles and Inca sashes, preserved by the dry Andean coast.',
        'Each record shows the verified material, keeps the original German or English title and states what excavation data is missing.',
      ],
      fallbackTitle: 'Textile with animal motifs (Chancay)',
    },
    formativo: {
      indexLabel: 'ROUTE 03 · CHRONOLOGY',
      doorLabel: '03 · EARLY FORMATIVE',
      title: 'Early Formative route',
      subtitle: 'The oldest pieces in the collection: Valdivia clay (c. 2300–2000 BCE)',
      storyLines: [
        'The two Valdivia figurines from the Ecuadorian coast open the collection’s chronology more than four thousand years ago.',
        'Wikidata dated them as late as “2000 CE” because of a sign error. Here they appear corrected, with a note explaining the fix.',
      ],
      fallbackTitle: 'Figure from the Valdivia culture',
    },
  },
};

export const COPY = {
  es: {
    routes: {
      openSheetAria: (title: string) => `Abrir hoja de ${title}`,
      verifiedWorks: (n: number) => `${n} ${plural(n, 'obra verificada', 'obras verificadas')}`,
      openRoute: 'Abrir ruta y piezas',
      kicker: '[ ACTO 01 · TRES RUTAS DE EXPEDICIÓN ]',
      heading: 'Tres puertas temáticas dentro del archivo',
      intro:
        'Elige una ruta para leer su contexto y explorar las piezas destacadas antes de abrir la colección filtrada.',
      mobileTablistAria: 'Selector de ruta móvil',
      viewRouteAria: (title: string) => `Ver ${title}`,
    },
    sheet: {
      header: (indexLabel: string, n: number) =>
        `[ ${indexLabel} · ${n} ${plural(n, 'OBRA', 'OBRAS')} VERIFICADAS ]`,
      closeAria: 'Cerrar hoja de ruta',
      featured: (n: number) => `[ ${n} PIEZAS DESTACADAS DE ESTA RUTA · CLIC PARA ABRIR FICHA ]`,
      openRecord: 'Abrir ficha →',
      footer: (n: number) =>
        `${n} ${plural(n, 'obra', 'obras')} en esta ruta · CC0 verificable`,
      stay: 'Seguir aquí',
      viewCollection: (n: number) =>
        `Ver las ${n} ${plural(n, 'obra', 'obras')} en Colección`,
    },
    guided: {
      bar: 'Visita guiada',
      auto: 'Recorrido automático',
      pause: 'Pausar',
      resume: 'Continuar',
      exit: 'Salir',
      previous: 'Anterior',
      nextStop: 'Siguiente',
      restart: 'Reiniciar visita',
      stop: 'Parada',
      map: 'Atlas de procedencias',
      valdivia: 'Esta figurilla de cerámica pertenece a la tradición alfarera Valdivia. Su fecha permite situarla entre las obras más antiguas de la visita.',
      openMap: 'Explorar el atlas',
      openFile: 'Ver ficha',
      viewTimeline: 'Ver línea de tiempo',
      stop5Title: 'Las obras del recorrido',
      readMuseums: 'Guía para los museos',
      collection: 'Explorar la colección',
      missing: 'Ficha no disponible',
      sync: 'Actualizando el catálogo…',
      partial: 'Solo está disponible la muestra curada.',
      stop5Summary: (visited: number, visitedMuseums: number) =>
        `La visita reúne ${visited} ${plural(visited, 'obra', 'obras')} de ${visitedMuseums} ${plural(visitedMuseums, 'museo', 'museos')}.`,
    },
    thread: {
      ribbonAria: 'Cinta en movimiento; se pausa al pasar el cursor por encima',
    },
  },
  en: {
    routes: {
      openSheetAria: (title: string) => `Open route sheet: ${title}`,
      verifiedWorks: (n: number) => `${n} ${plural(n, 'verified work', 'verified works')}`,
      openRoute: 'Open route and pieces',
      kicker: '[ ACT 01 · THREE EXPEDITION ROUTES ]',
      heading: 'Three themed doors into the archive',
      intro:
        'Pick a route to read its context and explore the featured pieces before you open the filtered collection.',
      mobileTablistAria: 'Mobile route selector',
      viewRouteAria: (title: string) => `View ${title}`,
    },
    sheet: {
      header: (indexLabel: string, n: number) =>
        `[ ${indexLabel} · ${n} VERIFIED ${plural(n, 'WORK', 'WORKS')} ]`,
      closeAria: 'Close route sheet',
      featured: (n: number) => `[ ${n} FEATURED PIECES ON THIS ROUTE · CLICK TO OPEN RECORD ]`,
      openRecord: 'Open record →',
      footer: (n: number) =>
        `${n} ${plural(n, 'work', 'works')} on this route · verifiable CC0`,
      stay: 'Stay here',
      viewCollection: (n: number) =>
        `View ${n} ${plural(n, 'work', 'works')} in Collection`,
    },
    guided: {
      bar: 'Guided tour',
      auto: 'Automatic tour',
      pause: 'Pause',
      resume: 'Resume',
      exit: 'Exit',
      previous: 'Previous',
      nextStop: 'Next',
      restart: 'Restart tour',
      stop: 'Stop',
      map: 'Atlas of origins',
      valdivia: 'This ceramic figure belongs to the Valdivia pottery tradition. Its date places it among the oldest works in this tour.',
      openMap: 'Explore the atlas',
      openFile: 'View record',
      viewTimeline: 'View timeline',
      stop5Title: 'Works in this tour',
      readMuseums: 'Guide for museums',
      collection: 'Explore the collection',
      missing: 'Record unavailable',
      sync: 'Updating the catalogue…',
      partial: 'Only the curated selection is available.',
      stop5Summary: (visited: number, visitedMuseums: number) =>
        `This visit gathers ${visited} ${plural(visited, 'work', 'works')} from ${visitedMuseums} ${plural(visitedMuseums, 'museum', 'museums')}.`,
    },
    thread: {
      ribbonAria: 'Moving ribbon; it pauses when you hover over it',
    },
  },
} as const;

export type ExpeditionCopy = (typeof COPY)['es'];

export function expeditionCopy(lang: AppLang): ExpeditionCopy {
  return COPY[lang] as unknown as ExpeditionCopy;
}
