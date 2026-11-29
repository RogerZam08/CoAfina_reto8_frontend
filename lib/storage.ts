const SAVED_KEY = 'amatohtli_saved_v1';
const DOOR_ENTERED_KEY = 'amatohtli_door_entered_v1';

export function readSavedIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function writeSavedIds(ids: readonly string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SAVED_KEY, JSON.stringify([...new Set(ids)]));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

export function markDoorEntered(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(DOOR_ENTERED_KEY, '1');
  } catch {
    // Ignore storage quota errors
  }
}
