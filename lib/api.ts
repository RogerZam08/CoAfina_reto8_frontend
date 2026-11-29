import { answerFromCollectionData } from './collection';
import {
  INGESTION_CHANNEL_LABELS,
  MUSEUM_META,
  hasRealDimensions,
  inferIngestionChannel,
  isValidArtworkObject,
  normalizeArtworkObject,
  type ArtworkObject,
  type IngestionChannel,
  type MuseumId,
} from './schema';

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
  id: MuseumId | 'anexo';
  name: string;
  channel: string;
  url: string;
  description: string;
  license: string;
  format: string;
  approx_size: string;
}

export const OPEN_DATASETS_SPECS: readonly DatasetSpec[] = [
  {
    id: 'rietberg',
    name: 'Museum Rietberg — Colección Anne-Marie y Caspar Reinhart',
    channel: 'Vía 3 · Wikidata + Wikimedia Commons',
    url: 'https://commons.wikimedia.org/wiki/Category:Donation_Anne-Marie_and_Caspar_Reinhart',
    description:
      'Colección donada en 2025 al Museum Rietberg (Zúrich) con fichas en alemán, QIDs en Wikidata y fotografías en Wikimedia Commons.',
    license: 'CC0 1.0 (Dominio Público)',
    format: 'Wikitext / MediaWiki API + Wikidata SPARQL / JSON',
    approx_size: '681 objetos (680 americanos tras excluir Inv. 2025.336 Kuba)',
  },
  {
    id: 'cleveland',
    name: 'The Cleveland Museum of Art — Open Access (Art of the Americas)',
    channel: 'Vía 1 · API institucional propia',
    url: 'https://openaccess-api.clevelandart.org/api/artworks/?department=Art+of+the+Americas&has_image=1&cc0=1',
    description:
      'API JSON oficial Open Access del Cleveland Museum of Art con procedencia documentada, medidas métricas, citas permanentes e imágenes en alta resolución.',
    license: 'CC0 1.0 Universal',
    format: 'REST API JSON + JPEG/TIFF OpenAccess CDN',
    approx_size: 'Selección verificada CC0 (Art of the Americas)',
  },
  {
    id: 'birmingham',
    name: 'Birmingham Museum of Art — Pre-Columbian Art en Commons',
    channel: 'Vía 2 · Solo Wikimedia Commons',
    url: 'https://commons.wikimedia.org/wiki/Category:Pre-Columbian_art_in_the_Birmingham_Museum_of_Art',
    description:
      'Acervo precolombino y americano del Birmingham Museum of Art publicado directamente en categorías de Wikimedia Commons con plantillas de museo.',
    license: 'CC BY 3.0 / CC0 (según ficha Commons)',
    format: 'MediaWiki API / extmetadata JSON + imágenes JPG',
    approx_size: '12 piezas únicas verificadas (13 archivos en Commons)',
  },
];

const LOCAL_CONTRIB_KEY = 'amatohtli_contributions_v1';

const SEED_CONTRIBUTIONS: Record<string, ContributionItem[]> = {
  'cleveland-1962-32': [
    {
      id: 'seed-1962-32-1',
      artwork_id: 'cleveland-1962-32',
      autor_nombre: 'Nota curatorial comunitaria',
      comunidad_o_rol: 'Lectura epigráfica maya (contexto abierto)',
      tipo: 'contexto_cultural',
      idioma: 'es',
      contenido:
        'El huipil labrado y el tocado de plumas corresponden a iconografía cortesana de las Tierras Bajas mayas en la cuenca del Usumacinta; su lectura completa se beneficia de consultar el glifo lateral en alta resolución (1280w/1920w).',
      referencia_url: 'https://clevelandart.org/art/1962.32',
      created_at: '2026-11-27T12:00:00Z',
    },
  ],
  'rietberg-2025-614': [
    {
      id: 'seed-2025-614-1',
      artwork_id: 'rietberg-2025-614',
      autor_nombre: 'Archivo cronológico Amatohtli',
      comunidad_o_rol: 'Revisión de datos abiertos · Ecuador',
      tipo: 'correccion_ficha',
      idioma: 'es',
      contenido:
        'En Wikidata el rango original figuraba como 2300 a. C. – 2000 d. C. por error de signo. Al contrastar con la tradición alfarera de la península de Santa Elena (Formativo temprano), se corrige a c. 2300–2000 a. C.',
      referencia_url: 'https://rietberg.ch/sammlungen/2025-614',
      created_at: '2026-11-27T12:00:00Z',
    },
  ],
  'rietberg-2025-1172': [
    {
      id: 'seed-2025-1172-1',
      artwork_id: 'rietberg-2025-1172',
      autor_nombre: 'Taller de textiles andinos',
      comunidad_o_rol: 'Conservación textil · Costa Central',
      tipo: 'nombre_originario',
      idioma: 'es',
      contenido:
        'Motivos zoomorfos tejidos en técnica de tapicería y gasa Chancay; el catálogo original alemán la registra genéricamente como «Gewebe mit Tiermuster» sin indicar urdimbre ni fibras específicas.',
      referencia_url: 'https://rietberg.ch/sammlungen/2025-1172',
      created_at: '2026-11-27T12:00:00Z',
    },
  ],
};

export function getApiBase(): string {
  const envUrl =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env.VITE_API_URL as string | undefined)
      : undefined;
  if (envUrl && envUrl.trim()) {
    return envUrl.trim().replace(/\/$/, '');
  }
  const isDev =
    typeof import.meta !== 'undefined' && import.meta.env ? Boolean(import.meta.env.DEV) : false;
  // In Vite dev, '' routes through vite.config.ts server.proxy -> http://localhost:3001 without CORS issues
  if (isDev && typeof window !== 'undefined') {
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
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      signal: init.signal ?? controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchHealth(timeoutMs = 5000): Promise<HealthResponse | null> {
  try {
    const res = await fetchWithTimeout(`${getApiBase()}/api/health`, {}, timeoutMs);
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
  timeoutMs = 6000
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
    const res = await fetchWithTimeout(url, {}, timeoutMs);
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

export function buildLocalReadinessReport(objects: readonly ArtworkObject[]): ReadinessResponse {
  const museumIds: MuseumId[] = ['rietberg', 'cleveland', 'birmingham'];
  const datasetsById = new Map(OPEN_DATASETS_SPECS.map((d) => [d.id, d]));

  const collections: ReadinessCollection[] = museumIds.map((mId) => {
    const subset = objects.filter((o) => o.museum.id === mId);
    const meta = MUSEUM_META[mId];
    const dataset = datasetsById.get(mId);
    const denom = Math.max(subset.length, 1);
    const pct = (count: number) => (subset.length === 0 ? 0 : Math.round((count / denom) * 100));

    const coverage: ReadinessCoverage = {
      culture: pct(subset.filter((o) => o.culture && !/sin atribuci/i.test(o.culture)).length),
      place_of_origin: pct(
        subset.filter((o) => o.place_of_origin && !/sin especificar|sin sitio/i.test(o.place_of_origin)).length
      ),
      coordinates: pct(subset.filter((o) => Boolean(o.coordinates)).length),
      dates: pct(subset.filter((o) => o.date_start !== null).length),
      dimensions: pct(subset.filter((o) => hasRealDimensions(o.dimensions)).length),
      material: pct(subset.filter((o) => o.material && !/no especificado/i.test(o.material)).length),
      permanent_url: pct(subset.filter((o) => Boolean(o.source_url)).length),
      wikidata_qid: pct(subset.filter((o) => Boolean(o.wikidata_qid)).length),
      explicit_license: pct(subset.filter((o) => Boolean(o.license)).length),
      high_res_image: pct(subset.filter((o) => Boolean(o.image_full || o.image_thumb_400)).length),
    };

    const avgComp =
      subset.length === 0
        ? 0
        : Math.round(
            subset.reduce((acc, o) => acc + (o.completeness_score ?? 80), 0) / subset.length
          );

    const recs: ReadinessRecommendation[] = [];
    if (coverage.coordinates < 50) {
      recs.push({
        priority: 'alta',
        area: 'Geografía',
        title: 'Publicar región cultural desambiguada sin exponer sitios vulnerables',
        detail: 'Separar área cultural y región subnacional de coordenadas exactas de excavación.',
      });
    }
    if (coverage.wikidata_qid < 80) {
      recs.push({
        priority: 'media',
        area: 'Identificadores',
        title: 'Vincular identificadores persistentes (Wikidata QID)',
        detail: `Cobertura actual QID: ${coverage.wikidata_qid}%. Un QID protege las citas académicas ante cambios de URL.`,
      });
    }
    if (coverage.dimensions < 90) {
      recs.push({
        priority: 'media',
        area: 'Catalogación física',
        title: 'Estandarizar dimensiones métricas',
        detail: `Cobertura actual de medidas: ${coverage.dimensions}%.`,
      });
    }
    if (recs.length === 0) {
      recs.push({
        priority: 'baja',
        area: 'Mantenimiento',
        title: 'Mantener buckets responsivos y licencias CC0 explícitas',
        detail: 'Conservar títulos originales junto a la capa bilingüe y enlaces permanentes activos.',
      });
    }

    return {
      id: mId,
      name: meta.name,
      city: meta.city,
      country: meta.country,
      ingestion_channel: meta.channel,
      ingestion_channel_label: INGESTION_CHANNEL_LABELS[meta.channel],
      total_artworks: subset.length,
      avg_completeness: avgComp,
      coverage,
      dataset: {
        url: dataset?.url ?? '',
        description: dataset?.description ?? '',
        license: dataset?.license ?? 'CC0',
        format: dataset?.format ?? 'JSON',
        approx_size: dataset?.approx_size ?? `${subset.length} obras`,
      },
      recommendations: recs,
    };
  });

  const activeMuseums = collections.filter((c) => c.total_artworks > 0).length || collections.length;
  const avgAll =
    objects.length === 0
      ? 0
      : Math.round(
          objects.reduce((acc, o) => acc + (o.completeness_score ?? 80), 0) / objects.length
        );

  return {
    overall: {
      total_artworks: objects.length,
      total_museums: activeMuseums,
      avg_completeness: avgAll,
      channels_covered: 3,
    },
    collections,
    institutional_recommendations: [
      {
        id: 'ir-1',
        pillar: 'Cronología verificable',
        title: 'Enteros con signo en date_start y date_end',
        summary: 'Evita que errores de signo envíen piezas del Formativo temprano al siglo XXI.',
        checklist: ['Separar date_start/date_end numéricos de date_label', 'Mantener «Fecha desconocida» fuera de siglos artificiales'],
      },
      {
        id: 'ir-2',
        pillar: 'Imágenes y licencias',
        title: 'Anchos estándar y licencias abiertas CC0 / CC BY',
        summary: 'Permite reutilización comunitaria y carga rápida en redes móviles de América Latina.',
        checklist: ['Servir miniaturas 500w y detalle ≥ 1280w', 'Declarar licencia legible por máquina en cada recurso'],
      },
      {
        id: 'ir-3',
        pillar: 'Multilingüismo y transparencia',
        title: 'Conservar idioma original y documentar vacíos',
        summary: 'Traducir al español sin borrar la ficha fuente y declarar abiertamente qué datos faltan.',
        checklist: ['Preservar title_original + title_original_lang', 'Excluir piezas fuera de ámbito curatorial (p. ej. Kuba 2025.336)'],
      },
    ],
  };
}

export function normalizeReadinessPayload(
  raw: unknown,
  fallbackObjects: readonly ArtworkObject[]
): ReadinessResponse {
  const local = buildLocalReadinessReport(fallbackObjects);
  if (!raw || typeof raw !== 'object') return local;
  const r = raw as Record<string, unknown>;
  const rawCollections = Array.isArray(r.collections) ? r.collections : [];
  if (rawCollections.length === 0) return local;

  const localById = new Map(local.collections.map((c) => [c.id, c]));
  const collections: ReadinessCollection[] = rawCollections
    .map((entry): ReadinessCollection | null => {
      if (!entry || typeof entry !== 'object') return null;
      const c = entry as Record<string, unknown>;
      const id = String(c.id || c.slug || '').toLowerCase() as MuseumId;
      const base = localById.get(id);
      const ch = (c.ingestion_channel ?? c.channel ?? base?.ingestion_channel ?? inferIngestionChannel(id)) as IngestionChannel;
      const meta = MUSEUM_META[id];
      const covRaw = (c.coverage && typeof c.coverage === 'object' ? c.coverage : {}) as Record<string, unknown>;
      const toPct = (v: unknown, fb: number) =>
        typeof v === 'number' && Number.isFinite(v) ? Math.round(v <= 1 && v > 0 ? v * 100 : v) : fb;
      const rawAvg = typeof c.avg_completeness === 'number' ? c.avg_completeness : (base?.avg_completeness ?? 80);

      return {
        id: id || 'rietberg',
        name: String(c.name ?? meta?.name ?? base?.name ?? id),
        city: String(c.city ?? meta?.city ?? base?.city ?? ''),
        country: String(c.country ?? meta?.country ?? base?.country ?? ''),
        ingestion_channel: ch,
        ingestion_channel_label: String(
          c.ingestion_channel_label ?? INGESTION_CHANNEL_LABELS[ch] ?? base?.ingestion_channel_label ?? ch
        ),
        total_artworks:
          typeof c.total_artworks === 'number'
            ? c.total_artworks
            : typeof c.count === 'number'
              ? c.count
              : (base?.total_artworks ?? 0),
        avg_completeness: Math.round(rawAvg <= 1 && rawAvg > 0 ? rawAvg * 100 : rawAvg),
        coverage: {
          culture: toPct(covRaw.culture, base?.coverage.culture ?? 0),
          place_of_origin: toPct(covRaw.place_of_origin, base?.coverage.place_of_origin ?? 0),
          coordinates: toPct(covRaw.coordinates, base?.coverage.coordinates ?? 0),
          dates: toPct(covRaw.dates, base?.coverage.dates ?? 0),
          dimensions: toPct(covRaw.dimensions, base?.coverage.dimensions ?? 0),
          material: toPct(covRaw.material, base?.coverage.material ?? 0),
          permanent_url: toPct(covRaw.permanent_url, base?.coverage.permanent_url ?? 0),
          wikidata_qid: toPct(covRaw.wikidata_qid, base?.coverage.wikidata_qid ?? 0),
          explicit_license: toPct(covRaw.explicit_license, base?.coverage.explicit_license ?? 0),
          high_res_image: toPct(covRaw.high_res_image, base?.coverage.high_res_image ?? 0),
        },
        dataset:
          c.dataset && typeof c.dataset === 'object'
            ? {
                url: String((c.dataset as Record<string, unknown>).url ?? base?.dataset.url ?? ''),
                description: String((c.dataset as Record<string, unknown>).description ?? base?.dataset.description ?? ''),
                license: String((c.dataset as Record<string, unknown>).license ?? base?.dataset.license ?? 'CC0'),
                format: String((c.dataset as Record<string, unknown>).format ?? base?.dataset.format ?? 'JSON'),
                approx_size: String((c.dataset as Record<string, unknown>).approx_size ?? base?.dataset.approx_size ?? ''),
              }
            : (base?.dataset ?? { url: '', description: '', license: 'CC0', format: 'JSON', approx_size: '' }),
        recommendations: Array.isArray(c.recommendations) && c.recommendations.length > 0
          ? c.recommendations.map((rec) =>
              typeof rec === 'string'
                ? { priority: 'media' as const, area: 'Calidad', title: rec, detail: '' }
                : (rec as ReadinessRecommendation)
            )
          : (base?.recommendations ?? []),
      };
    })
    .filter((x): x is ReadinessCollection => x !== null);

  const rawOverall = (r.overall && typeof r.overall === 'object' ? r.overall : {}) as Record<string, unknown>;
  const channelsRaw = rawOverall.channels_covered;
  const channelsCovered = Array.isArray(channelsRaw)
    ? channelsRaw.length
    : typeof channelsRaw === 'number'
      ? channelsRaw
      : local.overall.channels_covered;
  const avgRaw = typeof rawOverall.avg_completeness === 'number'
    ? rawOverall.avg_completeness
    : local.overall.avg_completeness;

  return {
    overall: {
      total_artworks:
        typeof rawOverall.total_artworks === 'number'
          ? rawOverall.total_artworks
          : local.overall.total_artworks,
      total_museums:
        typeof rawOverall.total_museums === 'number'
          ? rawOverall.total_museums
          : collections.length,
      avg_completeness: Math.round(avgRaw <= 1 && avgRaw > 0 ? avgRaw * 100 : avgRaw),
      channels_covered: channelsCovered,
    },
    collections,
    institutional_recommendations:
      Array.isArray(r.institutional_recommendations) && r.institutional_recommendations.length > 0
        ? (r.institutional_recommendations as InstitutionalRecommendation[])
        : local.institutional_recommendations,
  };
}

export async function fetchReadiness(
  fallbackObjects: readonly ArtworkObject[],
  timeoutMs = 6000
): Promise<ReadinessResponse> {
  try {
    const res = await fetchWithTimeout(`${getApiBase()}/api/collections/readiness`, {}, timeoutMs);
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

export function buildLocalExportContent(
  format: 'json' | 'csv' | 'geojson',
  objects: readonly ArtworkObject[]
): { content: string; mime: string; filename: string } {
  if (format === 'csv') {
    const headers = [
      'id',
      'museum_id',
      'museum_name',
      'ingestion_channel',
      'inventory_number',
      'title_es',
      'title_original',
      'culture',
      'region',
      'place_of_origin',
      'date_label',
      'date_start',
      'date_end',
      'material',
      'license',
      'source_url',
    ];
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = objects.map((o) =>
      [
        o.id,
        o.museum.id,
        o.museum.name,
        o.ingestion_channel ?? inferIngestionChannel(o.museum.id),
        o.inventory_number,
        o.title_es,
        o.title_original ?? '',
        o.culture,
        o.region,
        o.place_of_origin,
        o.date_label,
        o.date_start ?? '',
        o.date_end ?? '',
        o.material,
        o.license,
        o.source_url,
      ]
        .map(esc)
        .join(',')
    );
    return {
      content: [headers.join(','), ...rows].join('\n'),
      mime: 'text/csv;charset=utf-8',
      filename: 'amatohtli-coleccion.csv',
    };
  }

  if (format === 'geojson') {
    const fc = {
      type: 'FeatureCollection',
      license: 'CC0 / Open Access — Amatohtli',
      features: objects.map((o) => ({
        type: 'Feature',
        id: o.id,
        geometry: o.coordinates
          ? { type: 'Point', coordinates: [o.coordinates.lon, o.coordinates.lat] }
          : null,
        properties: {
          title_es: o.title_es,
          culture: o.culture,
          region: o.region,
          place_of_origin: o.place_of_origin,
          museum: o.museum.name,
          inventory_number: o.inventory_number,
          date_label: o.date_label,
          license: o.license,
          source_url: o.source_url,
        },
      })),
    };
    return {
      content: JSON.stringify(fc, null, 2),
      mime: 'application/geo+json;charset=utf-8',
      filename: 'amatohtli-coleccion.geojson',
    };
  }

  return {
    content: JSON.stringify(
      {
        exported_at: new Date().toISOString(),
        license: 'CC0 / Open Access (atribución institucional por obra)',
        total: objects.length,
        items: objects,
      },
      null,
      2
    ),
    mime: 'application/json;charset=utf-8',
    filename: 'amatohtli-coleccion.json',
  };
}

export function buildInstitutionalRecommendationsMarkdown(readiness: ReadinessResponse): string {
  const lines: string[] = [
    '# Amatohtli — Recomendaciones Técnicas para Museos e Instituciones Patrimoniales',
    '',
    `- **Obras verificadas auditadas:** ${readiness.overall.total_artworks}`,
    `- **Museos integrados:** ${readiness.overall.total_museums} (3 vías de ingesta)`,
    `- **Completitud media de metadatos:** ${readiness.overall.avg_completeness}%`,
    '',
    '## 1. Cobertura por institución y vía de publicación',
    '',
    '| Museo | Vía de ingesta | Obras | Completitud | QID | Fechas | Medidas | URL permanente |',
    '|---|---|---:|---:|---:|---:|---:|---:|',
  ];

  for (const col of readiness.collections) {
    lines.push(
      `| ${col.name} | ${col.ingestion_channel_label} | ${col.total_artworks} | ${col.avg_completeness}% | ${col.coverage.wikidata_qid}% | ${col.coverage.dates}% | ${col.coverage.dimensions}% | ${col.coverage.permanent_url}% |`
    );
  }

  lines.push('', '## 2. Recomendaciones accionables', '');
  for (const rec of readiness.institutional_recommendations) {
    lines.push(`### ${rec.pillar}: ${rec.title}`, '', rec.summary, '');
    for (const item of rec.checklist) {
      lines.push(`- [ ] ${item}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

function readLocalContributionsMap(): Record<string, ContributionItem[]> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_CONTRIB_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, ContributionItem[]>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeLocalContribution(artworkId: string, item: ContributionItem): void {
  if (typeof window === 'undefined') return;
  try {
    const map = readLocalContributionsMap();
    const existing = map[artworkId] ?? [];
    map[artworkId] = [item, ...existing];
    window.localStorage.setItem(LOCAL_CONTRIB_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function getLocalContributions(artworkId: string): ContributionItem[] {
  const local = readLocalContributionsMap()[artworkId] ?? [];
  const seeds = SEED_CONTRIBUTIONS[artworkId] ?? [];
  const seen = new Set(local.map((c) => c.id));
  return [...local, ...seeds.filter((s) => !seen.has(s.id))];
}

export async function fetchContributions(
  artworkId: string,
  timeoutMs = 6000
): Promise<{ items: ContributionItem[]; source: 'live' | 'local' }> {
  const localItems = getLocalContributions(artworkId);
  try {
    const res = await fetchWithTimeout(
      `${getApiBase()}/api/artworks/${encodeURIComponent(artworkId)}/contributions`,
      {},
      timeoutMs
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { items?: ContributionItem[] };
    const remoteItems = Array.isArray(data.items) ? data.items : [];
    const seen = new Set(remoteItems.map((i) => i.id));
    const merged = [...remoteItems, ...localItems.filter((l) => !seen.has(l.id))];
    return { items: merged, source: 'live' };
  } catch {
    return { items: localItems, source: 'local' };
  }
}

export async function postContribution(
  artworkId: string,
  payload: CreateContributionPayload,
  timeoutMs = 6000
): Promise<{ item: ContributionItem; source: 'live' | 'local' }> {
  try {
    const res = await fetchWithTimeout(
      `${getApiBase()}/api/artworks/${encodeURIComponent(artworkId)}/contributions`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      timeoutMs
    );
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = (await res.json()) as { item: ContributionItem };
    if (data?.item) {
      return { item: data.item, source: 'live' };
    }
    throw new Error('Missing item');
  } catch {
    const localItem: ContributionItem = {
      id: `local-${Date.now()}`,
      artwork_id: artworkId,
      autor_nombre: payload.autor_nombre.trim(),
      comunidad_o_rol: payload.comunidad_o_rol?.trim() || undefined,
      tipo: payload.tipo,
      idioma: payload.idioma?.trim() || 'es',
      contenido: payload.contenido.trim(),
      referencia_url: payload.referencia_url?.trim() || undefined,
      created_at: new Date().toISOString(),
    };
    writeLocalContribution(artworkId, localItem);
    return { item: localItem, source: 'local' };
  }
}

export function buildLocalAiGuideResponse(
  req: AiGuideRequest | string,
  objects: readonly ArtworkObject[]
): AiGuideResponse {
  const normalizedReq: AiGuideRequest =
    typeof req === 'string' ? { question: req } : req;
  const lang = normalizedReq.lang === 'en' ? 'en' : 'es';
  const scoped = objects.filter((o) => {
    if (normalizedReq.artworkId && o.id === normalizedReq.artworkId) return true;
    if (normalizedReq.museum && o.museum.id !== normalizedReq.museum) return false;
    if (normalizedReq.region && o.region !== normalizedReq.region) return false;
    return !normalizedReq.artworkId;
  });
  const pool = scoped.length > 0 ? scoped : objects;
  const reply = answerFromCollectionData(normalizedReq.question ?? '', pool, lang);

  return {
    answer: reply.answer,
    mode: 'verified-local',
    intent: reply.matchedObjects.length > 0 ? 'catalog_lookup' : 'dataset_boundary',
    citations: reply.matchedObjects.map((o) => ({
      id: o.id,
      title: lang === 'en' && o.title_original_lang === 'en' && o.title_original ? o.title_original : o.title_es,
      museum: o.museum.name,
      inventory_number: o.inventory_number,
      source_url: o.source_url,
      culture: o.culture,
      region: o.region,
    })),
    followUpQuestions:
      lang === 'en'
        ? [
            'Which Museum Rietberg pieces have corrected dates?',
            'What gold or textile works exist in the Andes?',
            'What does the Birmingham Museum of Art preserve?',
            'Why are Amazonia or the Kuba cup excluded?',
          ]
        : [
            '¿Qué piezas del Museum Rietberg tienen fecha corregida?',
            '¿Qué obras en oro o textil hay en los Andes?',
            '¿Qué conserva el Birmingham Museum of Art?',
            '¿Por qué Amazonía o la copa Kuba no aparecen?',
          ],
  };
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
