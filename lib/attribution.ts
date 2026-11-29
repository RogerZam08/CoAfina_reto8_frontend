import type { ArtworkObject } from './schema';

/**
 * Atribución honesta de una ficha: inventario, licencia y enlaces salen del
 * contrato (`ArtworkObject`) y, si un dato falta, se dice que falta.
 */
type Attributed = Pick<ArtworkObject,
  'inventory_number' | 'license' | 'credits' | 'source_url' | 'commons_url' | 'museum'>;

export const INVENTORY_ABSENT = 'Inventario no publicado';

export function hasInventory(obj: Pick<ArtworkObject, 'inventory_number'>): boolean {
  return obj.inventory_number.trim().length > 0;
}

/** «Inv. 1965.33» o «Inventario no publicado». */
export function inventoryTag(obj: Pick<ArtworkObject, 'inventory_number'>): string {
  return hasInventory(obj) ? `Inv. ${obj.inventory_number.trim()}` : INVENTORY_ABSENT;
}

/** Fragmento para frases: «con inventario 1965.33» / «sin número de inventario publicado». */
export function inventoryClause(obj: Pick<ArtworkObject, 'inventory_number'>): string {
  return hasInventory(obj)
    ? `con inventario ${obj.inventory_number.trim()}`
    : 'sin número de inventario publicado';
}

export function isPublicDomainLicense(license: string): boolean {
  return /\bcc0\b|public domain|dominio p[úu]blico|\bpdm\b/i.test(license);
}

/** Qué obliga la licencia, en una cláusula. CC BY pide atribución; CC0 no. */
export function licenseStatement(obj: Pick<ArtworkObject, 'license' | 'credits'>): string {
  if (isPublicDomainLicense(obj.license)) return `como dominio público (${obj.license})`;
  return `bajo licencia ${obj.license} (atribución: ${obj.credits || 'a su autoría'})`;
}

function isCommonsUrl(url: string): boolean {
  try { return new URL(url).hostname.endsWith('wikimedia.org'); } catch { return false; }
}

export interface SourceLink { href: string; label: string; institutional: boolean }

/** El enlace principal: ficha del museo si lo es; si apunta a Commons, se rotula como archivo. */
export function primarySourceLink(obj: Attributed): SourceLink {
  const institutional = !isCommonsUrl(obj.source_url);
  return {
    href: obj.source_url,
    institutional,
    label: institutional ? 'Ver catálogo oficial' : 'Ver archivo en Wikimedia Commons',
  };
}

/** Enlace a la foto en Commons cuando el principal es la ficha del museo. */
export function photoSourceLink(obj: Attributed): SourceLink | null {
  if (!obj.commons_url || obj.commons_url === obj.source_url) return null;
  return { href: obj.commons_url, institutional: false, label: 'Ver foto en Wikimedia Commons' };
}
