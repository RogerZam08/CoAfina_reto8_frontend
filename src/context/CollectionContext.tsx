import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildLocalReadinessReport,
  fetchArtworks,
  fetchHealth,
  fetchReadiness,
  type HealthResponse,
  type ReadinessResponse,
} from '../../lib/api';
import {
  isValidArtworkObject,
  normalizeArtworkObject,
  type ArtworkObject,
} from '../../lib/schema';
import type { AppLang } from '../../lib/i18n';
import { readSavedIds, writeSavedIds } from '../../lib/storage';
import { useLanguage } from './LanguageContext';

/**
 * Tiny static hero record so Home renders its featured artwork immediately on
 * first paint without blocking on the full collection JSON chunk.
 */
export const FEATURED_HERO_STATIC: ArtworkObject = {
  id: 'cleveland-1962-32',
  museum: {
    id: 'cleveland',
    name: 'Cleveland Museum of Art',
    country: 'Estados Unidos',
    city: 'Cleveland, EE. UU.',
  },
  title_es: 'Panel con mujer noble maya',
  title: 'Panel con mujer noble maya',
  title_original: 'Panel with Royal Woman',
  title_original_lang: 'en',
  culture: 'Maya',
  place_of_origin: 'Región del río Usumacinta, Guatemala o México',
  region: 'Mesoamérica',
  date_start: 750,
  date_end: 850,
  date_label: 'c. 795 d. C. (750–850)',
  date_display: 'c. 795 d. C. (750–850)',
  era: 'Clásico tardío',
  object_type: 'Relieve en piedra',
  material: 'Piedra caliza tallada',
  material_technique: 'Piedra caliza tallada',
  dimensions: '60,4 × 69,8 cm',
  inventory_number: '1962.32',
  source_url: 'https://clevelandart.org/art/1962.32',
  wikidata_qid: null,
  commons_url: 'https://commons.wikimedia.org/wiki/File:Clevelandart_1962.32.jpg',
  image_thumb_400:
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/19/Clevelandart_1962.32.jpg/500px-Clevelandart_1962.32.jpg',
  image_full:
    'https://upload.wikimedia.org/wikipedia/commons/1/19/Clevelandart_1962.32.jpg',
  image_fallback: 'https://openaccess-cdn.clevelandart.org/1962.32/1962.32_web.jpg',
  dominant_tone: '#b5a792',
  license: 'CC0',
  credits: 'Adquisición del fondo J. H. Wade, Cleveland Museum of Art',
  description_es:
    'Relieve en piedra caliza de la cuenca del río Usumacinta que representa a una mujer noble maya con tocado ceremonial y huipil finamente labrado.',
  featured: true,
  ingestion_channel: 'catalog_api',
  theme_slug: 'arte-precolombino',
  completeness_score: 80,
};

export type DataSourceStatus = 'curated-offline' | 'syncing' | 'live';

interface CollectionContextValue {
  objects: ArtworkObject[];
  loading: boolean;
  isSyncing: boolean;
  dataSource: DataSourceStatus;
  health: HealthResponse | null;
  readinessData: ReadinessResponse | null;
  apiError: string | null;
  ensureLoaded: () => void;
  retrySync: () => void;
  savedIds: Set<string>;
  toggleSave: (id: string) => void;
  isSaved: (id: string) => boolean;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  guideOpen: boolean;
  setGuideOpen: (open: boolean) => void;
  recentIds: string[];
  recordRecent: (id: string) => void;
}

const CollectionContext = createContext<CollectionContextValue | null>(null);

const RECENTS_KEY = 'amatohtli_recents_v1';

function readRecents(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.sessionStorage.getItem(RECENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function mergeCuratedAndLiveObjects(
  curated: readonly ArtworkObject[],
  fromDb: readonly ArtworkObject[],
  activeLang: AppLang = 'es'
): ArtworkObject[] {
  const dbById = new Map(fromDb.map((item) => [item.id, item]));
  const seen = new Set<string>();
  const merged: ArtworkObject[] = [];

  for (const item of curated) {
    seen.add(item.id);
    const liveMatch = dbById.get(item.id);
    if (liveMatch) {
      const useLiveTranslated = activeLang === 'en';
      merged.push({
        ...item,
        title_es: liveMatch.title_es || item.title_es,
        title: liveMatch.title || item.title,
        description_es: liveMatch.description_es ?? item.description_es,
        culture: useLiveTranslated && liveMatch.culture ? liveMatch.culture : item.culture,
        place_of_origin:
          useLiveTranslated && liveMatch.place_of_origin
            ? liveMatch.place_of_origin
            : item.place_of_origin,
        material: useLiveTranslated && liveMatch.material ? liveMatch.material : item.material,
        material_technique:
          useLiveTranslated && liveMatch.material_technique
            ? liveMatch.material_technique
            : item.material_technique,
        object_type:
          useLiveTranslated && liveMatch.object_type ? liveMatch.object_type : item.object_type,
        era: useLiveTranslated && liveMatch.era ? liveMatch.era : item.era,
        date_label: useLiveTranslated && liveMatch.date_label ? liveMatch.date_label : item.date_label,
        date_display:
          useLiveTranslated && liveMatch.date_display ? liveMatch.date_display : item.date_display,
        coordinates: item.coordinates ?? liveMatch.coordinates ?? null,
        completeness_score: liveMatch.completeness_score ?? item.completeness_score,
        metadata_gaps: liveMatch.metadata_gaps ?? item.metadata_gaps,
        ingestion_channel: liveMatch.ingestion_channel ?? item.ingestion_channel,
      });
    } else {
      merged.push(item);
    }
  }

  for (const item of fromDb) {
    if (!seen.has(item.id) && isValidArtworkObject(item)) {
      seen.add(item.id);
      merged.push(item);
    }
  }

  return merged;
}

export function CollectionProvider({ children }: { children: React.ReactNode }) {
  const { lang } = useLanguage();
  const prevLangRef = useRef<AppLang>(lang);
  const [objects, setObjects] = useState<ArtworkObject[]>([]);
  const [loading, setLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [dataSource, setDataSource] = useState<DataSourceStatus>('curated-offline');
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [readinessData, setReadinessData] = useState<ReadinessResponse | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [hasRequestedLoad, setHasRequestedLoad] = useState(false);
  const [savedList, setSavedList] = useState<string[]>(() => readSavedIds());
  const [commandOpen, setCommandOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [recentIds, setRecentIds] = useState<string[]>(() => readRecents());
  const syncSeqRef = useRef(0);
  const syncAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      syncAbortRef.current?.abort();
    };
  }, []);

  const syncWithBackend = useCallback(
    async (baseCurated: readonly ArtworkObject[], activeLang: AppLang) => {
      const seq = ++syncSeqRef.current;
      syncAbortRef.current?.abort();
      const controller = new AbortController();
      syncAbortRef.current = controller;

      setIsSyncing(true);
      setDataSource((prev) => (prev === 'live' ? 'live' : 'syncing'));
      setApiError(null);

      try {
        const [artResult, healthRes] = await Promise.all([
          fetchArtworks({ lang: activeLang }, 6000, controller.signal),
          fetchHealth(5000, controller.signal),
        ]);
        if (seq !== syncSeqRef.current || controller.signal.aborted) return;

        if (healthRes) {
          setHealth(healthRes);
        }

        if (artResult.source === 'live' && artResult.items.length > 0) {
          const merged = mergeCuratedAndLiveObjects(baseCurated, artResult.items, activeLang);
          setObjects(merged);
          setDataSource('live');
          const readiness = await fetchReadiness(merged, 6000, controller.signal);
          if (seq !== syncSeqRef.current || controller.signal.aborted) return;
          setReadinessData(readiness);
        } else {
          setDataSource('curated-offline');
          setApiError('Modo respaldo local activo (backend no disponible)');
          const readiness = buildLocalReadinessReport(baseCurated);
          setReadinessData(readiness);
        }
      } catch {
        if (seq !== syncSeqRef.current || controller.signal.aborted) return;
        setDataSource('curated-offline');
        setApiError('Modo respaldo local activo (backend no disponible)');
        setReadinessData(buildLocalReadinessReport(baseCurated));
      } finally {
        if (seq === syncSeqRef.current) {
          setIsSyncing(false);
        }
      }
    },
    []
  );

  const loadCuratedObjects = useCallback(async (): Promise<ArtworkObject[]> => {
    const mod = await import('../../data/objects.json');
    const rawList = (mod.default ?? mod) as unknown[];
    return rawList
      .map((item) => normalizeArtworkObject(item))
      .filter((item): item is ArtworkObject => item !== null && isValidArtworkObject(item));
  }, []);

  const ensureLoaded = useCallback(() => {
    if (hasRequestedLoad) return;
    setHasRequestedLoad(true);
    setLoading(true);

    // Offline-first: render local curated catalog immediately, then merge live API in background
    loadCuratedObjects()
      .then((curated) => {
        setObjects(curated);
        setReadinessData(buildLocalReadinessReport(curated));
        setLoading(false);
        void syncWithBackend(curated, lang);
      })
      .catch(() => {
        setObjects([FEATURED_HERO_STATIC]);
        setReadinessData(buildLocalReadinessReport([FEATURED_HERO_STATIC]));
        setLoading(false);
      });
  }, [hasRequestedLoad, lang, loadCuratedObjects, syncWithBackend]);

  const retrySync = useCallback(() => {
    loadCuratedObjects()
      .then((curated) => {
        if (objects.length === 0) {
          setObjects(curated);
        }
        void syncWithBackend(curated, lang);
      })
      .catch(() => undefined);
  }, [lang, loadCuratedObjects, objects.length, syncWithBackend]);

  // Re-sync live catalog with ?lang= when user switches interface language after loading
  useEffect(() => {
    if (!hasRequestedLoad || prevLangRef.current === lang) {
      prevLangRef.current = lang;
      return;
    }
    prevLangRef.current = lang;
    void loadCuratedObjects()
      .then((curated) => syncWithBackend(curated, lang))
      .catch(() => undefined);
  }, [lang, hasRequestedLoad, loadCuratedObjects, syncWithBackend]);

  // If the user opens the command palette or AI guide, ensure collection data is loaded
  useEffect(() => {
    if ((commandOpen || guideOpen) && !hasRequestedLoad) {
      ensureLoaded();
    }
  }, [commandOpen, guideOpen, hasRequestedLoad, ensureLoaded]);

  const savedIds = useMemo(() => new Set(savedList), [savedList]);

  const toggleSave = useCallback((id: string) => {
    setSavedList((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((item) => item !== id) : [id, ...prev];
      writeSavedIds(next);
      return next;
    });
  }, []);

  const isSaved = useCallback((id: string) => savedIds.has(id), [savedIds]);

  const recordRecent = useCallback((id: string) => {
    setRecentIds((prev) => {
      const next = [id, ...prev.filter((item) => item !== id)].slice(0, 5);
      try {
        window.sessionStorage.setItem(RECENTS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const value = useMemo<CollectionContextValue>(
    () => ({
      objects,
      loading,
      isSyncing,
      dataSource,
      health,
      readinessData,
      apiError,
      ensureLoaded,
      retrySync,
      savedIds,
      toggleSave,
      isSaved,
      commandOpen,
      setCommandOpen,
      guideOpen,
      setGuideOpen,
      recentIds,
      recordRecent,
    }),
    [
      objects,
      loading,
      isSyncing,
      dataSource,
      health,
      readinessData,
      apiError,
      ensureLoaded,
      retrySync,
      savedIds,
      toggleSave,
      isSaved,
      commandOpen,
      setCommandOpen,
      guideOpen,
      setGuideOpen,
      recentIds,
      recordRecent,
    ]
  );

  return <CollectionContext.Provider value={value}>{children}</CollectionContext.Provider>;
}

export function useCollection(): CollectionContextValue {
  const ctx = useContext(CollectionContext);
  if (!ctx) {
    throw new Error('useCollection must be used within CollectionProvider');
  }
  return ctx;
}
