import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { isValidArtworkObject, type ArtworkObject } from '../../lib/schema';
import { readSavedIds, writeSavedIds } from '../../lib/storage';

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
  },
  title_es: 'Panel con mujer noble maya',
  title_original: 'Panel with Royal Woman',
  title_original_lang: 'en',
  culture: 'Maya',
  place_of_origin: 'Región del río Usumacinta, Guatemala o México',
  region: 'Mesoamérica',
  date_start: 750,
  date_end: 850,
  date_label: 'c. 795 d. C. (750–850)',
  era: 'Clásico tardío',
  object_type: 'Relieve en piedra',
  material: 'Piedra caliza tallada',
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
};

interface CollectionContextValue {
  objects: ArtworkObject[];
  loading: boolean;
  ensureLoaded: () => void;
  savedIds: Set<string>;
  toggleSave: (id: string) => void;
  isSaved: (id: string) => boolean;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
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


const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:3001').replace(/\/$/, '');
export function CollectionProvider({ children }: { children: React.ReactNode }) {
  const [objects, setObjects] = useState<ArtworkObject[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasRequestedLoad, setHasRequestedLoad] = useState(false);
  const [savedList, setSavedList] = useState<string[]>(() => readSavedIds());
  const [commandOpen, setCommandOpen] = useState(false);
  const [recentIds, setRecentIds] = useState<string[]>(() => readRecents());

  const ensureLoaded = useCallback(() => {
  if (hasRequestedLoad) return;
  setHasRequestedLoad(true);
  setLoading(true);

  const loadCurated = import('../../data/objects.json').then(
    (mod) => (mod.default ?? mod) as ArtworkObject[]
  );

  const loadApi = fetch(`${API_BASE}/api/artworks`)
    .then((res) => (res.ok ? res.json() : []))
    .then((data) =>
      Array.isArray(data) ? (data as ArtworkObject[]).filter(isValidArtworkObject) : []
    )
    .catch(() => [] as ArtworkObject[]);

  Promise.all([loadCurated, loadApi])
    .then(([curated, fromDb]) => {
      const seen = new Set(curated.map((item) => item.id));
      const merged = [...curated];
      for (const item of fromDb) {
        if (!seen.has(item.id)) {
          seen.add(item.id);
          merged.push(item);
        }
      }
      setObjects(merged);
    })
    .finally(() => {
      setLoading(false);
    });
}, [hasRequestedLoad]);
  // If the user opens the command palette, ensure collection data is loaded
  useEffect(() => {
    if (commandOpen && !hasRequestedLoad) {
      ensureLoaded();
    }
  }, [commandOpen, hasRequestedLoad, ensureLoaded]);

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
      ensureLoaded,
      savedIds,
      toggleSave,
      isSaved,
      commandOpen,
      setCommandOpen,
      recentIds,
      recordRecent,
    }),
    [
      objects,
      loading,
      ensureLoaded,
      savedIds,
      toggleSave,
      isSaved,
      commandOpen,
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
