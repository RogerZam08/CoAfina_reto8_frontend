import { isMacroRegion, type ArtworkObject, type RegionName } from './schema';

export interface ResolveJourneyTargetInput {
  explicit?: ArtworkObject | null;
  selectedPinId?: string | null;
  selectedRegion?: RegionName | null;
  objects: readonly ArtworkObject[];
}

/**
 * Deterministic journey target resolution for MapPage "Ver el viaje" (v6 Fix 1).
 *
 * Strictly resolves in this exact precedence order — never returning a stale
 * previously played artwork:
 *   1. Explicit artwork argument (when user launches a specific object's journey)
 *   2. Currently selected pin (`selectedPinId`)
 *   3. First verified object inside `selectedRegion` (skipping empty Amazonía)
 *   4. Default featured anchor (`rietberg-2025-614`, Valdivia) or first macro-region object
 */
export function resolveActiveJourneyTarget({
  explicit,
  selectedPinId,
  selectedRegion,
  objects,
}: ResolveJourneyTargetInput): ArtworkObject | null {
  if (explicit) return explicit;

  if (selectedPinId) {
    const pinMatch = objects.find((o) => o.id === selectedPinId);
    if (pinMatch) return pinMatch;
  }

  if (selectedRegion && selectedRegion !== 'Amazonía') {
    const regionMatch = objects.find((o) => o.region === selectedRegion);
    if (regionMatch) return regionMatch;
  }

  return (
    objects.find((o) => o.id === 'rietberg-2025-614') ??
    objects.find((o) => isMacroRegion(o.region)) ??
    objects[0] ??
    null
  );
}
