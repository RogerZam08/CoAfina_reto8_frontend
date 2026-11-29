import {
  isValidArtworkObject,
  normalizeArtworkObject,
  type ArtworkObject,
  type IngestionChannel,
  type MuseumId,
} from './schema';
import {
  buildLocalAiGuideResponse,
  buildLocalReadinessReport,
  buildLocalThemesResponse,
  getLocalContributions,
  normalizeReadinessPayload,
  writeLocalContribution,
} from './local-fallbacks';
import { safeExternalUrl } from './url-safety';

export interface HealthCollectionSummary {
  slug: string;
  name: string;
  count: number;
  ingestion_channel: IngestionChannel;
}

export interface HealthResponse {
  status: string;
  mode: 'postgres' | 'snapshot';
  dbConnected: boolean;
  totalArtworks: number;
  collections: HealthCollectionSummary[];
  timestamp: string;
}

export interface ReadinessCoverage {
  culture: number;
  place_of_origin: number;
  coordinates: number;
  dates: number;
  dimensions: number;
  material: number;
  permanent_url: number;
  wikidata_qid: number;
  explicit_license: number;
  high_res_image: number;
}

export interface ReadinessRecommendation {
  priority: 'alta' | 'media' | 'baja';
  area: string;
  title: string;
  detail: string;
}

export interface ReadinessCollection {
  id: MuseumId;
  name: string;
  city: string;
  country: string;
  ingestion_channel: IngestionChannel;
  ingestion_channel_label: string;
  total_artworks: number;
  avg_completeness: number;
  coverage: ReadinessCoverage;
  dataset: {
    url: string;
    description: string;
    license: string;
    format: string;
    approx_size: string;
  };
  recommendations: ReadinessRecommendation[];
}

export interface InstitutionalRecommendation {
  id: string;
  pillar: string;
  title: string;
  summary: string;
  checklist: string[];
}

export interface ReadinessResponse {
  overall: {
    total_artworks: number;
    total_museums: number;
    avg_completeness: number;
    channels_covered: number;
  };
  collections: ReadinessCollection[];
  institutional_recommendations: InstitutionalRecommendation[];
}

export type ContributionType =
  | 'contexto_cultural'
  | 'nombre_originario'
  | 'correccion_ficha'
  | 'memoria_oral';

export interface ContributionItem {
  id: string;
  artwork_id: string;
  autor_nombre: string;
  comunidad_o_rol?: string;
  tipo: ContributionType;
  idioma?: string;
  contenido: string;
  referencia_url?: string;
  created_at: string;
}

export interface CreateContributionPayload {
  autor_nombre: string;
  comunidad_o_rol?: string;
  tipo: ContributionType;
  idioma?: string;
  contenido: string;
  referencia_url?: string;
}

export interface AiGuideCitation {
  id: string;
  title: string;
  museum: string;
  inventory_number: string;
  source_url: string;
  culture: string;
  region: string;
}

export interface AiGuideRequest {
  question: string;
  artworkId?: string;
  museum?: string;
  region?: string;
  lang?: 'es' | 'en';
}

export interface AiGuideResponse {
  answer: string;
  mode: 'verified-local';
  intent?: string;
  citations: AiGuideCitation[];
  followUpQuestions: string[];
}

export interface DatasetSpec {
  id: MuseumId | 'anexo' | 'met' | 'lacma' | 'bern';
  name: string;
  channel: string;
  url: string;
  description: string;
  license: string;
  format: string;
  approx_size: string;
}

export interface ThemeDescriptor {
  slug: string;
  title: string;
  subtitle: string;
  status: 'active' | 'poc';
  total_artworks: number;
  total_museums: number;
  curatorial_policy: string;
  inclusion_criteria: string[];
  exclusion_examples: string[];
  required_fields: string[];
  sample_facets: string[];
}

export interface ThemesResponse {
  active_theme: string;
  themes: ThemeDescriptor[];
}

/**
 * Thrown when the API rejects a contribution due to client validation or rate limits (4xx != 404),
 * so UI forms show the error instead of masquerading a rejected write as offline success.
 */
export class ContributionApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ContributionApiError';
    this.status = status;
  }
}

export function getApiBase(): string {
  const envUrl =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env.VITE_API_URL as string | undefined)
      : undefined;
  if (envUrl && envUrl.trim()) {
    return envUrl.trim().replace(/\/$/, '');
  }
  // In browser contexts (both Vite dev proxy and production static/reverse-proxy deploys),
  // stay same-origin instead of attempting blocked http://localhost:3001 requests.
  if (typeof window !== 'undefined') {
    return '';
  }
  return 'http://localhost:3001';
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 6000
): Promise<Response> {
  const controller = new AbortController();
  const callerSignal = init.signal;
  const onCallerAbort = () => controller.abort();
  if (callerSignal) {
    if (callerSignal.aborted) {
      controller.abort();
    } else {
      callerSignal.addEventListener('abort', onCallerAbort, { once: true });
    }
  }
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
    callerSignal?.removeEventListener('abort', onCallerAbort);
  }
}

export async function fetchHealth(
  timeoutMs = 5000,
  signal?: AbortSignal
): Promise<HealthResponse | null> {
  try {
    const res = await fetchWithTimeout(`${getApiBase()}/api/health`, { signal }, timeoutMs);
    if (!res.ok) return null;
    return (await res.json()) as HealthResponse;
  } catch {
    return null;
  }
}

export async function fetchArtworks(
  params?: {
    museum?: string;
    region?: string;
    culture?: string;
    era?: string;
    channel?: string;
    material?: string;
    year_min?: number;
    year_max?: number;
    sin_fecha?: boolean;
    lang?: 'es' | 'en';
    q?: string;
    sort?: string;
    page?: number;
    limit?: number;
    paginated?: boolean;
  },
  timeoutMs = 6000,
  signal?: AbortSignal
): Promise<{ items: ArtworkObject[]; source: 'live' | 'fallback'; total: number }> {
  const search = new URLSearchParams();
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== '') {
        search.set(k, String(v));
      }
    }
  }
  const qs = search.toString();
  const url = `${getApiBase()}/api/artworks${qs ? `?${qs}` : ''}`;

  try {
    const res = await fetchWithTimeout(url, { signal }, timeoutMs);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const payload = (await res.json()) as unknown;
    const rawList = Array.isArray(payload)
      ? payload
      : payload && typeof payload === 'object' && Array.isArray((payload as { items?: unknown[] }).items)
        ? (payload as { items: unknown[] }).items
        : payload && typeof payload === 'object' && Array.isArray((payload as { artworks?: unknown[] }).artworks)
          ? (payload as { artworks: unknown[] }).artworks
          : [];

    const items = rawList
      .map((entry) => normalizeArtworkObject(entry))
      .filter((entry): entry is ArtworkObject => entry !== null && isValidArtworkObject(entry));

    const totalHeader = res.headers.get('X-Total-Count');
    const total =
      !Array.isArray(payload) &&
      payload &&
      typeof payload === 'object' &&
      typeof (payload as { total?: number }).total === 'number'
        ? (payload as { total: number }).total
        : totalHeader
          ? Number(totalHeader) || items.length
          : items.length;

    return { items, source: 'live', total };
  } catch {
    return { items: [], source: 'fallback', total: 0 };
  }
}

export async function fetchReadiness(
  fallbackObjects: readonly ArtworkObject[],
  timeoutMs = 6000,
  signal?: AbortSignal
): Promise<ReadinessResponse> {
  try {
    const res = await fetchWithTimeout(`${getApiBase()}/api/collections/readiness`, { signal }, timeoutMs);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as unknown;
    return normalizeReadinessPayload(data, fallbackObjects);
  } catch {
    return buildLocalReadinessReport(fallbackObjects);
  }
}

export function buildExportUrl(
  format: 'json' | 'csv' | 'geojson',
  filters?: { museum?: string | null; region?: string | null; culture?: string | null; channel?: string | null; q?: string }
): string {
  const params = new URLSearchParams();
  if (filters?.museum) params.set('museum', filters.museum);
  if (filters?.region) params.set('region', filters.region);
  if (filters?.culture) params.set('culture', filters.culture);
  if (filters?.channel) params.set('channel', filters.channel);
  if (filters?.q) params.set('q', filters.q);
  const qs = params.toString();
  return `${getApiBase()}/api/export/${format}${qs ? `?${qs}` : ''}`;
}

export async function fetchContributions(
  artworkId: string,
  optsOrTimeout?: number | { tipo?: string; idioma?: string; timeoutMs?: number; signal?: AbortSignal },
  maybeTimeoutMs = 6000
): Promise<{ items: ContributionItem[]; source: 'live' | 'local' }> {
  const opts = typeof optsOrTimeout === 'object' && optsOrTimeout ? optsOrTimeout : {};
  const timeoutMs = typeof optsOrTimeout === 'number' ? optsOrTimeout : (opts.timeoutMs ?? maybeTimeoutMs);
  const localItems = getLocalContributions(artworkId, opts);
  const qs = new URLSearchParams();
  if (opts.tipo) qs.set('tipo', opts.tipo);
  if (opts.idioma) qs.set('idioma', opts.idioma);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';

  try {
    const res = await fetchWithTimeout(
      `${getApiBase()}/api/artworks/${encodeURIComponent(artworkId)}/contributions${suffix}`,
      { signal: opts.signal },
      timeoutMs
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { items?: ContributionItem[] };
    const remoteItems = Array.isArray(data.items) ? data.items : [];
    const seen = new Set(remoteItems.map((i) => String(i.id)));
    const merged = [...remoteItems, ...localItems.filter((l) => !seen.has(String(l.id)))];
    return { items: merged, source: 'live' };
  } catch {
    return { items: localItems, source: 'local' };
  }
}

export async function fetchThemes(
  lang: 'es' | 'en' = 'es',
  fallbackObjects: readonly ArtworkObject[] = [],
  timeoutMs = 5000
): Promise<ThemesResponse> {
  try {
    const res = await fetchWithTimeout(
      `${getApiBase()}/api/themes?lang=${encodeURIComponent(lang)}`,
      {},
      timeoutMs
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as Partial<ThemesResponse>;
    if (Array.isArray(data.themes) && data.themes.length > 0) {
      return {
        active_theme: typeof data.active_theme === 'string' ? data.active_theme : 'arte-precolombino',
        themes: data.themes,
      };
    }
    throw new Error('Invalid themes payload');
  } catch {
    return buildLocalThemesResponse(fallbackObjects, lang);
  }
}

export async function postContribution(
  artworkId: string,
  payload: CreateContributionPayload,
  timeoutMs = 6000
): Promise<{ item: ContributionItem; source: 'live' | 'local' }> {
  let res: Response;
  try {
    res = await fetchWithTimeout(
      `${getApiBase()}/api/artworks/${encodeURIComponent(artworkId)}/contributions`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      timeoutMs
    );
  } catch {
    // Network/timeout failure: persist offline fallback locally
    return saveFallbackContribution(artworkId, payload);
  }

  // Client-side validation / rate-limit errors (4xx other than 404 endpoint-not-found)
  // must be surfaced to the user rather than quietly treated as an offline save.
  if (!res.ok) {
    if (res.status >= 400 && res.status < 500 && res.status !== 404) {
      let msg = `No se pudo enviar el aporte (HTTP ${res.status}).`;
      try {
        const body = (await res.json()) as { message?: string; error?: string };
        if (typeof body?.message === 'string' && body.message.trim()) {
          msg = body.message.trim();
        }
      } catch {
        // Ignore unparseable JSON body
      }
      throw new ContributionApiError(msg, res.status);
    }
    return saveFallbackContribution(artworkId, payload);
  }

  const data = (await res.json()) as { item?: ContributionItem };
  if (data?.item) {
    return { item: data.item, source: 'live' };
  }
  return saveFallbackContribution(artworkId, payload);
}

function saveFallbackContribution(
  artworkId: string,
  payload: CreateContributionPayload
): { item: ContributionItem; source: 'local' } {
  const localItem: ContributionItem = {
    id: `local-${Date.now()}`,
    artwork_id: artworkId,
    autor_nombre: payload.autor_nombre.trim(),
    comunidad_o_rol: payload.comunidad_o_rol?.trim() || undefined,
    tipo: payload.tipo,
    idioma: payload.idioma?.trim() || 'es',
    contenido: payload.contenido.trim(),
    referencia_url: safeExternalUrl(payload.referencia_url) ?? undefined,
    created_at: new Date().toISOString(),
  };
  writeLocalContribution(artworkId, localItem);
  return { item: localItem, source: 'local' };
}

export async function postAiGuide(
  req: AiGuideRequest,
  fallbackObjects: readonly ArtworkObject[],
  timeoutMs = 7000
): Promise<AiGuideResponse> {
  try {
    const res = await fetchWithTimeout(
      `${getApiBase()}/api/ai/guide`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      },
      timeoutMs
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as Partial<AiGuideResponse> & { intent?: unknown };
    if (typeof data.answer === 'string' && data.answer.trim()) {
      return {
        answer: data.answer,
        mode: 'verified-local',
        intent: typeof data.intent === 'string' && data.intent.trim() ? data.intent.trim() : undefined,
        citations: Array.isArray(data.citations) ? data.citations : [],
        followUpQuestions: Array.isArray(data.followUpQuestions)
          ? data.followUpQuestions
          : [],
      };
    }
    throw new Error('Invalid AI guide payload');
  } catch {
    return buildLocalAiGuideResponse(req, fallbackObjects);
  }
}

export {
  buildInstitutionalRecommendationsMarkdown,
  buildLocalExportContent,
  escapeCsvCell,
} from './exporters';
export {
  OPEN_DATASETS_SPECS,
  buildLocalAiGuideResponse,
  buildLocalReadinessReport,
  buildLocalThemesResponse,
  getLocalContributions,
  normalizeReadinessPayload,
} from './local-fallbacks';
export { downloadBlob, safeExternalUrl } from './url-safety';
