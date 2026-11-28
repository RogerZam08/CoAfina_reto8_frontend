/**
 * Pure map wheel zoom helper (v5 Fix 4).
 * Ensures deterministic zoom clamping and step behaviour for unit testing
 * and native non-passive wheel listeners.
 */
export const MAP_ZOOM_MIN = 1;
export const MAP_ZOOM_MAX = 2.6;
export const MAP_WHEEL_STEP = 0.2;

export function computeWheelZoom(
  currentZoom: number,
  deltaY: number,
  min = MAP_ZOOM_MIN,
  max = MAP_ZOOM_MAX,
  step = MAP_WHEEL_STEP
): number {
  if (deltaY === 0) return currentZoom;
  const delta = deltaY < 0 ? step : -step;
  const next = Math.round((currentZoom + delta) * 100) / 100;
  return Math.min(max, Math.max(min, next));
}
