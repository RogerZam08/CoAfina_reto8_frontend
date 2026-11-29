/**
 * Textos de interfaz para la página de Inicio (/home) en ES y EN (T-056).
 * Sigue el vocabulario de lib/i18n.ts y los criterios de T-053:
 * - Fechas con BCE/CE en inglés.
 * - Zúrich -> Zurich.
 * - Vocabulario consistente («works», «record», «catalogue», «collection»).
 * - Frases con variables como funciones que devuelven la frase completa.
 */
import type { AppLang } from './i18n';

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

export interface StepCopy {
  num: string;
  top: string;
  bottom: string;
  body: string;
}

export interface VoiceCopy {
  id: string;
  routeLabel: string;
  voice: string;
}

export const COPY_HOME = {
  es: {
    search: {
      rowAria: 'Búsqueda rápida',
      formAria: 'Buscar en el catálogo',
      placeholder: 'Busca cultura, material, museo o inventario (p. ej. Valdivia, oro, 1962.32)…',
      inputAria: 'Buscar obras',
      submit: 'Buscar',
      quickAccess: 'Accesos:',
    },
    hero: {
      ariaLabel: 'Héroe del archivo',
      statsBusyAria: 'Cargando estadísticas',
      artworkAlt: (title: string, culture: string, museum: string) =>
        `${title}. ${culture}, ${museum}`,
      openRecordAria: (title: string) => `: ${title}`,
    },
    voices: {
      sectionAria: 'Voces del archivo',
      kicker: '[ VOCES DEL ARCHIVO · SALA DE LECTURA ]',
      heading: 'Las obras hablan desde sus datos',
      intro:
        'Cada frase proviene únicamente del origen, fecha, material e inventario verificados en su catálogo abierto — una pieza por cada ruta.',
      items: [
        {
          id: 'cleveland-1962-32',
          routeLabel: 'Ruta Maya y Mesoamérica',
          voice:
            '«Fui tallada en piedra caliza en la cuenca del río Usumacinta (c. 795 d. C.). Hoy vivo en Cleveland con el inventario 1962.32.»',
        },
        {
          id: 'rietberg-2025-614',
          routeLabel: 'Ruta del Formativo Antiguo',
          voice:
            '«Nací en arcilla cocida en la costa de Ecuador hacia 2300–2000 a. C. Hoy vivo en Zúrich con el inventario 2025.614.»',
        },
        {
          id: 'rietberg-2025-1172',
          routeLabel: 'Ruta del Oro y el Textil',
          voice:
            '«Me tejieron en fibra natural en la Costa Central del Perú (1000–1470 d. C.). Hoy vivo en Zúrich con el inventario 2025.1172.»',
        },
      ] as const,
      openRecord: 'Abrir su ficha →',
    },
    steps: {
      kicker: '[ ACTO 02 · CÓMO FUNCIONA LA EXPEDICIÓN ]',
      heading: 'Tres pasos sin barreras',
      intro:
        'Sin cuentas, sin muros de registro y con cada pieza enlazada a su catálogo institucional original.',
      items: [
        {
          num: '01',
          top: 'Elige',
          bottom: 'tu ruta',
          body: 'Empieza por región, por el recorrido cartográfico o por una de las tres puertas temáticas de la muestra.',
        },
        {
          num: '02',
          top: 'Sigue',
          bottom: 'el mapa',
          body: 'Observa el arco que une la región de origen en las Américas con el museo que hoy conserva la pieza.',
        },
        {
          num: '03',
          top: 'Abre',
          bottom: 'el expediente',
          body: 'Inspecciona capas fotográficas, ficha transparente de lo conocido y desconocido, y enlace permanente al catálogo.',
        },
      ] as const,
    },
    curation: {
      kicker: '[ ACTO 03 · SELECCIÓN CURATORIAL ]',
      heading: 'Piezas para abrir la conversación',
      counter: (shown: number, total: number) =>
        `${shown} DE ${total} ${plural(total, 'OBRA', 'OBRAS')}`,
      teasingLine: 'Podríamos seguir, pero hay una colección entera para eso',
      kitKicker: '[ KIT DEL EXPLORADOR · HERRAMIENTAS DE SALA ]',
      cards: {
        expedition: {
          tag: 'EXPEDICIÓN',
          title: 'El viaje de la pieza',
        },
        challenge: {
          tag: 'RETO GEOGRÁFICO + PERFIL',
          title: '¿De dónde viene? ¿Dónde está hoy?',
        },
        curation: {
          tag: 'CURADURÍA PROPIA',
          title: 'Crea y comparte tu galería',
        },
        timeline: {
          tag: '4 000 AÑOS EN CAPÍTULOS',
          title: 'Línea de tiempo viva',
        },
      },
    },
    museums: {
      kicker: '[ ACTO 04 · PARA LOS MUSEOS ]',
      heading: 'La repatriación digital empieza con metadatos legibles.',
      summary: (works: number, museums: number) =>
        `${works} ${plural(works, 'obra', 'obras')} · ${museums} ${plural(museums, 'museo', 'museos')}. Consulta la tabla de equivalencias y las 9 recomendaciones técnicas.`,
      cta: 'Abrir Para los museos',
    },
  },
  en: {
    search: {
      rowAria: 'Quick search',
      formAria: 'Search the catalogue',
      placeholder: 'Search culture, material, museum, or inventory (e.g. Valdivia, gold, 1962.32)…',
      inputAria: 'Search works',
      submit: 'Search',
      quickAccess: 'Quick access:',
    },
    hero: {
      ariaLabel: 'Archive hero',
      statsBusyAria: 'Loading statistics',
      artworkAlt: (title: string, culture: string, museum: string) =>
        `${title}. ${culture}, ${museum}`,
      openRecordAria: (title: string) => `: ${title}`,
    },
    voices: {
      sectionAria: 'Voices from the archive',
      kicker: '[ VOICES FROM THE ARCHIVE · READING ROOM ]',
      heading: 'The works speak from their data',
      intro:
        'Each sentence comes solely from the verified origin, date, material, and inventory in its open catalogue — one piece per route.',
      items: [
        {
          id: 'cleveland-1962-32',
          routeLabel: 'Maya and Mesoamerica route',
          voice:
            '“I was carved in limestone in the Usumacinta river basin (c. 795 CE). Today I live in Cleveland under inventory 1962.32.”',
        },
        {
          id: 'rietberg-2025-614',
          routeLabel: 'Early Formative route',
          voice:
            '“I was born in fired clay on the coast of Ecuador around 2300–2000 BCE. Today I live in Zurich under inventory 2025.614.”',
        },
        {
          id: 'rietberg-2025-1172',
          routeLabel: 'Gold and textile route',
          voice:
            '“I was woven in natural fiber on the Central Coast of Peru (1000–1470 CE). Today I live in Zurich under inventory 2025.1172.”',
        },
      ] as const,
      openRecord: 'Open record →',
    },
    steps: {
      kicker: '[ ACT 02 · HOW THE EXPEDITION WORKS ]',
      heading: 'Three steps without barriers',
      intro:
        'No accounts, no paywalls or sign-ups, and each piece linked to its original institutional catalogue.',
      items: [
        {
          num: '01',
          top: 'Choose',
          bottom: 'your route',
          body: 'Start by region, with the cartographic journey, or through one of the collection’s three themed doors.',
        },
        {
          num: '02',
          top: 'Follow',
          bottom: 'the map',
          body: 'Trace the arc connecting the region of origin in the Americas to the museum that preserves the piece today.',
        },
        {
          num: '03',
          top: 'Open',
          bottom: 'the record',
          body: 'Inspect photographic layers, a transparent record of the known and unknown, and a permanent link to the catalogue.',
        },
      ] as const,
    },
    curation: {
      kicker: '[ ACT 03 · CURATORIAL SELECTION ]',
      heading: 'Pieces to start the conversation',
      counter: (shown: number, total: number) =>
        `${shown} OF ${total} ${plural(total, 'WORK', 'WORKS')}`,
      teasingLine: 'We could keep going, but there is an entire collection for that',
      kitKicker: '[ EXPLORER KIT · GALLERY TOOLS ]',
      cards: {
        expedition: {
          tag: 'EXPEDITION',
          title: 'The journey of the piece',
        },
        challenge: {
          tag: 'GEOGRAPHY CHALLENGE + PROFILE',
          title: 'Where does it come from? Where is it today?',
        },
        curation: {
          tag: 'PERSONAL CURATION',
          title: 'Create and share your gallery',
        },
        timeline: {
          tag: '4,000 YEARS IN CHAPTERS',
          title: 'Living timeline',
        },
      },
    },
    museums: {
      kicker: '[ ACT 04 · FOR MUSEUMS ]',
      heading: 'Digital repatriation begins with readable metadata.',
      summary: (works: number, museums: number) =>
        `${works} ${plural(works, 'work', 'works')} · ${museums} ${plural(museums, 'museum', 'museums')}. Consult the equivalence table and the 9 technical recommendations.`,
      cta: 'Open For Museums',
    },
  },
} as const;

export type HomeCopy = (typeof COPY_HOME)['es'];

export function copyHome(lang: AppLang): HomeCopy {
  return COPY_HOME[lang] as unknown as HomeCopy;
}
