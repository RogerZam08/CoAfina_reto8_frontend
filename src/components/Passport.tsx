import { useCollection } from '../context/CollectionContext';
import { useCallback, useEffect, useState } from 'react';
import { Check, Compass } from 'lucide-react';
import { ALL_REGIONS, type RegionName } from '../../lib/schema';
import { cn } from '../../lib/utils';
import { useLanguage } from '../context/LanguageContext';
import { translateRegionLabel } from '../../lib/i18n';
import { COPY_GAMES } from '../../lib/copy-games';

const PASSPORT_KEY = 'amatohtli_passport_v1';
const PASSPORT_EVENT = 'amatohtli:passport-change';

export interface PassportState {
  visitedRegions: RegionName[];
  viewedObjects: string[];
  lastStampedKey: string | null;
}

const EMPTY_PASSPORT: PassportState = {
  visitedRegions: [],
  viewedObjects: [],
  lastStampedKey: null,
};

function readPassport(): PassportState {
  if (typeof window === 'undefined') return EMPTY_PASSPORT;
  try {
    const raw = window.localStorage.getItem(PASSPORT_KEY);
    if (!raw) return EMPTY_PASSPORT;
    const parsed = JSON.parse(raw) as Partial<PassportState>;
    const visitedRegions = Array.isArray(parsed.visitedRegions)
      ? parsed.visitedRegions.filter((r): r is RegionName => ALL_REGIONS.includes(r as RegionName))
      : [];
    const viewedObjects = Array.isArray(parsed.viewedObjects)
      ? parsed.viewedObjects.filter((id): id is string => typeof id === 'string')
      : [];
    return {
      visitedRegions: [...new Set(visitedRegions)],
      viewedObjects: [...new Set(viewedObjects)],
      lastStampedKey: typeof parsed.lastStampedKey === 'string' ? parsed.lastStampedKey : null,
    };
  } catch {
    return EMPTY_PASSPORT;
  }
}

function writePassport(state: PassportState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PASSPORT_KEY, JSON.stringify(state));
    window.dispatchEvent(new CustomEvent(PASSPORT_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

export function stampRegion(region: RegionName): boolean {
  const current = readPassport();
  if (!ALL_REGIONS.includes(region) || current.visitedRegions.includes(region)) return false;
  const next: PassportState = {
    ...current,
    visitedRegions: [...current.visitedRegions, region],
    lastStampedKey: `region:${region}`,
  };
  writePassport(next);
  return true;
}

export function stampObject(objectId: string, region?: RegionName): boolean {
  const current = readPassport();
  const hasObj = current.viewedObjects.includes(objectId);
  const hasReg = !region || !ALL_REGIONS.includes(region) || current.visitedRegions.includes(region);
  if (hasObj && hasReg) return false;
  const next: PassportState = {
    visitedRegions: region && !hasReg ? [...current.visitedRegions, region] : current.visitedRegions,
    viewedObjects: hasObj ? current.viewedObjects : [...current.viewedObjects, objectId],
    lastStampedKey: !hasObj ? `object:${objectId}` : `region:${region}`,
  };
  writePassport(next);
  return true;
}

export function usePassport() {
  const { objects } = useCollection();
  const [state, setState] = useState<PassportState>(() => readPassport());

  useEffect(() => {
    const sync = () => setState(readPassport());
    window.addEventListener(PASSPORT_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(PASSPORT_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const recordRegion = useCallback((region: RegionName) => {
    stampRegion(region);
  }, []);

  const recordObject = useCallback((objectId: string, region?: RegionName) => {
    stampObject(objectId, region);
  }, []);

  return {
    ...state,
    recordRegion,
    recordObject,
    totalRegions: ALL_REGIONS.length,
    totalObjects: objects.length,
    allRegionsComplete: state.visitedRegions.length >= ALL_REGIONS.length,
  };
}

interface PassportProps {
  variant: 'collection' | 'detail';
  currentRegion?: RegionName;
  currentObjectId?: string;
  justStamped?: boolean;
  className?: string;
}

export function Passport({
  variant,
  currentRegion,
  currentObjectId,
  justStamped = false,
  className,
}: PassportProps) {
  const { visitedRegions, viewedObjects, totalRegions, totalObjects, allRegionsComplete, lastStampedKey } =
    usePassport();
  const { lang } = useLanguage();
  const t = COPY_GAMES[lang].passport;

  if (variant === 'detail' && currentRegion) {
    const objectNumber = currentObjectId
      ? Math.max(1, viewedObjects.indexOf(currentObjectId) + 1)
      : viewedObjects.length;
    const animateStamp =
      justStamped ||
      lastStampedKey === `object:${currentObjectId}` ||
      lastStampedKey === `region:${currentRegion}`;

    return (
      <div
        aria-label={t.detailAria}
        className={cn(
          'inline-flex flex-wrap items-center gap-3 rounded-[10px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] px-3.5 py-2 text-xs',
          className
        )}
      >
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-[4px] border-2 border-[var(--color-accent)] px-2 py-0.5 font-mono text-[10px] font-bold tracking-[0.14em] text-[var(--color-accent)] uppercase',
            animateStamp ? 'stamp-earned' : '-rotate-2'
          )}
        >
          {t.stamp}
        </span>
        <span className="font-medium text-[var(--color-ink)]">
          {currentRegion === 'Región por definir'
            ? t.visited
            : t.regionStamp(translateRegionLabel(currentRegion, lang))}
        </span>
        <span aria-hidden="true" className="text-[var(--color-border-strong)]">
          ·
        </span>
        <span className="tabular-nums text-[var(--color-muted)]">
          {t.objectProgress(Math.min(objectNumber || viewedObjects.length, totalObjects), totalObjects)}
        </span>
      </div>
    );
  }

  return (
    <aside
      aria-label={t.asideAria}
      className={cn(
        'rounded-[12px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] px-4 py-3.5 shadow-[var(--shadow-card)]',
        className
      )}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <Compass className="h-4 w-4 shrink-0 text-[var(--color-accent)]" aria-hidden="true" />
          <div className="text-xs sm:text-sm">
            <span className="font-semibold text-[var(--color-ink)]">{t.label}</span>
            <span className="tabular-nums text-[var(--color-ink-secondary)]">
              {t.progress(visitedRegions.length, totalRegions, viewedObjects.length, totalObjects)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" aria-label={t.regionalStampsAria}>
          {ALL_REGIONS.map((region) => {
            const stamped = visitedRegions.includes(region);
            const isRecent = lastStampedKey === `region:${region}`;
            return (
              <span
                key={region}
                className={cn(
                  'inline-flex items-center gap-1 rounded-[6px] border px-2 py-0.5 font-mono text-[11px] font-medium',
                  stamped
                    ? 'border-[var(--color-accent)]/60 bg-[var(--color-accent-soft)] text-[var(--color-accent)]'
                    : 'border-dashed border-[var(--color-border-strong)] text-[var(--color-muted)]',
                  stamped && isRecent && 'stamp-earned'
                )}
              >
                {stamped && <Check className="h-3 w-3 shrink-0" aria-hidden="true" />}
                <span>{translateRegionLabel(region, lang)}</span>
              </span>
            );
          })}
        </div>
      </div>

      {allRegionsComplete && (
        <p className="mt-2 border-t border-[var(--color-border)] pt-2 text-xs font-medium text-[var(--color-primary)]">
          {t.complete}
        </p>
      )}
    </aside>
  );
}
