import { classifyEra } from './dates';
import {
  ALL_REGIONS,
  inferIngestionChannel,
  type ArtworkObject,
  type ArtworkRegion,
  type CollectionFilters,
  type EraBucketId,
  type IngestionChannel,
  type MuseumId,
} from './schema';

export const PAGE_SIZE = 20;

export function normalizeText(value: string | null | undefined = ''): string {
  return (value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function getMaterialCategory(material: string): string {
  const m = normalizeText(material);
  if (
    m.includes('arcilla') ||
    m.includes('ceramica') ||
    m.includes('barro') ||
    m.includes('terracota') ||
    m.includes('ceramic') ||
    m.includes('clay') ||
    m.includes('terracotta') ||
    m.includes('earthenware') ||
    m.includes('pottery')
  ) {
    return 'Cerámica y arcilla';
  }
  if (
    m.includes('fibra') ||
    m.includes('textil') ||
    m.includes('tejido') ||
    m.includes('algodon') ||
    m.includes('fiber') ||
    m.includes('textile') ||
    m.includes('woven') ||
    m.includes('cotton') ||
    m.includes('wool')
  ) {
    return 'Textil';
  }
  if (
    m.includes('oro') ||
    m.includes('plata') ||
    m.includes('cobre') ||
    m.includes('tumbaga') ||
    m.includes('metal') ||
    m.includes('gold') ||
    m.includes('silver') ||
    m.includes('copper') ||
    m.includes('bronze')
  ) {
    return 'Oro y metalurgia';
  }
  if (
    m.includes('piedra') ||
    m.includes('caliza') ||
    m.includes('jade') ||
    m.includes('obsidiana') ||
    m.includes('basalto') ||
    m.includes('stone') ||
    m.includes('limestone') ||
    m.includes('obsidian') ||
    m.includes('basalt') ||
    m.includes('greenstone')
  ) {
    return 'Piedra';
  }
  if (
    m.includes('hueso') ||
    m.includes('concha') ||
    m.includes('madera') ||
    m.includes('bone') ||
    m.includes('shell') ||
    m.includes('wood')
  ) {
    return 'Hueso tallado';
  }
  return 'Otros materiales';
}

export interface CollectionFacets {
  cultures: { value: string; count: number }[];
  materials: { value: string; count: number }[];
  museums: { id: MuseumId; name: string; count: number }[];
  channels: { id: IngestionChannel; count: number }[];
  regions: { value: ArtworkRegion; count: number }[];
  eras: { id: EraBucketId; count: number }[];
  yearRange: { min: number; max: number };
  undatedCount: number;
}

export function extractFacets(objects: readonly ArtworkObject[]): CollectionFacets {
  const cultureCounts = new Map<string, number>();
  const materialCounts = new Map<string, number>();
  const museumMap = new Map<MuseumId, { name: string; count: number }>();
  const channelCounts = new Map<IngestionChannel, number>();
  const regionCounts = new Map<ArtworkRegion, number>();
  const eraCounts = new Map<EraBucketId, number>();
  let minYear = Number.POSITIVE_INFINITY;
  let maxYear = Number.NEGATIVE_INFINITY;
  let undatedCount = 0;

  for (const region of ALL_REGIONS) {
    regionCounts.set(region, 0);
  }

  for (const obj of objects) {
    cultureCounts.set(obj.culture, (cultureCounts.get(obj.culture) ?? 0) + 1);
    const matCat = getMaterialCategory(obj.material);
    materialCounts.set(matCat, (materialCounts.get(matCat) ?? 0) + 1);

    const existingMuseum = museumMap.get(obj.museum.id);
    if (existingMuseum) {
      existingMuseum.count += 1;
    } else {
      museumMap.set(obj.museum.id, { name: obj.museum.name, count: 1 });
    }

    const ch = obj.ingestion_channel ?? inferIngestionChannel(obj.museum.id);
    channelCounts.set(ch, (channelCounts.get(ch) ?? 0) + 1);

    regionCounts.set(obj.region, (regionCounts.get(obj.region) ?? 0) + 1);
    const eraId = classifyEra(obj);
    eraCounts.set(eraId, (eraCounts.get(eraId) ?? 0) + 1);

    if (obj.date_start === null && obj.date_end === null) {
      undatedCount += 1;
    } else {
      const start = obj.date_start ?? obj.date_end;
      const end = obj.date_end ?? obj.date_start;
      if (start !== null && start < minYear) minYear = start;
      if (end !== null && end > maxYear) maxYear = end;
    }
  }

  const unassignedCount = regionCounts.get('Región por definir') ?? 0;
  const regionsList: { value: ArtworkRegion; count: number }[] = ALL_REGIONS.map((value) => ({
    value,
    count: regionCounts.get(value) ?? 0,
  }));
  if (unassignedCount > 0) {
    regionsList.push({ value: 'Región por definir', count: unassignedCount });
  }

  return {
    cultures: [...cultureCounts.entries()]
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value, 'es')),
    materials: [...materialCounts.entries()]
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value, 'es')),
    museums: [...museumMap.entries()].map(([id, info]) => ({
      id,
      name: info.name,
      count: info.count,
    })),
    channels: [...channelCounts.entries()].map(([id, count]) => ({ id, count })),
    regions: regionsList,
    eras: [...eraCounts.entries()].map(([id, count]) => ({ id, count })),
    yearRange: {
      min: Number.isFinite(minYear) ? minYear : -3000,
      max: Number.isFinite(maxYear) ? maxYear : 1600,
    },
    undatedCount,
  };
}

export interface FilteredCollectionResult {
  items: ArtworkObject[];
  totalFiltered: number;
  totalPages: number;
  currentPage: number;
  tabCounts: {
    all: number;
    saved: number;
    featured: number;
  };
}

export function filterAndPaginateCollection(
  objects: readonly ArtworkObject[],
  filters: CollectionFilters,
  savedIds: ReadonlySet<string>
): FilteredCollectionResult {
  const q = normalizeText(filters.query);

  const matchesFacetFilters = (obj: ArtworkObject): boolean => {
    if (filters.culture && normalizeText(obj.culture) !== normalizeText(filters.culture)) {
      return false;
    }
    if (filters.region && obj.region !== filters.region) {
      return false;
    }
    if (filters.era && classifyEra(obj) !== filters.era) {
      return false;
    }
    if (filters.material) {
      const allowedMaterials = filters.material.split(',').map((s) => s.trim());
      if (!allowedMaterials.includes(getMaterialCategory(obj.material))) {
        return false;
      }
    }
    if (filters.museum && obj.museum.id !== filters.museum) {
      return false;
    }
    if (filters.channel) {
      const ch = obj.ingestion_channel ?? inferIngestionChannel(obj.museum.id);
      if (ch !== filters.channel) {
        return false;
      }
    }
    if (filters.onlyUndated && obj.date_start !== null) {
      return false;
    }
    if (filters.yearMin !== null) {
      if (obj.date_start === null && obj.date_end === null) return false;
      const objEnd = obj.date_end ?? obj.date_start ?? -Infinity;
      if (objEnd < filters.yearMin) return false;
    }
    if (filters.yearMax !== null) {
      if (obj.date_start === null && obj.date_end === null) return false;
      const objStart = obj.date_start ?? obj.date_end ?? Infinity;
      if (objStart > filters.yearMax) return false;
    }
    if (filters.onlyWithPhoto && !obj.image_thumb_400) {
      return false;
    }
    if (q) {
      const haystack = normalizeText(
        [
          obj.title_es,
          obj.title_original ?? '',
          obj.culture,
          obj.place_of_origin,
          obj.region,
          obj.material,
          obj.object_type,
          obj.museum.name,
          obj.inventory_number,
          obj.date_label,
          obj.era,
        ].join(' ')
      );
      if (!haystack.includes(q)) {
        return false;
      }
    }
    return true;
  };

  const baseMatches = objects.filter(matchesFacetFilters);
  const tabCounts = {
    all: baseMatches.length,
    saved: baseMatches.filter((o) => savedIds.has(o.id)).length,
    featured: baseMatches.filter((o) => o.featured).length,
  };

  const tabFiltered = baseMatches.filter((obj) => {
    if (filters.tab === 'saved') return savedIds.has(obj.id);
    if (filters.tab === 'featured') return obj.featured;
    return true;
  });

  const sorted = [...tabFiltered].sort((a, b) => {
    switch (filters.sort) {
      case 'culture':
        return a.culture.localeCompare(b.culture, 'es') || a.title_es.localeCompare(b.title_es, 'es');
      case 'museum':
        return a.museum.name.localeCompare(b.museum.name, 'es') || a.title_es.localeCompare(b.title_es, 'es');
      case 'chronological': {
        if (a.date_start === null && b.date_start === null) return 0;
        if (a.date_start === null) return 1;
        if (b.date_start === null) return -1;
        return a.date_start - b.date_start;
      }
      case 'completeness': {
        const compA = a.completeness_score ?? 0;
        const compB = b.completeness_score ?? 0;
        return compB - compA || a.title_es.localeCompare(b.title_es, 'es');
      }
      case 'recent':
      default: {
        // Featured first, then newest date_end descending
        if (a.featured !== b.featured) return a.featured ? -1 : 1;
        const endA = a.date_end ?? -9999;
        const endB = b.date_end ?? -9999;
        return endB - endA;
      }
    }
  });

  const totalFiltered = sorted.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, filters.page), totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;

  return {
    items: sorted.slice(start, start + PAGE_SIZE),
    totalFiltered,
    totalPages,
    currentPage,
    tabCounts,
  };
}

export function getRelatedObjects(
  target: ArtworkObject,
  allObjects: readonly ArtworkObject[],
  limit = 4
): ArtworkObject[] {
  const targetEra = classifyEra(target);
  return allObjects
    .filter((o) => o.id !== target.id)
    .map((candidate) => {
      let score = 0;
      if (candidate.culture === target.culture) score += 4;
      if (classifyEra(candidate) === targetEra) score += 2;
      if (candidate.region === target.region) score += 2;
      if (candidate.museum.id === target.museum.id) score += 1;
      return { candidate, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.candidate);
}

export interface GuideReply {
  answer: string;
  matchedObjects: ArtworkObject[];
}

/**
 * Deterministic collection guide that answers strictly from verified ArtworkObjects.
 * Refuses to invent facts and replies honestly when data is absent.
 */
export function answerFromCollectionData(
  question: string,
  objects: readonly ArtworkObject[],
  lang: 'es' | 'en' = 'es'
): GuideReply {
  const isEn = lang === 'en';
  const q = normalizeText(question);
  if (!q) {
    return {
      answer: isEn
        ? 'Enter a culture, museum, material, or inventory number to query the verified collection records.'
        : 'Escribe una cultura, museo, material o número de inventario para consultar los datos verificados de la colección.',
      matchedObjects: [],
    };
  }

  // Explicit check for excluded Kuba cup
  if (q.includes('kuba') || q.includes('2025.336') || q.includes('congo')) {
    return {
      answer: isEn
        ? 'The Kuba cup (Inv. 2025.336, Democratic Republic of the Congo) was explicitly excluded from the Pre-Columbian catalog because it is African heritage rather than Indigenous American.'
        : 'La copa Kuba (Inv. 2025.336, República Democrática del Congo) fue excluida explícitamente del catálogo precolombino porque corresponde a patrimonio africano y no americano.',
      matchedObjects: [],
    };
  }

  const amazonPieces = objects.filter((o) => o.region === 'Amazonía');
  if (q.includes('amazon') && amazonPieces.length === 0) {
    return {
      answer: isEn
        ? `I cannot verify this from the dataset: the active catalog (${objects.length} works) holds 0 Amazonian pieces with verifiable inventory, permanent URL, and open-access photograph.`
        : `No lo sé a partir de estos datos: el conjunto verificado actual (${objects.length} obras) contiene 0 obras de la Amazonía con inventario, enlace permanente e imagen abierta verificables.`,
      matchedObjects: [],
    };
  }

  const stopWords = new Set([
    'que', 'cual', 'cuales', 'hay', 'sobre', 'obras', 'obra', 'pieza', 'piezas',
    'del', 'de', 'la', 'el', 'los', 'las', 'en', 'un', 'una', 'con', 'por',
    'para', 'museo', 'cultura', 'fecha', 'material', 'tiene', 'tienen', 'donde',
    'cuando', 'como', 'son', 'esta', 'este', 'datos', 'muestra', 'ver', 'dime',
    'what', 'which', 'are', 'there', 'about', 'works', 'work', 'piece', 'pieces',
    'the', 'for', 'with', 'from', 'museum', 'culture', 'date', 'have', 'where',
    'when', 'how', 'data', 'show', 'tell', 'why', 'not',
  ]);
  const tokens = q
    .split(/[^a-z0-9.]+/)
    .filter((t) => t.length >= 2 && !stopWords.has(t));

  if (tokens.length === 0) {
    return {
      answer: isEn
        ? 'Not found in these verified records. Try asking about a culture (Valdivia, Maya, Chancay, Nasca, Mapuche), a museum (Rietberg, Cleveland, Birmingham, MCHAP), or a material (gold, textile, stone).'
        : 'No lo sé a partir de estos datos. Prueba preguntando por una cultura (Valdivia, Maya, Chancay, Nasca, Mapuche), un museo (Rietberg, Cleveland, Birmingham, MCHAP) o un material (oro, textil, piedra).',
      matchedObjects: [],
    };
  }

  const scored = objects
    .map((obj) => {
      const fields = normalizeText(
        `${obj.title_es} ${obj.title_original ?? ''} ${obj.culture} ${obj.place_of_origin} ${obj.region} ${obj.material} ${obj.museum.name} ${obj.inventory_number} ${obj.date_label} ${obj.era}`
      );
      let hits = 0;
      for (const token of tokens) {
        if (fields.includes(token)) hits += 1;
      }
      return { obj, hits };
    })
    .filter((entry) => entry.hits > 0)
    .sort((a, b) => b.hits - a.hits);

  if (scored.length === 0) {
    return {
      answer: isEn
        ? `Not found in these verified records. The guide only answers from the ${objects.length} loaded works (Museum Rietberg, Cleveland Museum of Art, Birmingham Museum of Art, and Museo Chileno de Arte Precolombino).`
        : `No lo sé a partir de estos datos. La guía solo responde con información verificada de las ${objects.length} obras cargadas (Museum Rietberg, Cleveland Museum of Art, Birmingham Museum of Art y Museo Chileno de Arte Precolombino).`,
      matchedObjects: [],
    };
  }

  const top = scored.slice(0, 4).map((s) => s.obj);
  const summaryLines = top.map((o) => {
    const labelTitle = isEn && o.title_original_lang === 'en' && o.title_original ? o.title_original : o.title_es;
    return `• ${labelTitle} (${o.culture}, ${o.date_label}) — ${o.material}; ${o.museum.name}, inv. ${o.inventory_number}.`;
  });
  const extraCount =
    scored.length > 4
      ? isEn
        ? `\n${scored.length - 4} additional matching works appear in the active catalog.`
        : `\nTambién coinciden otras ${scored.length - 4} obras en el archivo activo.`
      : '';

  return {
    answer: isEn
      ? `Found ${scored.length} verified ${scored.length === 1 ? 'piece' : 'pieces'} in the active dataset:\n${summaryLines.join('\n')}${extraCount}`
      : `Encontré ${scored.length} ${scored.length === 1 ? 'pieza verificada' : 'piezas verificadas'} en el conjunto actual:\n${summaryLines.join('\n')}${extraCount}`,
    matchedObjects: top,
  };
}
