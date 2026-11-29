import type { AppLang } from './i18n';

/**
 * T-053 · Textos de la portada (Puerta) en ES/EN.
 * Módulo aparte y sin dependencias: la Puerta vive fuera del LanguageProvider y no puede
 * cargar el diccionario (`lib/i18n.ts`) por su presupuesto de peso. Por eso `readDoorLang`
 * lee la preferencia guardada directamente.
 */

/** Misma clave que `LANG_STORAGE_KEY` de `lib/i18n.ts` (no se importa para no cargar el diccionario). */
const LANG_KEY = 'amatohtli-lang';

export function readDoorLang(): AppLang {
  if (typeof window === 'undefined') return 'es';
  try {
    return window.localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'es';
  } catch {
    return 'es';
  }
}

/** T-057: guarda la preferencia desde el selector de la portada (misma clave que `writeStoredLang`). */
export function writeDoorLang(lang: AppLang): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LANG_KEY, lang);
  } catch {
    // Almacenamiento restringido: la preferencia vale solo para esta visita.
  }
}

export const DOOR_COPY = {
  es: {
    kicker: 'Archivo de arte precolombino',
    title: 'Amatohtli',
    subtitle: 'Figuras, vasijas y tejidos de América que hoy viven en museos lejanos, reunidos en un solo archivo.',
    cta: 'Entrar al archivo',
    langAria: 'Seleccionar idioma de interfaz',
    /** T-061: nombre fijo del interruptor; el estado lo anuncia aria-pressed. */
    pause: 'Pausar desfile',
    docTitle: 'Amatohtli · Archivo de arte precolombino',
    piecesLabel: (n: number) => (n === 1 ? 'pieza en el archivo' : 'piezas en el archivo'),
    museumsLabel: (n: number) => (n === 1 ? 'museo' : 'museos'),
    loading: 'Contando piezas…',
    pieces: 'Piezas',
    museums: 'Museos',
    /** Las etiquetas ya vienen unidas («a, b y c»). */
    legend: (names: string) => `Desfilan figurillas ${names}: fotos de piezas del Museum Rietberg (CC0), no a escala.`,
    figurines: {
      valdivia: 'valdivia',
      olmeca: 'olmeca',
      chupicuaro: 'chupícuaro',
      chancay: 'chancay',
      nayarit: 'nayarit',
      jalisco: 'jalisco',
      tlatilco: 'tlatilco',
    },
    locale: 'es-MX',
  },
  en: {
    kicker: 'Pre-Columbian art archive',
    title: 'Amatohtli',
    subtitle: 'Figures, vessels and textiles from the Americas that now live in faraway museums, gathered in one archive.',
    cta: 'Enter the archive',
    langAria: 'Select interface language',
    pause: 'Pause parade',
    docTitle: 'Amatohtli · Pre-Columbian art archive',
    piecesLabel: (n: number) => (n === 1 ? 'piece in the archive' : 'pieces in the archive'),
    museumsLabel: (n: number) => (n === 1 ? 'museum' : 'museums'),
    loading: 'Counting pieces…',
    pieces: 'Pieces',
    museums: 'Museums',
    legend: (names: string) => `${names} figurines march by: photos of Museum Rietberg pieces (CC0), not to scale.`,
    figurines: {
      valdivia: 'Valdivia',
      olmeca: 'Olmec',
      chupicuaro: 'Chupícuaro',
      chancay: 'Chancay',
      nayarit: 'Nayarit',
      jalisco: 'Jalisco',
      tlatilco: 'Tlatilco',
    },
    locale: 'en-US',
  },
} as const;
