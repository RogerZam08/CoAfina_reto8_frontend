import { useEffect, useState } from 'react';
import { cn } from '../../lib/utils';
import { lookingCopy } from '../../lib/copy-looking';
import { useLanguage } from '../context/LanguageContext';

import {
  applyRoomMode,
  DEFAULT_ROOM_MODE,
  readRoomMode,
  ROOM_MODE_KEY,
  ROOM_MODES,
  type RoomModeId,
} from '../../lib/room-mode';

export { applyRoomMode, DEFAULT_ROOM_MODE, readRoomMode, type RoomModeId };

export function RoomModeSwitcher({ compact = false }: { compact?: boolean }) {
  const { lang } = useLanguage();
  const copy = lookingCopy(lang).roomMode;
  const [mode, setMode] = useState<RoomModeId>(readRoomMode);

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
      aria-label={copy.groupAria}
      className={cn(
        'flex flex-wrap items-center gap-1.5',
        compact && 'gap-1'
      )}
    >
      <span className="font-mono-label text-[10px] text-[var(--color-muted)] mr-1">
        {copy.prefix}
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
            <span>{copy.labels[m.id]}</span>
          </button>
        );
      })}
    </div>
  );
}
