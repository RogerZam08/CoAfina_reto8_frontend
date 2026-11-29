/**
 * Registro de museos (T-047). Un museo nuevo es una fila de `MUSEUMS`, no un cambio en
 * `lib/api.ts`, el esquema y las páginas: `MuseumId`, la validación de la API y los rótulos
 * (ciudad, país, licencia, crédito) salen de aquí. No importa nada del resto de `lib/`.
 *
 * Datos honestos: `license` resume lo que hay en las fichas; la licencia exacta de cada
 * pieza viaja en su propio campo `license` y es la que manda.
 */
export const MUSEUMS = {
  rietberg: {
    name: 'Museum Rietberg',
    city: 'Zúrich',
    country: 'Suiza',
    place: 'Zúrich, Suiza',
    placeParen: 'Zúrich (Suiza)',
    shortTag: 'Zúrich (Rietberg)',
    license: 'CC0 1.0',
    credit: 'Museum Rietberg Zürich',
  },
  cleveland: {
    name: 'Cleveland Museum of Art',
    city: 'Cleveland',
    country: 'Estados Unidos',
    place: 'Cleveland, EE. UU.',
    placeParen: 'Cleveland (Estados Unidos)',
    shortTag: 'Cleveland (CMA)',
    license: 'CC0 1.0',
    credit: 'Cleveland Museum of Art',
  },
  birmingham: {
    name: 'Birmingham Museum of Art',
    city: 'Birmingham',
    country: 'Estados Unidos',
    place: 'Birmingham (EE. UU.)',
    placeParen: 'Birmingham (EE. UU.)',
    shortTag: 'Birmingham (EE. UU.)',
    license: 'CC BY 3.0',
    credit: 'Birmingham Museum of Art',
  },
  mchap: {
    name: 'Museo Chileno de Arte Precolombino',
    city: 'Santiago',
    country: 'Chile',
    place: 'Santiago, Chile',
    placeParen: 'Santiago (Chile)',
    shortTag: 'Santiago (MCHAP)',
    license: 'CC BY-SA 3.0 / 4.0',
    credit: 'Museo Chileno de Arte Precolombino',
  },
} as const;

export type MuseumId = keyof typeof MUSEUMS;
export type MuseumProfile = (typeof MUSEUMS)[MuseumId];

export const MUSEUM_IDS = Object.keys(MUSEUMS) as MuseumId[];

export function isMuseumId(value: unknown): value is MuseumId {
  return typeof value === 'string' && Object.hasOwn(MUSEUMS, value);
}

/** Perfil de un museo, o `undefined` si el id no está registrado (nunca se inventa uno). */
export function museumProfile(id: string): MuseumProfile | undefined {
  return isMuseumId(id) ? MUSEUMS[id] : undefined;
}

/** «Rietberg · Cleveland · …» con los créditos de todos los museos registrados. */
export function museumCreditList(separator = ' · '): string {
  return MUSEUM_IDS.map((id) => MUSEUMS[id].credit).join(separator);
}

/**
 * T-053 · Rótulos de lugar en inglés. Los nombres de museo son propios y no cambian;
 * solo se traducen ciudad y país (Zúrich → Zurich, Suiza → Switzerland, EE. UU. → USA).
 * `lang` omitido = español, igual que los campos de `MUSEUMS`.
 */
const MUSEUM_PLACE_EN: Record<MuseumId, { place: string; placeParen: string; shortTag: string }> = {
  rietberg: { place: 'Zurich, Switzerland', placeParen: 'Zurich (Switzerland)', shortTag: 'Zurich (Rietberg)' },
  cleveland: { place: 'Cleveland, USA', placeParen: 'Cleveland (United States)', shortTag: 'Cleveland (CMA)' },
  birmingham: { place: 'Birmingham (USA)', placeParen: 'Birmingham (USA)', shortTag: 'Birmingham (USA)' },
  mchap: { place: 'Santiago, Chile', placeParen: 'Santiago (Chile)', shortTag: 'Santiago (MCHAP)' },
};

export function museumPlaceLabel(
  id: MuseumId,
  kind: 'place' | 'placeParen' | 'shortTag',
  lang: 'es' | 'en' = 'es'
): string {
  return lang === 'en' ? MUSEUM_PLACE_EN[id][kind] : MUSEUMS[id][kind];
}
