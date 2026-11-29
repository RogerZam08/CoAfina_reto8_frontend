// Modo de sala (T-073): módulo ligero, sin React ni textos, para aplicarlo antes del primer
// pintado desde src/main.tsx sin arrastrar el selector a la entrada.
export type RoomModeId = 'dia' | 'noche' | 'jade' | 'terracota' | 'neutro' | 'archivo';

export const ROOM_MODES: readonly { id: RoomModeId; swatch: string }[] = [
  { id: 'dia', swatch: '#f7f6f2' },
  { id: 'noche', swatch: '#141413' },
  { id: 'jade', swatch: '#e0eae4' },
  { id: 'terracota', swatch: '#eadcd0' },
  { id: 'neutro', swatch: '#fafafa' },
  { id: 'archivo', swatch: '#e7decb' },
];

// T-073: v5 para que todo el mundo entre en Jade la primera vez (la v4 guardaba «dia» por defecto).
export const ROOM_MODE_KEY = 'amatohtli_room_mode_v5';
export const DEFAULT_ROOM_MODE: RoomModeId = 'jade';

/** Modo guardado o, si no hay uno válido, el modo inicial (Jade). */
export function readRoomMode(): RoomModeId {
  if (typeof window === 'undefined') return DEFAULT_ROOM_MODE;
  try {
    const stored = window.localStorage.getItem(ROOM_MODE_KEY) as RoomModeId | null;
    return stored && ROOM_MODES.some((m) => m.id === stored) ? stored : DEFAULT_ROOM_MODE;
  } catch {
    return DEFAULT_ROOM_MODE;
  }
}

export function applyRoomMode(mode: RoomModeId): void {
  if (typeof document === 'undefined') return;
  if (mode === 'dia') {
    document.documentElement.removeAttribute('data-room-mode');
  } else {
    document.documentElement.setAttribute('data-room-mode', mode);
  }
}

