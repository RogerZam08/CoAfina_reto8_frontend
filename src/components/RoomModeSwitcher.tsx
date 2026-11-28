import { useEffect, useState } from 'react';
import { cn } from '../../lib/utils';

export type RoomModeId = 'dia' | 'noche' | 'jade' | 'terracota' | 'neutro' | 'archivo';

const ROOM_MODES: readonly { id: RoomModeId; label: string; swatch: string }[] = [
  { id: 'dia', label: 'Día', swatch: '#f7f6f2' },
  { id: 'noche', label: 'Noche', swatch: '#141413' },
  { id: 'jade', label: 'Jade', swatch: '#e0eae4' },
  { id: 'terracota', label: 'Terracota', swatch: '#eadcd0' },
  { id: 'neutro', label: 'Neutro', swatch: '#fafafa' },
  { id: 'archivo', label: 'Archivo', swatch: '#e7decb' },
];

const ROOM_MODE_KEY = 'amatohtli_room_mode_v4';

export function applyRoomMode(mode: RoomModeId): void {
  if (typeof document === 'undefined') return;
  if (mode === 'dia') {
    document.documentElement.removeAttribute('data-room-mode');
  } else {
    document.documentElement.setAttribute('data-room-mode', mode);
  }
}

export function RoomModeSwitcher({ compact = false }: { compact?: boolean }) {
  const [mode, setMode] = useState<RoomModeId>(() => {
    if (typeof window === 'undefined') return 'dia';
    const stored = window.localStorage.getItem(ROOM_MODE_KEY) as RoomModeId | null;
    return stored && ROOM_MODES.some((m) => m.id === stored) ? stored : 'dia';
  });

  useEffect(() => {
    applyRoomMode(mode);
    try {
      window.localStorage.setItem(ROOM_MODE_KEY, mode);
    } catch {
      // Ignore storage errors
    }
  }, [mode]);

  return (
    <div
      role="group"
      aria-label="Modo de sala"
      className={cn(
        'flex flex-wrap items-center gap-1.5',
        compact && 'gap-1'
      )}
    >
      <span className="font-mono-label text-[10px] text-[var(--color-muted)] mr-1">
        Modo de sala:
      </span>
      {ROOM_MODES.map((m) => {
        const active = mode === m.id;
        return (
          <button
            key={m.id}
            type="button"
            onClick={() => setMode(m.id)}
            aria-pressed={active}
            className={cn(
              'pressable inline-flex items-center gap-1.5 rounded-[6px] border px-2 py-1 font-mono text-[11px] cursor-pointer',
              active
                ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-canvas)]'
                : 'border-[var(--color-border)] bg-[var(--color-canvas-elevated)] text-[var(--color-ink-secondary)] hover:border-[var(--color-border-strong)]'
            )}
          >
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-full border border-black/25"
              style={{ backgroundColor: m.swatch }}
            />
            <span>{m.label}</span>
          </button>
        );
      })}
    </div>
  );
}
