import { detailTitlesEn } from './copy-detail-data';
import type { ArtworkObject } from './schema';
import type { AppLang } from './i18n';
import { translateRegionLabel } from './i18n';

/**
 * T-053 · Vocabulario controlado ES→EN y reglas para datos de museo.
 * Regla: nada de traducciones inventadas. Solo se traduce vocabulario cerrado
 * (regiones, épocas, tipos de objeto, países, materiales frecuentes y la era
 * a. C./d. C. → BCE/CE). Títulos y descripciones de museo no se traducen.
 */

/**
 * «a. C.» ↔ «BCE» y «d. C.» ↔ «CE» dentro de cualquier etiqueta de fecha.
 * En ES también se localizan las etiquetas que llegan en inglés desde el museo (p. ej. Cleveland: «c. 900–300 BCE»).
 */
export function translateEraSuffix(label: string, lang: AppLang): string {
  if (lang === 'es') {
    return label
      .replace(/\bB\.?C\.?E\.?(?![A-Za-z])/g, 'a. C.')
      .replace(/\bB\.C\.(?![A-Za-z])/g, 'a. C.')
      .replace(/\bC\.?E\.?(?![A-Za-z])/g, 'd. C.')
      .replace(/\bA\.D\.(?![A-Za-z])/g, 'd. C.')
      .replace(/\(radiocarbon date,\s*([\d.]+)% probability\)/gi, (_, p: string) => `(datación por radiocarbono, ${p.replace('.', ',')} % de probabilidad)`);
  }
  if (ERA_NAMES_EN[label]) return ERA_NAMES_EN[label];
  return label
    .replace(/\b[Ss]iglos?\s+([IVXL]+)\s*[–-]\s*([IVXL]+)\b/g, (_, a: string, b: string) => `${ordinalEn(romanToInt(a))}–${ordinalEn(romanToInt(b))} centuries`)
    .replace(/\b[Ss]iglo\s+([IVXL]+)\b/g, (_, roman: string) => `${ordinalEn(romanToInt(roman))} century`)
    .replace(/\ba\.\s?C\./g, 'BCE')
    .replace(/\bd\.\s?C\./g, 'CE');
}

export function formatYearLang(year: number, lang: AppLang): string {
  const abs = Math.abs(year);
  if (lang === 'en') return year < 0 ? `${abs} BCE` : `${year} CE`;
  return year < 0 ? `${abs} a. C.` : `${year} d. C.`;
}

export function formatDateRangeLang(
  start: number | null,
  end: number | null,
  lang: AppLang
): string {
  if (start === null || end === null) {
    return lang === 'en' ? 'Date unknown' : 'Fecha desconocida';
  }
  if (start === end) return formatYearLang(start, lang);
  if (start < 0 && end < 0) {
    return `${Math.abs(start)} – ${Math.abs(end)} ${lang === 'en' ? 'BCE' : 'a. C.'}`;
  }
  if (start > 0 && end > 0) {
    return `${start} – ${end} ${lang === 'en' ? 'CE' : 'd. C.'}`;
  }
  return `${formatYearLang(start, lang)} – ${formatYearLang(end, lang)}`;
}

const ERA_NAMES_EN: Record<string, string> = {
  'Formativo temprano': 'Early Formative',
  'Preclásico y Formativo tardío': 'Preclassic and Late Formative',
  'Intermedio temprano': 'Early Intermediate',
  'Clásico y desarrollos regionales': 'Classic and regional developments',
  'Clásico tardío': 'Late Classic',
  'Posclásico, Intermedio y Horizonte tardío': 'Postclassic, Intermediate and Late Horizon',
  'Posclásico e Intermedio tardío': 'Postclassic and Late Intermediate',
  'Fecha desconocida': 'Date unknown',
  'Sin datación verificada': 'No verified dating',
};

export function translateEraName(era: string, lang: AppLang): string {
  if (lang === 'es') return era;
  return ERA_NAMES_EN[era] ?? translateEraSuffix(era, lang);
}

const OBJECT_TYPE_EN: Record<string, string> = {
  Textil: 'Textile',
  Figura: 'Figure',
  'Figura cerámica': 'Ceramic figure',
  'Escultura cerámica': 'Ceramic sculpture',
  'Escultura en piedra': 'Stone sculpture',
  Escultura: 'Sculpture',
  'Objeto arqueológico': 'Archaeological object',
  'Herramienta / Accesorio / Objeto pequeño': 'Tool / Accessory / Small object',
  'Joya / Ornamento': 'Jewelry / Ornament',
  'Urna funeraria': 'Funerary urn',
  'Cuchillo ceremonial': 'Ceremonial knife',
  'Vaso ceremonial': 'Ceremonial vessel',
  'Metate ceremonial': 'Ceremonial metate',
  Cuenco: 'Bowl',
  Máscara: 'Mask',
  'Vasija cilíndrica': 'Cylindrical vessel',
  Vasija: 'Vessel',
  Arma: 'Weapon',
  Cerámica: 'Ceramic',
  Orfebrería: 'Metalwork',
};

export function translateObjectType(type: string, lang: AppLang): string {
  if (lang === 'es') return type;
  return OBJECT_TYPE_EN[type] ?? type;
}

const COUNTRY_EN: Record<string, string> = {
  'Estados Unidos': 'United States',
  Brasil: 'Brazil',
  'Caribe / Antillas': 'Caribbean / Antilles',
  Suiza: 'Switzerland',
  Chile: 'Chile',
  Perú: 'Peru',
  México: 'Mexico',
  Ecuador: 'Ecuador',
  Colombia: 'Colombia',
  Guatemala: 'Guatemala',
  Panamá: 'Panama',
  'Costa Rica': 'Costa Rica',
};

export function translateCountry(country: string, lang: AppLang): string {
  if (lang === 'es') return country;
  return COUNTRY_EN[country] ?? country;
}

const PLACE_EN: Record<string, string> = {
  'Antillas Mayores, Caribe': 'Greater Antilles, Caribbean',
  'Costa Central, Perú': 'Central coast, Peru',
  'Costa Norte, Perú': 'Northern coast, Peru',
  'Costa Sur, Perú': 'Southern coast, Peru',
  'Guerrero, México': 'Guerrero, Mexico',
  'Michoacán, México': 'Michoacán, Mexico',
  'Yucatán, México': 'Yucatán, Mexico',
  'Petén Norte, Guatemala o sur de Campeche, México': 'Northern Petén, Guatemala, or southern Campeche, Mexico',
  'Región del río Sinú, Colombia': 'Sinú River region, Colombia',
  'Región del río Usumacinta, Guatemala o México': 'Usumacinta River region, Guatemala or Mexico',
  'Costa de Ecuador': 'Coast of Ecuador',
  Perú: 'Peru',
  México: 'Mexico',
  'Origen sin especificar': 'Origin unspecified',
  'Estado de Michoacán, México': 'State of Michoacán, Mexico',
  'Estado de Guerrero, México': 'State of Guerrero, Mexico',
  'Provincia de Carchi, Ecuador': 'Carchi Province, Ecuador',
};

export function translatePlace(place: string, lang: AppLang): string {
  if (lang === 'es') return place;
  return PLACE_EN[place] ?? place;
}

const MATERIAL_TERMS_EN: Record<string, string> = {
  'Aleación de oro martillado': 'Hammered gold alloy',
  'Barro cocido con pigmento': 'Fired clay with pigment',
  'Cerámica con engobes bruñidos de color': 'Ceramic with burnished coloured slips',
  'Hueso de manatí tallado': 'Carved manatee bone',
  'Oro martillado': 'Hammered gold',
  'Piedra caliza tallada': 'Carved limestone',
  'Piedra tallada': 'Carved stone',
  'Piedra tallada y pulida': 'Carved and polished stone',
  'Textil, fibra natural y madera': 'Textile, natural fibre and wood',
  tejeduría: 'weaving',
  'fibra natural': 'natural fiber',
  'fibras naturales': 'natural fibers',
  tejida: 'woven',
  tejido: 'woven',
  entrelazada: 'interlaced',
  bordada: 'embroidered',
  cosida: 'sewn',
  pintada: 'painted',
  trenzada: 'braided',
  piedra: 'stone',
  tallada: 'carved',
  pulida: 'polished',
  perforada: 'perforated',
  obsidiana: 'obsidian',
  'caracoles y conchas': 'snails and shells',
  'Barro cocido': 'Fired clay',
  'Barro cocido (cerámica)': 'Fired clay (ceramic)',
  'Arcilla cocida': 'Fired clay',
  'Material no especificado': 'Material unspecified',
};

/** Traduce cada término de una lista «a, b, c» solo si está en el vocabulario cerrado. */
export function translateMaterial(material: string, lang: AppLang): string {
  if (lang === 'es') return material;
  const whole = MATERIAL_TERMS_EN[material];
  if (whole) return whole;
  return material
    .split(/,\s*/)
    .map((part) => MATERIAL_TERMS_EN[part] ?? MATERIAL_TERMS_EN[part.toLowerCase()] ?? part)
    .join(', ');
}

export function translateCultureRegion(region: string, lang: AppLang): string {
  return translateRegionLabel(region, lang);
}

export interface LocalizedTitle {
  text: string;
  /** true cuando en EN se muestra el título en español porque no hay original en inglés */
  spanishFallback: boolean;
}

/**
 * EN: título original si el museo lo da en inglés; si no, el español con marca.
 * ES: siempre `title_es`.
 */
export function localizedTitle(
  obj: Pick<ArtworkObject, 'title_es' | 'title_original' | 'title_original_lang'>,
  lang: AppLang
): LocalizedTitle {
  if (lang === 'es') return { text: obj.title_es, spanishFallback: false };
  if (obj.title_original_lang === 'en' && obj.title_original.trim()) {
    return { text: obj.title_original, spanishFallback: false };
  }
  const translated = detailTitlesEn[obj.title_es];
  if (translated) return { text: translated, spanishFallback: false };
  return { text: obj.title_es, spanishFallback: true };
}

/** Las descripciones de museo solo existen en español: en EN se marca, no se traduce. */
export function descriptionLangNote(lang: AppLang): string | null {
  return lang === 'en' ? 'Description available in Spanish' : null;
}

import { ERAS, type EraDefinition } from './dates';

const ERA_SUMMARY_EN: Record<string, string> = {
  'formativo-temprano':
    'First ceramic traditions and figurines from the Ecuadorian coast and the early Andes.',
  'preclasico-tardio':
    'Regional styles take hold in western Mesoamerica and on the Andean Pacific coast.',
  'intermedio-temprano':
    'Nasca metalwork and the textile traditions of the central Andes at their height.',
  clasico:
    'Maya court splendor in stone and polychrome ceramics, alongside Sinú metalwork.',
  'posclasico-tardio':
    'Chancay, Chimú, Purépecha, Nariño, Taíno and Inca traditions before European contact.',
  'fecha-desconocida':
    'Works whose museum record gives no reliable date range. They are never placed in an invented century.',
};

/** Etiqueta, rango y resumen de una época de `ERAS` en el idioma pedido. */
export function localizedEra(
  era: EraDefinition,
  lang: AppLang
): Pick<EraDefinition, 'label' | 'rangeLabel' | 'summary'> {
  if (lang === 'es') return { label: era.label, rangeLabel: era.rangeLabel, summary: era.summary };
  return {
    label: translateEraName(era.label, lang),
    rangeLabel: translateEraSuffix(era.rangeLabel === 'Sin datación verificada' ? 'No verified dating' : era.rangeLabel, lang),
    summary: ERA_SUMMARY_EN[era.id] ?? era.summary,
  };
}


const CITY_EN: Record<string, string> = {
  Zúrich: 'Zurich',
};

/** Ciudades de museos: solo exónimos con grafía distinta en inglés. */
export function translateCity(city: string, lang: AppLang): string {
  if (lang === 'es') return city;
  return CITY_EN[city] ?? city;
}

const CULTURE_EXONYMS_EN: Record<string, string> = {
  'Cultura sin atribución': 'Unattributed culture',
  'Panamá Precolombino': 'Pre-Columbian Panama',
  'Periodo Intermedio Tardío': 'Late Intermediate Period',
  'Andes Centrales': 'Central Andes',
  'Vertiente Atlántica': 'Atlantic Watershed',
  'Estilo Tuxcacuesco-Autlán': 'Tuxcacuesco-Autlán style',
  'Policromo Papagayo': 'Papagayo Polychrome',
};

/**
 * «Cultura sin atribución», «Cultura X» y categorías descriptivas del catálogo en español
 * pasan a inglés manteniendo intactos los nombres propios culturales.
 */
export function translateCulture(culture: string, lang: AppLang): string {
  if (lang === 'es') return culture;
  if (Object.hasOwn(CULTURE_EXONYMS_EN, culture)) return CULTURE_EXONYMS_EN[culture];
  const m = /^Cultura (.+)$/.exec(culture);
  return m ? `${m[1]} culture` : culture;
}

function romanToInt(roman: string): number {
  const v: Record<string, number> = { I: 1, V: 5, X: 10, L: 50 };
  let total = 0;
  for (let i = 0; i < roman.length; i++) {
    const cur = v[roman[i]] ?? 0;
    const next = v[roman[i + 1]] ?? 0;
    total += cur < next ? -cur : cur;
  }
  return total;
}

function ordinalEn(n: number): string {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th'}`;
}
