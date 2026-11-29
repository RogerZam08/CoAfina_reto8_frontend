import type { AppLang } from './i18n';
import type { CatalogStats } from './catalog-stats';
import { jurorMapNote } from './catalog-stats';

/**
 * T-053 · Textos de la sala de inspección (zoom del Detalle), el selector de modo de sala,
 * el recorrido del jurado y la guía de primera visita. ES idéntico al literal anterior.
 * Datos de museo (descripción, procedencia, cultura, origen libre) no se traducen aquí.
 */

export type FocalLayerKey = 'superficie' | 'material' | 'tecnica' | 'inscripcion';
export type RoomModeKey = 'dia' | 'noche' | 'jade' | 'terracota' | 'neutro' | 'archivo';

export interface JurorStopCopy {
  title: string;
  note: string | ((stats: CatalogStats) => string);
  to: string;
}

const enCount = (n: number, one: string, many: string) =>
  `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;

/** Primera parada del recorrido del jurado en inglés, con las cifras vigentes. */
export function jurorMapNoteEn(stats: CatalogStats): string {
  if (stats.total === 0) return 'Loading the catalog to count the pieces on the map.';
  const amazonia = stats.byRegion['Amazonía'];
  return (
    `${enCount(stats.total, 'piece', 'pieces')} from ${enCount(stats.museums, 'museum', 'museums')}; ` +
    `${stats.located.toLocaleString('en-US')} with a region of origin on the map. ` +
    (amazonia > 0
      ? `Amazonia has ${enCount(amazonia, 'work', 'works')}.`
      : 'Amazonia has no works in the catalog and appears empty on the map.')
  );
}

const es = {
  zoom: {
    dialogAria: (title: string) => `Sala de inspección de ${title}`,
    eyebrow: (museum: string, inv: string) => `[ SALA DE INSPECCIÓN · ${museum} · ${inv} ]`,
    inventoryAbsent: 'INVENTARIO NO PUBLICADO',
    lens: 'Lupa 2.5×',
    closeAria: 'Cerrar sala de inspección',
    lensHint: 'Pasa el cursor sobre la imagen para ampliar 2.5×',
    loaded: 'Original cargado',
    loading: '1280w activo · cargando original…',
    imageAlt: (title: string) => `${title} en alta resolución`,
    zoomOutAria: 'Alejar imagen',
    zoomInAria: 'Acercar imagen',
    fit: 'Ajustar',
    resetAria: 'Restablecer encuadre',
    minimapAria: 'Minimapa de encuadre: haz clic o arrastra para desplazar',
    asideAria: 'Ficha de la pieza en sala de inspección',
    originalTitle: (lang: string, title: string) => `Original (${lang}): «${title}»`,
    spanishTitleNote: 'Título en español',
    date: 'Fecha',
    license: 'Licencia',
    licenseOpen: 'Abierta',
    declaredOrigin: 'Origen declarado',
    currentMuseum: 'Museo actual',
    museumLine: (name: string, country: string, inv: string) => `${name} (${country}) · Inv. ${inv}`,
    materialAndSize: 'Material y medidas',
    provenance: 'Procedencia registrada',
    transparent: 'Ficha transparente · qué no consta',
    keyboard: 'Teclado: + / − zoom · Flechas mover · 0 ajustar · Esc cerrar',
    officialCatalog: 'Catálogo oficial',
  },
  focal: {
    superficie: '01 · SUPERFICIE',
    material: '02 · MATERIAL',
    tecnica: '03 · TÉCNICA',
    inscripcion: '04 · INSCRIPCIÓN / DETALLE',
  },
  focalLabel: {
    superficie: '01 · Superficie',
    material: '02 · Material',
    tecnica: '03 · Técnica',
    inscripcion: '04 · Inscripción / Detalle',
  },
  roomMode: {
    groupAria: 'Modo de sala',
    prefix: 'Modo de sala:',
    labels: {
      dia: 'Día',
      noche: 'Noche',
      jade: 'Jade',
      terracota: 'Terracota',
      neutro: 'Neutro',
      archivo: 'Archivo',
    },
  },
  juror: {
    regionAria: 'Recorrido guiado para el jurado',
    badge: 'MODO JURADO',
    exitAria: 'Salir del recorrido para el jurado',
    exit: 'Salir',
    next: 'Siguiente',
    finish: 'Finalizar',
    stops: [
      { title: 'Mapa de las Américas', note: jurorMapNote, to: '/map' },
      {
        title: 'Comparador de museos',
        note: 'Compara campo a campo una obra del Museum Rietberg frente a una del Cleveland Museum of Art.',
        to: '/museums#comparador-de-museos',
      },
      {
        title: '9 recomendaciones técnicas',
        note: 'Cada recomendación muestra una prueba real medida sobre la muestra verificada.',
        to: '/museums#recomendaciones-museos',
      },
      {
        title: 'Ficha transparente reversible',
        note: 'Da la vuelta a la ficha de una obra para inspeccionar tachaduras honestas ([ SIN REGISTRO ] / [ CORREGIDO ]).',
        to: '/object/cleveland-1962-32#ficha-transparente',
      },
    ] as readonly JurorStopCopy[],
  },
  tour: {
    regionAria: 'Guía contextual de primera visita',
    dismissAria: 'Omitir guía',
    skip: 'Omitir',
    next: 'Siguiente',
    done: 'Listo',
    steps: [
      {
        id: 'search',
        step: '1 de 3',
        anchorHint: 'Buscador (/)',
        title: 'Busca por cultura, material o museo',
        body: 'Pulsa / para escribir aquí o ⌘K en cualquier pantalla para abrir la paleta rápida.',
      },
      {
        id: 'map',
        step: '2 de 3',
        anchorHint: 'Mapa cultural',
        title: 'Sigue el viaje de origen a museo',
        body: 'En el mapa verás las piezas por región de origen y los arcos hasta el museo que las conserva.',
      },
      {
        id: 'save',
        step: '3 de 3',
        anchorHint: 'Guardar sin cuenta',
        title: 'Reúne tu recorrido localmente',
        body: 'Guarda piezas y colecciona sellos de expedición en tu navegador, sin registro.',
      },
    ],
  },
};

const en: typeof es = {
  zoom: {
    dialogAria: (title: string) => `Inspection room for ${title}`,
    eyebrow: (museum: string, inv: string) => `[ INSPECTION ROOM · ${museum} · ${inv} ]`,
    inventoryAbsent: 'INVENTORY NO. NOT PUBLISHED',
    lens: 'Lens 2.5×',
    closeAria: 'Close inspection room',
    lensHint: 'Hover over the image to magnify 2.5×',
    loaded: 'Original loaded',
    loading: '1280w active · loading original…',
    imageAlt: (title: string) => `${title}, high resolution`,
    zoomOutAria: 'Zoom out',
    zoomInAria: 'Zoom in',
    fit: 'Fit',
    resetAria: 'Reset framing',
    minimapAria: 'Framing minimap: click or drag to pan',
    asideAria: 'Object record in the inspection room',
    originalTitle: (lang: string, title: string) => `Original (${lang}): “${title}”`,
    spanishTitleNote: 'Title in Spanish',
    date: 'Date',
    license: 'License',
    licenseOpen: 'Open',
    declaredOrigin: 'Stated origin',
    currentMuseum: 'Current museum',
    museumLine: (name: string, country: string, inv: string) => `${name} (${country}) · Inv. ${inv}`,
    materialAndSize: 'Material and dimensions',
    provenance: 'Recorded provenance',
    transparent: 'Transparent record · what is not recorded',
    keyboard: 'Keyboard: + / − zoom · Arrows pan · 0 fit · Esc close',
    officialCatalog: 'Official catalog',
  },
  focal: {
    superficie: '01 · SURFACE',
    material: '02 · MATERIAL',
    tecnica: '03 · TECHNIQUE',
    inscripcion: '04 · INSCRIPTION / DETAIL',
  },
  focalLabel: {
    superficie: '01 · Surface',
    material: '02 · Material',
    tecnica: '03 · Technique',
    inscripcion: '04 · Inscription / Detail',
  },
  roomMode: {
    groupAria: 'Room mode',
    prefix: 'Room mode:',
    labels: {
      dia: 'Day',
      noche: 'Night',
      jade: 'Jade',
      terracota: 'Terracotta',
      neutro: 'Neutral',
      archivo: 'Archive',
    },
  },
  juror: {
    regionAria: 'Guided tour for the jury',
    badge: 'JURY MODE',
    exitAria: 'Exit the jury tour',
    exit: 'Exit',
    next: 'Next',
    finish: 'Finish',
    stops: [
      { title: 'Map of the Americas', note: jurorMapNoteEn, to: '/map' },
      {
        title: 'Museum comparator',
        note: 'Compare a Museum Rietberg piece with one from the Cleveland Museum of Art, field by field.',
        to: '/museums#comparador-de-museos',
      },
      {
        title: '9 technical recommendations',
        note: 'Each recommendation shows a real test measured on the verified sample.',
        to: '/museums#recomendaciones-museos',
      },
      {
        title: 'Reversible transparent record',
        note: 'Flip an object’s record to inspect honest strike-throughs ([ NOT RECORDED ] / [ CORRECTED ]).',
        to: '/object/cleveland-1962-32#ficha-transparente',
      },
    ],
  },
  tour: {
    regionAria: 'First-visit guide',
    dismissAria: 'Skip guide',
    skip: 'Skip',
    next: 'Next',
    done: 'Done',
    steps: [
      {
        id: 'search',
        step: '1 of 3',
        anchorHint: 'Search (/)',
        title: 'Search by culture, material or museum',
        body: 'Press / to type here, or ⌘K on any screen to open the quick palette.',
      },
      {
        id: 'map',
        step: '2 of 3',
        anchorHint: 'Cultural map',
        title: 'Follow the journey from origin to museum',
        body: 'The map shows pieces by region of origin, with arcs to the museum that holds them.',
      },
      {
        id: 'save',
        step: '3 of 3',
        anchorHint: 'Save without an account',
        title: 'Gather your route locally',
        body: 'Save pieces and collect expedition stamps in your browser, no sign-up needed.',
      },
    ],
  },
};

export const copyLooking = { es, en } as const;

export function lookingCopy(lang: AppLang) {
  return lang === 'en' ? en : es;
}

/** Etiqueta de capa focal («01 · Superficie» / «01 · Surface») para quien use `lib/focal.ts`. */
export function focalLayerLabel(id: FocalLayerKey, lang: AppLang): string {
  return lookingCopy(lang).focalLabel[id];
}
