/**
 * T-066 · Voces plurales (idea de Anghelo, `f54e985`/`daa612b`, `PluralVoicesPanel`).
 * Cliente de `GET/POST /api/artworks/:id/contributions` del backend (`backend/views/api-view.js`).
 * Las reglas de validación copian las del backend para avisar antes de enviar.
 * Sin copia local: se muestra solo lo que el backend publica.
 */
import { safeExternalUrl } from './url-safety';

export const CONTRIBUTION_TYPES = [
  'contexto_cultural',
  'nombre_originario',
  'memoria_oral',
  'correccion_ficha',
] as const;

export type ContributionType = (typeof CONTRIBUTION_TYPES)[number];

export const CONTRIBUTION_LANGUAGES = ['es', 'en', 'nah', 'qu', 'yua', 'zap', 'mix', 'pua', 'arn', 'gn'] as const;

/** Nombre que se guarda cuando la persona no firma (el backend exige 2–120 caracteres). */
export const ANONYMOUS_AUTHOR = 'Anónimo';

export const CONTRIBUTION_LIMITS = {
  authorMax: 120,
  roleMax: 150,
  contentMin: 5,
  contentMax: 2000,
  urlMax: 500,
} as const;

export interface ContributionItem {
  id: number | string;
  autor_nombre: string;
  comunidad_o_rol: string | null;
  tipo: ContributionType | string;
  idioma: string | null;
  contenido: string;
  referencia_url: string | null;
  created_at: string | null;
}

export interface ContributionDraft {
  autor_nombre: string;
  comunidad_o_rol: string;
  tipo: ContributionType;
  idioma: string;
  contenido: string;
  referencia_url: string;
}

export type ContributionFieldError = 'author_short' | 'author_long' | 'content_short' | 'content_long' | 'url_invalid' | 'url_long';

export interface ContributionValidation {
  autor_nombre?: ContributionFieldError;
  contenido?: ContributionFieldError;
  referencia_url?: ContributionFieldError;
}

export function validateContribution(draft: ContributionDraft): ContributionValidation {
  const errors: ContributionValidation = {};
  const author = draft.autor_nombre.trim();
  if (author.length === 1) errors.autor_nombre = 'author_short';
  else if (author.length > CONTRIBUTION_LIMITS.authorMax) errors.autor_nombre = 'author_long';

  const content = draft.contenido.trim();
  if (content.length < CONTRIBUTION_LIMITS.contentMin) errors.contenido = 'content_short';
  else if (content.length > CONTRIBUTION_LIMITS.contentMax) errors.contenido = 'content_long';

  const url = draft.referencia_url.trim();
  if (url) {
    if (url.length > CONTRIBUTION_LIMITS.urlMax) errors.referencia_url = 'url_long';
    else if (!safeExternalUrl(url)) errors.referencia_url = 'url_invalid';
  }
  return errors;
}

export function toContributionPayload(draft: ContributionDraft) {
  const author = draft.autor_nombre.trim();
  const role = draft.comunidad_o_rol.trim().slice(0, CONTRIBUTION_LIMITS.roleMax);
  const url = draft.referencia_url.trim();
  return {
    autor_nombre: author || ANONYMOUS_AUTHOR,
    ...(role ? { comunidad_o_rol: role } : {}),
    tipo: draft.tipo,
    idioma: draft.idioma || 'es',
    contenido: draft.contenido.trim(),
    ...(url ? { referencia_url: url } : {}),
  };
}

export class ContributionError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ContributionError';
    this.status = status;
  }
}

function contributionsUrl(artworkId: string): string {
  return `/api/artworks/${encodeURIComponent(artworkId)}/contributions`;
}

function normalizeItem(raw: unknown): ContributionItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.contenido !== 'string' || !r.contenido.trim()) return null;
  const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v : null);
  return {
    id: typeof r.id === 'number' || typeof r.id === 'string' ? r.id : r.contenido.slice(0, 24),
    autor_nombre: str(r.autor_nombre) ?? ANONYMOUS_AUTHOR,
    comunidad_o_rol: str(r.comunidad_o_rol),
    tipo: str(r.tipo) ?? 'contexto_cultural',
    idioma: str(r.idioma),
    contenido: r.contenido,
    referencia_url: str(r.referencia_url),
    created_at: str(r.created_at),
  };
}

export function parseContributionList(body: unknown): ContributionItem[] {
  const items = (body as { items?: unknown } | null)?.items;
  if (!Array.isArray(items)) return [];
  return items.map(normalizeItem).filter((x): x is ContributionItem => x !== null);
}

export async function fetchContributions(
  artworkId: string,
  init: { signal?: AbortSignal; fetchImpl?: typeof fetch } = {}
): Promise<ContributionItem[]> {
  const f = init.fetchImpl ?? fetch;
  const res = await f(contributionsUrl(artworkId), {
    signal: init.signal,
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) throw new ContributionError(`HTTP ${res.status}`, res.status);
  return parseContributionList(await res.json());
}

export async function postContribution(
  artworkId: string,
  draft: ContributionDraft,
  init: { signal?: AbortSignal; fetchImpl?: typeof fetch } = {}
): Promise<ContributionItem> {
  const f = init.fetchImpl ?? fetch;
  const res = await f(contributionsUrl(artworkId), {
    method: 'POST',
    signal: init.signal,
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(toContributionPayload(draft)),
  });
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  if (!res.ok) {
    const msg = (body as { message?: unknown } | null)?.message;
    throw new ContributionError(typeof msg === 'string' ? msg : `HTTP ${res.status}`, res.status);
  }
  const item = normalizeItem((body as { item?: unknown } | null)?.item);
  if (!item) throw new ContributionError('Respuesta sin aporte', res.status);
  return item;
}
