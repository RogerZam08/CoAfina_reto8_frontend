import { useEffect, useRef } from 'react';
import { createFocusRecovery, definePrimitive } from '@ui-sdk/core';
import { createParts } from '@ui-sdk/react/primitive';
import { Search, X } from 'lucide-react';
import { cn } from '../../../lib/utils';
import { useLanguage } from '../../context/LanguageContext';
import { getCollectionCopy } from '../../../lib/copy-collection';

/**
 * Headless UI SDK search-field primitive built via definePrimitive +
 * createFocusRecovery so clearing the query always restores focus to the input.
 */
const searchFieldPrimitive = definePrimitive({
  name: 'amatohtli-search-field',
  state: () => ({ value: '' }),
  api: (context) => ({
    set: (value: string) => context.store.set({ value }),
    recovery: createFocusRecovery({ fallback: () => context.element('input') }),
  }),
  slots: (slot) => ({
    input: slot({
      attrs: (state) => ({
        value: state.value,
        type: 'search',
        autoComplete: 'off',
      }),
      on: {
        input: (event, { api }) => {
          api.set((event.target as HTMLInputElement).value);
        },
      },
    }),
    clear: slot({
      present: (state) => state.value !== '',
      attrs: () => ({
        type: 'button',
        'aria-label': 'Limpiar búsqueda',
      }),
      press: ({ api }) => {
        api.set('');
      },
      bind: (el, part) => part.api.recovery.bind(el, part),
    }),
  }),
});

const SearchParts = createParts(searchFieldPrimitive, {
  input: 'input',
  clear: 'button',
});

interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  inputId?: string;
  shortcutHint?: string;
  size?: 'md' | 'lg';
  className?: string;
  focusOnSlash?: boolean;
}

export function SearchField({
  value,
  onChange,
  onSubmit,
  placeholder,
  ariaLabel,
  inputId,
  shortcutHint = '/',
  size = 'md',
  className,
  focusOnSlash = false,
}: SearchFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { lang } = useLanguage();
  const copy = getCollectionCopy(lang).search;

  useEffect(() => {
    if (!focusOnSlash) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (event.key === '/' && !isEditable && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [focusOnSlash]);

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.(value);
      }}
      className={cn('w-full', className)}
    >
      <SearchParts.Root>
        <div
          className={cn(
            'relative flex items-center rounded-[10px] border border-[var(--color-border-strong)] bg-[var(--color-canvas-elevated)] shadow-xs transition-colors focus-within:border-[var(--color-primary)] focus-within:ring-2 focus-within:ring-[var(--color-primary)]/20',
            size === 'lg' ? 'h-14 pl-4 pr-3' : 'h-11 pl-3.5 pr-2.5'
          )}
        >
          <Search
            aria-hidden="true"
            className={cn(
              'shrink-0 text-[var(--color-muted)]',
              size === 'lg' ? 'h-5 w-5 mr-3' : 'h-4 w-4 mr-2.5'
            )}
          />
          <SearchParts.Input
            ref={inputRef}
            id={inputId}
            value={value}
            spellCheck={false}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
            placeholder={placeholder ?? copy.placeholder}
            aria-label={ariaLabel ?? copy.ariaLabel}
            className={cn(
              'min-w-0 flex-1 bg-transparent text-[var(--color-ink)] placeholder:text-[var(--color-muted)] focus:outline-none [&::-webkit-search-cancel-button]:hidden',
              size === 'lg' ? 'text-base' : 'text-sm'
            )}
          />
          {value ? (
            <button
              type="button"
              aria-label={copy.clear}
              onClick={() => {
                onChange('');
                inputRef.current?.focus();
              }}
              className="pressable ml-2 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] text-[var(--color-muted)] hover:bg-[var(--color-surface)] hover:text-[var(--color-ink)] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : shortcutHint ? (
            <kbd
              aria-hidden="true"
              className="ml-2 hidden sm:inline-flex h-6 min-w-6 items-center justify-center rounded-[5px] border border-[var(--color-border)] bg-[var(--color-surface)] px-1.5 font-mono text-xs text-[var(--color-muted)]"
            >
              {shortcutHint}
            </kbd>
          ) : null}
        </div>
      </SearchParts.Root>
    </form>
  );
}
