import { Listbox, ListboxItem } from '@ui-sdk/react/listbox';
import { Check } from 'lucide-react';
import { cn } from '../../../lib/utils';
import { useLanguage } from '../../context/LanguageContext';
import { getCollectionCopy } from '../../../lib/copy-collection';

export interface FilterOption {
  value: string;
  label: string;
  count?: number;
}

interface FilterListboxProps {
  label: string;
  options: FilterOption[];
  value: string | null;
  onChange: (value: string | null) => void;
  allLabel?: string;
  className?: string;
}

/**
 * Accessible filter listbox powered by @ui-sdk/react/listbox with roving focus,
 * keyboard arrow navigation, typeahead, and full ARIA listbox semantics.
 */
export function FilterListbox({
  label,
  options,
  value,
  onChange,
  allLabel,
  className,
}: FilterListboxProps) {
  const { lang } = useLanguage();
  const resolvedAllLabel = allLabel ?? getCollectionCopy(lang).common.all;
  const currentValue = value ?? '__all__';

  return (
    <div className={cn('space-y-2', className)}>
      <p className="text-xs font-semibold text-[var(--color-muted)]">{label}</p>
      <Listbox
        aria-label={label}
        value={currentValue}
        onValueChange={(next) => {
          if (!next || next === '__all__') {
            onChange(null);
          } else {
            onChange(String(next));
          }
        }}
        className="flex flex-col gap-1 rounded-[10px] border border-[var(--color-border)] bg-[var(--color-canvas-elevated)] p-1.5"
      >
        <ListboxItem
          value="__all__"
          className={cn(
            'flex items-center justify-between gap-2 rounded-[6px] px-2.5 py-2 text-sm cursor-pointer outline-none transition-colors',
            currentValue === '__all__'
              ? 'bg-[var(--color-primary-soft)] font-medium text-[var(--color-primary)]'
              : 'text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface)]'
          )}
        >
          <span>{resolvedAllLabel}</span>
          {currentValue === '__all__' && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
        </ListboxItem>
        {options.map((opt) => {
          const selected = currentValue === opt.value;
          return (
            <ListboxItem
              key={opt.value}
              value={opt.value}
              className={cn(
                'flex items-center justify-between gap-2 rounded-[6px] px-2.5 py-2 text-sm cursor-pointer outline-none transition-colors',
                selected
                  ? 'bg-[var(--color-primary-soft)] font-medium text-[var(--color-primary)]'
                  : 'text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface)]'
              )}
            >
              <span className="min-w-0 flex-1">{opt.label}</span>
              <span className="flex items-center gap-1.5 shrink-0">
                {typeof opt.count === 'number' && (
                  <span className="tabular-nums text-xs text-[var(--color-muted)]">
                    {opt.count}
                  </span>
                )}
                {selected && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
              </span>
            </ListboxItem>
          );
        })}
      </Listbox>
    </div>
  );
}
