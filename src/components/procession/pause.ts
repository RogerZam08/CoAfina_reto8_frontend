import { useCallback, useSyncExternalStore } from 'react';

/**
 * T-061 · Pausa visible del desfile (WCAG 2.2.2), compartida por la portada y la franja del Inicio:
 * quien pausa en la portada entra al Inicio con las figuras quietas, en el mismo sitio (traspaso T-051).
 * Dura la sesión de la pestaña.
 */
const KEY = 'amatohtli-procession-paused';
const listeners = new Set<() => void>();
let memory = false;

function read(): boolean {
  try {
    return window.sessionStorage.getItem(KEY) === '1';
  } catch {
    return memory;
  }
}

export function setProcessionPaused(next: boolean): void {
  memory = next;
  try {
    if (next) window.sessionStorage.setItem(KEY, '1');
    else window.sessionStorage.removeItem(KEY);
  } catch {
    // Almacenamiento restringido: la pausa vale mientras la página siga abierta.
  }
  for (const l of listeners) l();
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useProcessionPause(): [boolean, (next: boolean) => void] {
  const paused = useSyncExternalStore(subscribe, read, () => false);
  const set = useCallback((next: boolean) => setProcessionPaused(next), []);
  return [paused, set];
}
