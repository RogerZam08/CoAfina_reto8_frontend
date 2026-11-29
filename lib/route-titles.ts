import { TRANSLATIONS, type AppLang } from './i18n';

/**
 * T-057 · `document.title` por ruta e idioma (WCAG 2.4.2). Formato «Amatohtli · <vista>».
 * Los nombres de sala salen de `tr.nav` (lib/i18n.ts); las dos salas sin entrada de menú
 * (Colofón y Detalle) y las legales llevan aquí su texto.
 */
const BRAND = 'Amatohtli';

const EXTRA: Record<AppLang, { colophon: string; object: string; copyright: string; privacy: string; legal: string }> = {
  es: {
    colophon: 'Colofón',
    object: 'Obra',
    copyright: 'Derechos de autor',
    privacy: 'Política de privacidad',
    legal: 'Avisos legales',
  },
  en: {
    colophon: 'Colophon',
    object: 'Artwork',
    copyright: 'Copyright & Licenses',
    privacy: 'Privacy Policy',
    legal: 'Legal Notices',
  },
};

export function formatTitle(view: string): string {
  return `${BRAND} · ${view}`;
}

/** Título de la pestaña para una ruta interior. `objectTitle` es el de la pieza en Detalle (si ya cargó). */
export function routeTitle(pathname: string, lang: AppLang, objectTitle?: string | null): string {
  const nav = TRANSLATIONS[lang].nav;
  const extra = EXTRA[lang];
  const segment = pathname.split('/')[1] ?? '';
  switch (segment) {
    case 'home':
      return formatTitle(nav.home);
    case 'map':
      return formatTitle(nav.map);
    case 'collection':
      return formatTitle(nav.collection);
    case 'object':
      return formatTitle(objectTitle?.trim() || extra.object);
    case 'timeline':
      return formatTitle(nav.timeline);
    case 'games':
      return formatTitle(nav.games);
    case 'museums':
      return formatTitle(nav.museums);
    case 'colofon':
      return formatTitle(extra.colophon);
    case 'derechos-de-autor':
      return formatTitle(extra.copyright);
    case 'privacidad':
      return formatTitle(extra.privacy);
    case 'aviso-legal':
      return formatTitle(extra.legal);
    default:
      return BRAND;
  }
}
