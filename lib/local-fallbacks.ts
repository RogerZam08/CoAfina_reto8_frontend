import { answerFromCollectionData } from './collection';
import {
  INGESTION_CHANNEL_LABELS,
  MUSEUM_META,
  hasRealDimensions,
  inferIngestionChannel,
  type ArtworkObject,
  type IngestionChannel,
  type MuseumId,
} from './schema';
import { safeExternalUrl } from './url-safety';
import type {
  AiGuideRequest,
  AiGuideResponse,
  ContributionItem,
  DatasetSpec,
  InstitutionalRecommendation,
  ReadinessCollection,
  ReadinessCoverage,
  ReadinessRecommendation,
  ReadinessResponse,
  ThemesResponse,
} from './api';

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
    approx_size: '13 piezas verificadas',
  },
  {
    id: 'mchap',
    name: 'Museo Chileno de Arte Precolombino — Colecciones en Commons',
    channel: 'Vía 2 · Solo Wikimedia Commons',
    url: 'https://commons.wikimedia.org/wiki/Category:Museo_Chileno_de_Arte_Precolombino',
    description:
      'Colección latinoamericana de referencia en Santiago, Chile (Mapuche, Diaguita, Chinchorro, Nasca e Inca) publicada con fotografía libre en Wikimedia Commons.',
    license: 'CC BY / CC BY-SA / Dominio Público (según ficha Commons)',
    format: 'MediaWiki API / extmetadata JSON + imágenes JPG',
    approx_size: 'Acervo latinoamericano abierto (Chile y Andes del Sur)',
  },
  {
    id: 'met',
    name: 'The Metropolitan Museum of Art — Open Access (The Met)',
    channel: 'Evaluada · Anexo §1.1 — aún no integrada',
    url: 'https://github.com/metmuseum/openaccess',
    description:
      'Dataset abierto oficial del Met con más de 470.000 registros y API pública sin clave. Fuente preseleccionada en el Anexo del reto; su subconjunto precolombino (255 objetos en la versión anterior de Amatohtli) queda pendiente de integración en esta versión.',
    license: 'CC0 1.0 (verificar isPublicDomain por objeto)',
    format: 'REST API JSON + CSV completo (MetObjects.csv)',
    approx_size: '470.000+ registros totales; subconjunto precolombino por integrar',
  },
  {
    id: 'lacma',
    name: 'LACMA — Los Angeles County Museum of Art',
    channel: 'Evaluada · Anexo §1.1 — aún no integrada',
    url: 'https://unframed.lacma.org/2013/03/14/what-do-cats-have-to-do-with-it-welcome-to-our-new-collections-website/',
    description:
      'LACMA libera cerca de 20.000 imágenes en alta resolución de obras en dominio público, sin restricción de uso. No ofrece API pública ni descarga masiva: cada imagen reutilizable debe llevar la marca «Public Domain High Resolution Image Available».',
    license: 'Dominio público SOLO en el subconjunto marcado — no es CC0 general',
    format: 'Collections Online en web (sin API pública encontrada)',
    approx_size: '~20.000 imágenes libres de ~80.000 obras en línea; 33 objetos en la versión anterior',
  },
  {
    id: 'bern',
    name: 'Bernisches Historisches Museum (Berna)',
    channel: 'Evaluada · Anexo §1.1 — no publicable como datos abiertos',
    url: 'https://www.bhm.ch/de',
    description:
      'El museo custodia unos 500.000 objetos, pero no se encontró programa de acceso abierto ni dataset descargable. Las fotos que circulan en Wikimedia Commons tienen licencia por archivo (p. ej. CC BY del fotógrafo) y deben confirmarse una por una.',
    license: 'Sin dataset abierto verificado — licencia por confirmar, foto por foto',
    format: 'Sin publicación abierta encontrada (base interna MuseumPlus)',
    approx_size: '~500.000 objetos en total; 9 en la versión anterior, con licencia por confirmar',
  },
];

const LOCAL_CONTRIB_KEY = 'amatohtli_contributions_v1';
const MAX_LOCAL_CONTRIBS_PER_ARTWORK = 50;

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
  'rietberg-2025-1169': [
    {
      id: 'seed-2025-1169-qu',
      artwork_id: 'rietberg-2025-1169',
      autor_nombre: 'Tejeduría Andina Abierta',
      comunidad_o_rol: 'Registro léxico · Quechua',
      tipo: 'nombre_originario',
      idioma: 'qu',
      contenido: 'Chumpi',
      referencia_url: 'https://rietberg.ch/sammlungen/2025-1169',
      created_at: '2026-11-28T12:00:00Z',
    },
  ],
  'rietberg-2025-458': [
    {
      id: 'seed-2025-458-yua',
      artwork_id: 'rietberg-2025-458',
      autor_nombre: 'Taller Epigráfico Peninsular',
      comunidad_o_rol: 'Registro léxico · Maya yucateco',
      tipo: 'nombre_originario',
      idioma: 'yua',
      contenido: 'Lak (vasija ceremonial trípode)',
      referencia_url: 'https://rietberg.ch/sammlungen/2025-458',
      created_at: '2026-11-28T12:00:00Z',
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

function sanitizeContributionItem(raw: unknown): ContributionItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const autor = typeof r.autor_nombre === 'string' ? r.autor_nombre.trim() : '';
  const contenido = typeof r.contenido === 'string' ? r.contenido.trim() : '';
  if (!autor || !contenido) return null;
  const safeRef = safeExternalUrl(typeof r.referencia_url === 'string' ? r.referencia_url : undefined) ?? undefined;
  return {
    id: String(r.id ?? `local-${Date.now()}`),
    artwork_id: String(r.artwork_id ?? ''),
    autor_nombre: autor,
    comunidad_o_rol: typeof r.comunidad_o_rol === 'string' && r.comunidad_o_rol.trim() ? r.comunidad_o_rol.trim() : undefined,
    tipo: (r.tipo as ContributionItem['tipo']) || 'contexto_cultural',
    idioma: typeof r.idioma === 'string' && r.idioma.trim() ? r.idioma.trim() : 'es',
    contenido,
    referencia_url: safeRef,
    created_at: typeof r.created_at === 'string' ? r.created_at : new Date().toISOString(),
  };
}

function readLocalContributionsMap(): Record<string, ContributionItem[]> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_CONTRIB_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return {};
    const result: Record<string, ContributionItem[]> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (Array.isArray(value)) {
        result[key] = value
          .map(sanitizeContributionItem)
          .filter((item): item is ContributionItem => item !== null)
          .slice(0, MAX_LOCAL_CONTRIBS_PER_ARTWORK);
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function writeLocalContribution(artworkId: string, item: ContributionItem): void {
  if (typeof window === 'undefined') return;
  try {
    const sanitized = sanitizeContributionItem(item) ?? {
      ...item,
      referencia_url: safeExternalUrl(item.referencia_url) ?? undefined,
    };
    const map = readLocalContributionsMap();
    const existing = map[artworkId] ?? [];
    map[artworkId] = [sanitized, ...existing].slice(0, MAX_LOCAL_CONTRIBS_PER_ARTWORK);
    window.localStorage.setItem(LOCAL_CONTRIB_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function getLocalContributions(
  artworkId: string,
  filters?: { tipo?: string; idioma?: string }
): ContributionItem[] {
  const local = readLocalContributionsMap()[artworkId] ?? [];
  const seeds = SEED_CONTRIBUTIONS[artworkId] ?? [];
  const seen = new Set(local.map((c) => c.id));
  const combined = [...local, ...seeds.filter((s) => !seen.has(s.id))];
  if (!filters?.tipo && !filters?.idioma) return combined;
  return combined.filter((item) => {
    if (filters.tipo && item.tipo !== filters.tipo) return false;
    if (filters.idioma && (item.idioma ?? '').toLowerCase() !== filters.idioma.toLowerCase()) {
      return false;
    }
    return true;
  });
}

export function buildLocalReadinessReport(objects: readonly ArtworkObject[]): ReadinessResponse {
  const museumIds: MuseumId[] = ['rietberg', 'cleveland', 'birmingham', 'mchap'];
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

export function buildLocalThemesResponse(
  objects: readonly ArtworkObject[],
  lang: 'es' | 'en' = 'es'
): ThemesResponse {
  const isEn = lang === 'en';
  const activeMuseumCount = new Set(objects.map((o) => o.museum.id)).size || 4;
  return {
    active_theme: 'arte-precolombino',
    themes: [
      {
        slug: 'arte-precolombino',
        title: isEn ? 'Pre-Columbian Art' : 'Arte precolombino',
        subtitle: isEn
          ? 'Verified multi-museum holdings before 1600 CE across four institutions'
          : 'Acervo verificado anterior a 1600 d. C. en cuatro museos custodios',
        status: 'active',
        total_artworks: objects.length,
        total_museums: activeMuseumCount,
        curatorial_policy: isEn
          ? 'Include Indigenous American works with verifiable catalog URL, license, and open photography; exclude out-of-scope regions.'
          : 'Incluir obras indígenas americanas con URL permanente, licencia y fotografía abierta; documentar exclusiones fuera de ámbito.',
        inclusion_criteria: isEn
          ? ['Culture & origin region', 'Signed integer chronology (date_start <= date_end)', 'Permanent source_url & CC0/CC BY image']
          : ['Cultura y región de origen', 'Cronología con enteros con signo (date_start <= date_end)', 'Enlace permanente e imagen CC0/CC BY'],
        exclusion_examples: isEn
          ? ['Inv. 2025.336 Kuba carved wooden cup (DRC, Africa)', 'Building interiors or event photos without artifact record']
          : ['Copa de madera Kuba Inv. 2025.336 (R. D. del Congo)', 'Fotografías de fachadas o eventos sin registro de pieza'],
        required_fields: ['inventory_number', 'title_es', 'culture', 'region', 'source_url', 'image_thumb_400'],
        sample_facets: ['Mesoamérica', 'Andes', 'Caribe', 'Maya', 'Valdivia', 'Mapuche'],
      },
      {
        slug: 'textiles-etnograficos',
        title: isEn ? 'Ethnographic Textiles (PoC)' : 'Textiles etnográficos (PoC)',
        subtitle: isEn
          ? 'Extends the 5-pillar schema to living Andean and Mesoamerican weaving traditions'
          : 'Extiende el esquema de 5 pilares a tradiciones textiles vivas andinas y mesoamericanas',
        status: 'poc',
        total_artworks: 0,
        total_museums: 0,
        curatorial_policy: isEn
          ? 'Prototype vertical demonstrating zero-code schema reuse (loom technique, fiber, community origin term).'
          : 'Vertical de prueba que reutiliza el esquema sin reescribir infraestructura (urdimbre, fibra y nombre en lengua originaria).',
        inclusion_criteria: isEn
          ? ['Documented weaving technique (backstrap/pedal loom)', 'Explicit consent & community credit', 'Natural/dye material breakdown']
          : ['Técnica de tejido documentada', 'Crédito comunitario explícito', 'Desglose de fibras y tintes'],
        exclusion_examples: isEn
          ? ['Industrial prints without artisan lineage']
          : ['Impresiones industriales sin linaje artesanal'],
        required_fields: ['inventory_number', 'title_es', 'culture', 'material', 'comunidad_o_rol'],
        sample_facets: ['Gasa Chancay', 'Telar de cintura', 'Chumpi Quechua'],
      },
      {
        slug: 'ceramica-tradicional-latam',
        title: isEn ? 'Traditional Ceramics (PoC)' : 'Cerámica tradicional de LatAm (PoC)',
        subtitle: isEn
          ? 'Extensible schema benchmark for regional pottery workshops and museum ethnographic drawers'
          : 'Benchmark de extensibilidad para alfarería tradicional y depósitos etnográficos abiertos',
        status: 'poc',
        total_artworks: 0,
        total_museums: 0,
        curatorial_policy: isEn
          ? 'Adapts firing/temper metadata and geographical basin tags alongside CC BY / CC0 open photography.'
          : 'Adapta metadatos de cocción, desgrasante y cuenca cultural junto con licencias abiertas CC BY / CC0.',
        inclusion_criteria: isEn
          ? ['Clay/slip surface technique', 'Basin or workshop region', 'Open-access imagery & verifiable inventory']
          : ['Técnica de engobe o modelado', 'Región o taller alfarero', 'Imagen abierta e inventario verificable'],
        exclusion_examples: isEn
          ? ['Undocumented commercial souvenirs']
          : ['Recuerdos comerciales sin contexto ni registro'],
        required_fields: ['inventory_number', 'title_es', 'region', 'material', 'license'],
        sample_facets: ['Quinchamalí', 'Barro negro', 'Engobe rojo'],
      },
    ],
  };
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
