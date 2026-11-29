import type { EraBucketId } from './schema';
import type { AppLang } from './i18n';

/**
 * T-053 · Textos de la Línea de tiempo (ES/EN). El ES es literal al original.
 * Los textos con variables son funciones: una frase entera con parámetros.
 */

export interface EraEditorialCopy {
  highlight: string;
  /** Empieza por «Por qué importa:» / «Why it matters:»; la página lo quita y lo pone en el globo. */
  significance: string;
  navLabel: string;
}

const ERA_EDITORIAL_ES: Record<EraBucketId, EraEditorialCopy> = {
  'formativo-temprano': {
    highlight:
      'Las figurillas Valdivia (c. 2300–2000 a. C.) inauguran la tradición escultórica cerámica de la costa ecuatoriana.',
    significance:
      'Por qué importa: corregir la fecha errónea de Wikidata en Valdivia devuelve más de 4 000 años de contexto al inicio del archivo.',
    navLabel: 'Formativo',
  },
  'preclasico-tardio': {
    highlight:
      'Vasijas polícromas Chupícuaro y estatuillas líticas Mezcala consolidan lenguajes regionales en el occidente mesoamericano.',
    significance:
      'Por qué importa: muestra la diversidad estilística anterior al esplendor clásico en formatos portátiles hoy dispersos en museos.',
    navLabel: 'Preclásico',
  },
  'intermedio-temprano': {
    highlight:
      'La orfebrería Nasca en oro martillado evidencia un dominio temprano del metal en la costa sur andina.',
    significance:
      'Por qué importa: documenta tecnologías metalúrgicas prehispánicas con trazabilidad institucional y licencia abierta.',
    navLabel: 'Intermedio',
  },
  clasico: {
    highlight:
      'Relieves mayas en piedra caliza, vasos Chocholá y orfebrería Sinú muestran cortes dinásticas y dominio técnico.',
    significance:
      'Por qué importa: aquí se concentra la mayor densidad epigráfica e iconográfica repartida hoy entre Cleveland y Zúrich.',
    navLabel: 'Clásico',
  },
  'posclasico-tardio': {
    highlight:
      'Tejidos Chancay, vasos chimúes, arte ritual taíno y fajas incas conectan costas, sierras y Antillas hasta 1533.',
    significance:
      'Por qué importa: los textiles conservados en clima árido andino documentan técnicas y simbolismos casi ausentes en piedra.',
    navLabel: 'Posclásico',
  },
  'fecha-desconocida': {
    highlight:
      'Espacio honesto reservado para obras del catálogo ampliado que no cuentan con rango cronológico verificado.',
    significance:
      'Por qué importa: ninguna pieza sin fecha se fuerza dentro de un siglo inventado ni desaparece del índice.',
    navLabel: 'Sin fecha',
  },
};

const ERA_EDITORIAL_EN: Record<EraBucketId, EraEditorialCopy> = {
  'formativo-temprano': {
    highlight:
      'The Valdivia figurines (c. 2300–2000 BCE) start the ceramic sculpture tradition of the Ecuadorian coast.',
    significance:
      'Why it matters: fixing Wikidata’s wrong date for Valdivia gives the start of the archive back more than 4,000 years of context.',
    navLabel: 'Formative',
  },
  'preclasico-tardio': {
    highlight:
      'Chupícuaro polychrome vessels and Mezcala stone statuettes set regional styles in western Mesoamerica.',
    significance:
      'Why it matters: it shows the range of styles before the Classic peak, in portable pieces now scattered across museums.',
    navLabel: 'Preclassic',
  },
  'intermedio-temprano': {
    highlight:
      'Nasca hammered-gold metalwork shows early command of metal on the southern Andean coast.',
    significance:
      'Why it matters: it documents pre-Hispanic metallurgy with institutional traceability and an open license.',
    navLabel: 'Intermediate',
  },
  clasico: {
    highlight:
      'Maya limestone reliefs, Chocholá vessels and Sinú metalwork show dynastic courts and technical mastery.',
    significance:
      'Why it matters: this is where the most inscriptions and imagery are found, now split between Cleveland and Zurich.',
    navLabel: 'Classic',
  },
  'posclasico-tardio': {
    highlight:
      'Chancay textiles, Chimú vessels, Taíno ritual art and Inca sashes link coasts, highlands and the Antilles up to 1533.',
    significance:
      'Why it matters: textiles kept in the dry Andean climate record techniques and symbols that are almost missing in stone.',
    navLabel: 'Postclassic',
  },
  'fecha-desconocida': {
    highlight:
      'An honest space for works in the extended catalog with no verified date range.',
    significance:
      'Why it matters: no undated piece is forced into an invented century or dropped from the index.',
    navLabel: 'No date',
  },
};

export const ERA_EDITORIAL_COPY = { es: ERA_EDITORIAL_ES, en: ERA_EDITORIAL_EN } as const;

/** Quita «Por qué importa:» / «Why it matters:» del inicio y pone la primera letra en mayúscula. */
export function bubbleText(significance: string): string {
  return significance
    .replace(/^(Por qué importa|Why it matters):\s*/, '')
    .replace(/^./, (c) => c.toUpperCase());
}

export const TIMELINE_COPY = {
  es: {
    eyebrow: '[ LÍNEA DE TIEMPO VIVA EN CAPÍTULOS · c. 2300 A. C. → 1533 D. C. ]',
    title: 'Cuatro mil años en capítulos',
    intro: 'Sigue el trazo entre las obras o elige una época para saltar a su capítulo.',
    methodologyNote:
      'Las etapas de esta línea de tiempo (Formativo, Preclásico, Clásico, Posclásico y horizontes andinos) siguen las cronologías de las culturas urbanas prehispánicas de Mesoamérica y la región andina hasta el siglo XVI. Otras regiones de América siguieron secuencias culturales distintas.',
    navAria: 'Épocas',
    undatedNavAria: 'Sin fecha · Fecha desconocida',
    bubbleAria: 'Por qué importa esta época',
    bubbleLabel: 'Por qué importa',
    singleNote: 'Pieza representativa única de este horizonte en el catálogo actual.',
    emptyNote: 'Sin obras en este capítulo del catálogo actual.',
    chapterTag: (n: number, range: string, count: number) =>
      `[ CAPÍTULO 0${n} · ${range} · ${count} ${count === 1 ? 'OBRA' : 'OBRAS'} ]`,
    filterCollection: (count: number) => `Filtrar en colección (${count})`,
    moreWorks: (count: number) => `Ver más obras de esta época (${count})`,
    seeAllInCollection: (count: number) => `Ver las ${count} obras en la Colección →`,
    progress: (pct: number, chapter: number, total: number, label: string) =>
      `${pct} %, capítulo ${chapter} de ${total}: ${label}`,
    crowdState: {
      blue: 'Sellada / revisada',
      red: 'Procedencia o filiación incierta',
      yellow: 'Falta algún dato en ficha',
    },
  },
  en: {
    eyebrow: '[ LIVING TIMELINE IN CHAPTERS · c. 2300 BCE → 1533 CE ]',
    title: 'Four thousand years in chapters',
    intro: 'Follow the line between the works, or pick an era to jump to its chapter.',
    methodologyNote:
      'The stages in this timeline (Formative, Preclassic, Classic, Postclassic, and Andean horizons) reference pre-Hispanic urban cultures of Mesoamerica and the Andes through the 16th century. Other regions of the Americas followed distinct cultural timelines.',
    navAria: 'Eras',
    undatedNavAria: 'No date · Date unknown',
    bubbleAria: 'Why this era matters',
    bubbleLabel: 'Why it matters',
    singleNote: 'The only representative piece of this horizon in the current catalog.',
    emptyNote: 'No works in this chapter of the current catalog.',
    chapterTag: (n: number, range: string, count: number) =>
      `[ CHAPTER 0${n} · ${range} · ${count} ${count === 1 ? 'WORK' : 'WORKS'} ]`,
    filterCollection: (count: number) => `Filter the collection (${count})`,
    moreWorks: (count: number) => `See more works from this era (${count})`,
    seeAllInCollection: (count: number) => `See all ${count} works in the Collection →`,
    progress: (pct: number, chapter: number, total: number, label: string) =>
      `${pct}%, chapter ${chapter} of ${total}: ${label}`,
    crowdState: {
      blue: 'Sealed / reviewed',
      red: 'Uncertain provenance or affiliation',
      yellow: 'Some record data is missing',
    },
  },
} as const;

export function timelineCopy(lang: AppLang) {
  return TIMELINE_COPY[lang];
}
