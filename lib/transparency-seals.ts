import type { ArtworkObject } from './schema';
import type { AppLang } from './i18n';
import { hasInventory } from './attribution';

/**
 * T-066 · Sellos de transparencia (idea de Anghelo, `377ba39` «ficha transparente con sellos»).
 * Cada sello dice, en dos o tres palabras, si un campo verificable consta en la fuente o falta.
 * Solo se mira el registro: nada se deduce ni se completa.
 */
export type TransparencySealId = 'source' | 'permalink' | 'license' | 'date' | 'inventory';

export interface TransparencySeal {
  id: TransparencySealId;
  /** true: el campo consta en la fuente. false: falta y se declara ausente. */
  verified: boolean;
  label: string;
  /** Una frase con el porqué, para lectores de pantalla y el `title`. */
  detail: string;
}

type SealCopy = Record<TransparencySealId, { yes: string; no: string; yesDetail: string; noDetail: string }>;

const COPY: Record<AppLang, { group: string; legendVerified: string; legendAbsent: string; seals: SealCopy }> = {
  es: {
    group: 'Sellos de transparencia',
    legendVerified: 'consta',
    legendAbsent: 'no consta',
    seals: {
      source: {
        yes: 'Fuente primaria',
        no: 'Sin ficha del museo',
        yesDetail: 'El enlace principal lleva a la ficha oficial del museo.',
        noDetail: 'El enlace principal es un archivo de Wikimedia Commons, no la ficha del museo.',
      },
      permalink: {
        yes: 'Enlace permanente',
        no: 'Sin enlace permanente',
        yesDetail: 'La pieza tiene identificador de Wikidata.',
        noDetail: 'La pieza aún no tiene identificador de Wikidata.',
      },
      license: {
        yes: 'Licencia abierta',
        no: 'Licencia sin confirmar',
        yesDetail: 'La imagen se publica con licencia abierta (CC0, CC BY o dominio público).',
        noDetail: 'La licencia publicada no es una licencia abierta reconocida.',
      },
      date: {
        yes: 'Fecha registrada',
        no: 'Fecha sin registrar',
        yesDetail: 'La fuente publica un rango de años.',
        noDetail: 'La fuente no publica un rango de años; no se inventa uno.',
      },
      inventory: {
        yes: 'Inventario publicado',
        no: 'Inventario sin publicar',
        yesDetail: 'El museo publica el número de inventario.',
        noDetail: 'El museo no publica el número de inventario.',
      },
    },
  },
  en: {
    group: 'Transparency seals',
    legendVerified: 'on record',
    legendAbsent: 'not on record',
    seals: {
      source: {
        yes: 'Primary source',
        no: 'No museum record',
        yesDetail: 'The main link goes to the museum’s official record.',
        noDetail: 'The main link is a Wikimedia Commons file, not the museum’s record.',
      },
      permalink: {
        yes: 'Permanent link',
        no: 'No permanent link',
        yesDetail: 'The piece has a Wikidata identifier.',
        noDetail: 'The piece has no Wikidata identifier yet.',
      },
      license: {
        yes: 'Open license',
        no: 'License unconfirmed',
        yesDetail: 'The image is published under an open license (CC0, CC BY or public domain).',
        noDetail: 'The published license is not a recognized open license.',
      },
      date: {
        yes: 'Date recorded',
        no: 'Date not recorded',
        yesDetail: 'The source publishes a year range.',
        noDetail: 'The source publishes no year range; none is made up.',
      },
      inventory: {
        yes: 'Inventory published',
        no: 'Inventory unpublished',
        yesDetail: 'The museum publishes the inventory number.',
        noDetail: 'The museum does not publish the inventory number.',
      },
    },
  },
};

export function transparencySealsCopy(lang: AppLang) {
  const c = COPY[lang];
  return { group: c.group, legendVerified: c.legendVerified, legendAbsent: c.legendAbsent };
}

function isInstitutionalSource(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    return !new URL(url).hostname.endsWith('wikimedia.org');
  } catch {
    return false;
  }
}

export function isOpenLicense(license: string): boolean {
  return /\bcc0\b|\bcc[ -]?by\b|public domain|dominio p[úu]blico|\bpdm\b/i.test(license);
}

type SealInput = Pick<
  ArtworkObject,
  'source_url' | 'commons_url' | 'wikidata_qid' | 'license' | 'date_start' | 'inventory_number'
>;

export function buildTransparencySeals(obj: SealInput, lang: AppLang = 'es'): TransparencySeal[] {
  const seals = COPY[lang].seals;
  const checks: Array<[TransparencySealId, boolean]> = [
    ['source', isInstitutionalSource(obj.source_url)],
    ['permalink', Boolean(obj.wikidata_qid && obj.wikidata_qid.trim())],
    ['license', isOpenLicense(obj.license ?? '')],
    ['date', obj.date_start !== null && obj.date_start !== undefined],
    ['inventory', hasInventory(obj)],
  ];
  return checks.map(([id, verified]) => ({
    id,
    verified,
    label: verified ? seals[id].yes : seals[id].no,
    detail: verified ? seals[id].yesDetail : seals[id].noDetail,
  }));
}
