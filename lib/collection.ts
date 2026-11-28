import { classifyEra } from './dates';
import type {
  ArtworkObject,
  CollectionFilters,
  EraBucketId,
  MuseumId,
  RegionName,
} from './schema';
import { ALL_REGIONS } from './schema';

export const PAGE_SIZE = 20;

export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function getMaterialCategory(material: string): string {
  const m = normalizeText(material);
  if (m.includes('arcilla') || m.includes('ceramica') || m.includes('barro')) {
    return 'Cerámica y arcilla';
  }
  if (m.includes('fibra') || m.includes('textil') || m.includes('tejido')) {
    return 'Textil';
  }
  if (m.includes('oro')) {
    return 'Oro y metalurgia';
  }
  if (m.includes('piedra') || m.includes('caliza')) {
    return 'Piedra';
  }
  if (m.includes('hueso')) {
    return 'Hueso tallado';
  }
  return 'Otros materiales';
}

export interface CollectionFacets {
  cultures: { value: string; count: number }[];
  materials: { value: string; count: number }[];
  museums: { id: MuseumId; name: string; count: number }[];
  regions: { value: RegionName; count: number }[];
  eras: { id: EraBucketId; count: number }[];
}

export function extractFacets(objects: readonly ArtworkObject[]): CollectionFacets {
  const cultureCounts = new Map<string, number>();
  const materialCounts = new Map<string, number>();
  const museumMap = new Map<MuseumId, { name: string; count: number }>();
  const regionCounts = new Map<RegionName, number>();
  const eraCounts = new Map<EraBucketId, number>();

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

    regionCounts.set(obj.region, (regionCounts.get(obj.region) ?? 0) + 1);
    const eraId = classifyEra(obj);
    eraCounts.set(eraId, (eraCounts.get(eraId) ?? 0) + 1);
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
    regions: ALL_REGIONS.map((value) => ({
      value,
      count: regionCounts.get(value) ?? 0,
    })),
    eras: [...eraCounts.entries()].map(([id, count]) => ({ id, count })),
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
    if (filters.onlyWithPhoto && !obj.image_thumb_400) {
      return false;
    }
    if (q) {
      const haystack = normalizeText(
        [
          obj.title_es,
          obj.title_original,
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
 * Deterministic collection guide that answers strictly from objects.json.
 * Refuses to invent facts and replies honestly when data is absent.
 */
export function answerFromCollectionData(
  question: string,
  objects: readonly ArtworkObject[]
): GuideReply {
  const q = normalizeText(question);
  if (!q) {
    return {
      answer: 'Escribe una cultura, museo, material o número de inventario para consultar los datos verificados de la muestra.',
      matchedObjects: [],
    };
  }

  // Explicit check for excluded Kuba cup or unsupported topics
  if (q.includes('kuba') || q.includes('2025.336') || q.includes('congo')) {
    return {
      answer: 'La copa Kuba (Inv. 2025.336, República Democrática del Congo) fue excluida de esta muestra porque no es patrimonio precolombino americano. El detalle aparece documentado en data/NOTES.md.',
      matchedObjects: [],
    };
  }

  if (q.includes('amazon')) {
    return {
      answer: 'No lo sé a partir de estos datos: la muestra verificada actual contiene 0 obras de la Amazonía porque no se encontró una pieza amazónica con inventario, enlace permanente e imagen CC0 verificables en ambos museos.',
      matchedObjects: [],
    };
  }

  // Match by inventory number, culture, museum, region, material, or title tokens
  const stopWords = new Set([
    'que', 'cual', 'cuales', 'hay', 'sobre', 'obras', 'obra', 'pieza', 'piezas',
    'del', 'de', 'la', 'el', 'los', 'las', 'en', 'un', 'una', 'con', 'por',
    'para', 'museo', 'cultura', 'fecha', 'material', 'tiene', 'tienen', 'donde',
    'cuando', 'como', 'son', 'esta', 'este', 'datos', 'muestra', 'ver', 'dime',
  ]);
  const tokens = q
    .split(/[^a-z0-9.]+/)
    .filter((t) => t.length >= 2 && !stopWords.has(t));

  if (tokens.length === 0) {
    return {
      answer: 'No lo sé a partir de estos datos. Prueba preguntando por una cultura (por ejemplo, Valdivia, Maya, Chancay, Nasca, Taíno), un museo (Rietberg o Cleveland) o un material (oro, textil, piedra).',
      matchedObjects: [],
    };
  }

  const scored = objects
    .map((obj) => {
      const fields = normalizeText(
        `${obj.title_es} ${obj.title_original} ${obj.culture} ${obj.place_of_origin} ${obj.region} ${obj.material} ${obj.museum.name} ${obj.inventory_number} ${obj.date_label} ${obj.era}`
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
      answer: 'No lo sé a partir de estos datos. La guía solo responde con información verificada de las 19 piezas de Museum Rietberg y Cleveland Museum of Art incluidas en esta demo.',
      matchedObjects: [],
    };
  }

  const top = scored.slice(0, 4).map((s) => s.obj);
  const summaryLines = top.map(
    (o) => `• ${o.title_es} (${o.culture}, ${o.date_label}) — ${o.material}; ${o.museum.name}, inv. ${o.inventory_number}.`
  );
  const extraCount = scored.length > 4 ? `\nTambién coinciden otras ${scored.length - 4} obras en la colección.` : '';

  return {
    answer: `Encontré ${scored.length} ${scored.length === 1 ? 'pieza verificada' : 'piezas verificadas'} en el conjunto actual:\n${summaryLines.join('\n')}${extraCount}`,
    matchedObjects: top,
  };
}
