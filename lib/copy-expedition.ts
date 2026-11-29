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
      bar: 'VISITA GUIADA · 5 PARADAS EN UN SOLO RECORRIDO',
      exit: 'Salir a exploración libre',
      nextStop: 'Siguiente parada',
      lastStop: 'Parada final',
      stop1Kicker: '[ PARADA 01 / 05 · EL ORIGEN ]',
      stop1Title: 'Todo empieza en una región, pero la obra vive a miles de kilómetros.',
      stop1Body:
        'Ocho piezas de esta muestra nacieron en Mesoamérica y hoy descansan entre Cleveland y Zúrich bajo licencias abiertas CC0.',
      openMap: 'Abrir mapa completo',
      mapAria: 'Acercamiento cartográfico a Mesoamérica y su trayectoria hacia Cleveland',
      stop2Kicker: (date: string) => `[ PARADA 02 / 05 · MESOAMÉRICA · ${date} ]`,
      stop2Body:
        'Tallada en piedra caliza en la cuenca del Usumacinta, esta placa conserva glifos legibles que solo cobran sentido cuando la fotografía se entrega sin compresión borrosa y con catálogo verificable.',
      openFile: 'Abrir expediente',
      stop3Kicker: (date: string) => `[ PARADA 03 / 05 · FORMATIVO TEMPRANO · ${date} ]`,
      stop3Body: (date: string) =>
        `Un error de signo en Wikidata la colocaba en el siglo XXI; mostrar la corrección (${date}) dentro de la ficha convierte un fallo técnico en transparencia curatorial.`,
      viewTimeline: 'Ver línea de tiempo',
      stop4Kicker: (date: string) => `[ PARADA 04 / 05 · ANDES · ${date} ]`,
      stop4Body:
        'Tejido en la costa central del Perú y donado al Museum Rietberg en 2025: su catálogo original aparecía solo en alemán («Gewebe mit Tiermuster»). Aquí dialoga en español sin perder el dato original.',
      inspectLayers: 'Inspeccionar capas',
      stop5Kicker: '[ PARADA 05 / 05 · RECORRIDO COMPLETO ]',
      stop5Title: 'Recorrido completo',
      stop5Summary: (visited: number, visitedMuseums: number) =>
        `La visita reúne ${visited} obras de ${visitedMuseums} museos.`,
      stop5Collection: (total: number, museums: number) =>
        `En la colección disponible puedes explorar ${total} obras de ${museums} museos.`,
      backToFree: 'Volver a explorar libremente',
      goMap: 'Ir al mapa',
      readMuseums: 'Leer la guía para los museos',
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
      bar: 'GUIDED VISIT · 5 STOPS IN ONE TOUR',
      exit: 'Exit to free exploration',
      nextStop: 'Next stop',
      lastStop: 'Final stop',
      stop1Kicker: '[ STOP 01 / 05 · THE ORIGIN ]',
      stop1Title: 'It all starts in one region, but the work now lives thousands of kilometers away.',
      stop1Body:
        'Eight pieces in this collection were made in Mesoamerica. Today they rest in Cleveland and Zurich under open CC0 licenses.',
      openMap: 'Open full map',
      mapAria: 'Map close-up of Mesoamerica and its path toward Cleveland',
      stop2Kicker: (date: string) => `[ STOP 02 / 05 · MESOAMERICA · ${date} ]`,
      stop2Body:
        'Carved in limestone in the Usumacinta basin, this panel keeps legible glyphs. They only make sense when the photograph arrives without blurry compression and with a verifiable catalog.',
      openFile: 'Open record',
      stop3Kicker: (date: string) => `[ STOP 03 / 05 · EARLY FORMATIVE · ${date} ]`,
      stop3Body: (date: string) =>
        `A sign error in Wikidata placed it in the 21st century. Showing the correction (${date}) inside the record turns a technical fault into curatorial transparency.`,
      viewTimeline: 'View timeline',
      stop4Kicker: (date: string) => `[ STOP 04 / 05 · ANDES · ${date} ]`,
      stop4Body:
        'Woven on the central coast of Peru and donated to the Museum Rietberg in 2025. Its original catalog entry was only in German (“Gewebe mit Tiermuster”). Here it speaks English without losing the original data.',
      inspectLayers: 'Inspect layers',
      stop5Kicker: '[ STOP 05 / 05 · TOUR COMPLETE ]',
      stop5Title: 'Tour complete',
      stop5Summary: (visited: number, visitedMuseums: number) =>
        `This visit gathers ${visited} ${plural(visited, 'work', 'works')} from ${visitedMuseums} ${plural(visitedMuseums, 'museum', 'museums')}.`,
      stop5Collection: (total: number, museums: number) =>
        `In the available collection you can explore ${total} ${plural(total, 'work', 'works')} from ${museums} ${plural(museums, 'museum', 'museums')}.`,
      backToFree: 'Back to free exploration',
      goMap: 'Go to the map',
      readMuseums: 'Read the guide for museums',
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
