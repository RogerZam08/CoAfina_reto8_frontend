/**
 * Wait-for-signal bus for `amatohtli:doorOpened` (v5 Fix 3 & Fix 9).
 *
 * When the visitor enters via DoorPage, `dispatchDoorOpened` fires `amatohtli:doorOpened`
 * on `window` and records the opened timestamp in sessionStorage. HomePage's title sequence
 * and CollectionPage's diamond-gather listen for `amatohtli:doorOpened` and never start
 * while a door session is still closed/in-progress. Direct deep links (where the visitor
 * landed directly on /home or /collection without mounting a closed Door) proceed cleanly.
 */

export const DOOR_OPENED_EVENT = 'amatohtli:doorOpened';

const DOOR_STATE_KEY = 'amatohtli:v5:doorState';

export interface DoorOpenedDetail {
  source: 'drag' | 'button' | 'skip' | 'autostart' | 'route-card';
  timestamp: number;
}

export function markDoorActiveClosed(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(DOOR_STATE_KEY, 'closed');
  } catch {
    // ignore storage errors
  }
}

export function dispatchDoorOpened(
  source: DoorOpenedDetail['source'] = 'drag'
): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(DOOR_STATE_KEY, 'opened');
  } catch {
    // ignore storage errors
  }
  window.dispatchEvent(
    new CustomEvent<DoorOpenedDetail>(DOOR_OPENED_EVENT, {
      detail: { source, timestamp: Date.now() },
    })
  );
}

/**
 * Returns true if the door is currently closed in this session and callers should
 * wait for `amatohtli:doorOpened` before firing entry animations.
 */
export function shouldWaitForDoorSignal(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(DOOR_STATE_KEY) === 'closed';
  } catch {
    return false;
  }
}
