import { useSyncExternalStore } from 'react';

const NARROW = '(max-width: 700px)';
function subscribeNarrow(cb: () => void) {
  const mq = window.matchMedia(NARROW);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
}
const isNarrow = () => window.matchMedia(NARROW).matches;

export function useCompactAtlas() {
  return useSyncExternalStore(subscribeNarrow, isNarrow, () => false);
}
