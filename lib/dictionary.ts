/**
 * Deterministic German -> Spanish museum title dictionary for repeated terms
 * found in the Museum Rietberg Reinhart Collection catalogue.
 */
export const DE_TO_ES_TITLE_DICTIONARY: Readonly<Record<string, string>> = {
  Figur: 'Figura',
  'Kleine Figur': 'Figura pequeña',
  'Sitzende Figur': 'Figura sedente',
  Kopf: 'Cabeza',
  'Jaguar-Kopf': 'Cabeza de jaguar',
  Gefäss: 'Vasija',
  Dreifussgefäss: 'Vasija trípode',
  Schale: 'Cuenco',
  Dreibeinschale: 'Cuenco trípode',
  Gürtel: 'Cinturón / faja',
  Gurt: 'Faja',
  Schmuck: 'Adorno / joya',
  Stein: 'Piedra',
  'Stein mit Gesicht': 'Piedra con rostro',
  Gewebe: 'Tejido',
  'Gewebe mit Tiermuster': 'Tejido con motivos animales',
  'Wirkerei mit Figuren': 'Tapiz con figuras',
  Vogelfigur: 'Figura de ave',
  Anhänger: 'Colgante',
  Nadel: 'Alfiler / tupu',
  Ring: 'Anillo',
};

const GERMAN_MAIN_TITLE_BLOCKLIST = new Set([
  'Figur',
  'Kopf',
  'Gefäss',
  'Schale',
  'Gürtel',
  'Gurt',
  'Schmuck',
  'Stein',
  'Gewebe mit Tiermuster',
  'Dreifussgefäss',
  'Vogelfigur',
  'Jaguar-Kopf',
  'Stein mit Gesicht',
]);

/** Translates a known German catalogue title into natural Spanish. */
export function translateGermanTitle(titleOriginal: string, culture?: string): string {
  const trimmed = titleOriginal.trim();
  const exact = DE_TO_ES_TITLE_DICTIONARY[trimmed];
  if (exact) {
    if (culture && !exact.toLowerCase().includes(culture.toLowerCase())) {
      return `${exact} (${culture})`;
    }
    return exact;
  }

  // Fallback token-level replacement for compound German labels
  for (const [de, es] of Object.entries(DE_TO_ES_TITLE_DICTIONARY)) {
    if (trimmed.toLowerCase() === de.toLowerCase()) {
      return es;
    }
  }
  return trimmed;
}

/** Returns true if a title is still an untranslated German headword from the legacy API. */
export function isUntranslatedGermanTitle(title: string): boolean {
  return GERMAN_MAIN_TITLE_BLOCKLIST.has(title.trim());
}
