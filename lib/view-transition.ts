export type NavigationDirection = 'forward' | 'back';

export interface RouteTransitionIntent {
  direction: NavigationDirection;
  sourceArtworkId?: string;
  sourceRect?: { top: number; left: number; width: number; height: number };
}

let lastIntent: RouteTransitionIntent = { direction: 'forward' };

export function setRouteTransitionIntent(intent: RouteTransitionIntent): void {
  lastIntent = intent;
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.navDir = intent.direction;
  }
}

/**
 * One-shot intent consumer (v6 Fix 2):
 * Reads the pending navigation intent and immediately resets `lastIntent`
 * to `{ direction: 'forward' }` so a single back navigation never poisons
 * subsequent fresh navigations.
 */
export function consumeRouteTransitionIntent(): RouteTransitionIntent {
  const current = lastIntent;
  lastIntent = { direction: 'forward' };
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.navDir = 'forward';
  }
  return current;
}

/**
 * Directional route navigation helper.
 * Always passes explicit direction ('forward' | 'back') so the Polpharma sheet
 * transition (and native fallback) knows which way the sheets travel.
 */
export function runViewTransition(
  update: () => void,
  direction: NavigationDirection = 'forward',
  extra?: Omit<RouteTransitionIntent, 'direction'>
): void {
  setRouteTransitionIntent({ direction, ...extra });
  update();
}
