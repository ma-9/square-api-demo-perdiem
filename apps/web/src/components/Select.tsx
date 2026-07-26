import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { CheckIcon } from './icons';

export interface SelectOption {
  value: string;
  /** Primary text shown in the menu (and the default trigger content). */
  label: string;
  /** Optional secondary line shown under the label in the menu. */
  hint?: string;
}

interface SelectProps {
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  /** Accessible name for the control. */
  label: string;
  disabled?: boolean;
  /** Extra classes for the trigger button (shape, width, padding). */
  triggerClassName?: string;
  /** Extra classes for the popup menu (width, alignment). */
  menuClassName?: string;
  /** Custom trigger content; defaults to the selected option's label. */
  renderTrigger?: (selected: SelectOption | undefined, open: boolean) => ReactNode;
}

const TRIGGER_BASE =
  'group relative inline-flex cursor-pointer items-center gap-2 border border-line bg-surface-2 text-ink transition-[border-color,box-shadow] duration-150 hover:border-brand focus-visible:outline-none focus-visible:border-brand focus-visible:shadow-[0_0_0_3px_var(--brand-soft)] disabled:cursor-not-allowed disabled:opacity-60';

const MENU_BASE =
  'absolute left-0 top-[calc(100%+6px)] z-50 max-h-64 min-w-full overflow-y-auto rounded-field border border-line bg-surface p-1.5 shadow-lg animate-fadeUp [--animate-duration:140ms]';

/**
 * A custom, theme-aware select. A native `<select>` renders its option list via
 * the OS, so it ignores our dark-mode tokens and looks out of place — this
 * replaces the popup with a fully styled listbox while keeping keyboard support
 * (arrows, Home/End, type-ahead, Enter/Escape) and screen-reader semantics.
 */
export function Select({
  options,
  value,
  onChange,
  label,
  disabled = false,
  triggerClassName = '',
  menuClassName = '',
  renderTrigger,
}: SelectProps) {
  const listboxId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const typeahead = useRef({ query: '', at: 0 });

  const selectedIndex = options.findIndex((option) => option.value === value);
  const selected = selectedIndex >= 0 ? options[selectedIndex] : undefined;

  // When opening, start the active highlight on the current selection.
  useLayoutEffect(() => {
    if (open) {
      setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
      listRef.current?.focus();
    }
  }, [open, selectedIndex]);

  // Keep the active option scrolled into view.
  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [open, activeIndex]);

  // Close on outside click.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const close = (returnFocus = true) => {
    setOpen(false);
    if (returnFocus) rootRef.current?.querySelector('button')?.focus();
  };

  const commit = (index: number) => {
    const option = options[index];
    if (option) onChange(option.value);
    close();
  };

  const moveActive = (delta: number) => {
    setActiveIndex((current) => {
      const next = current + delta;
      if (next < 0) return 0;
      if (next > options.length - 1) return options.length - 1;
      return next;
    });
  };

  const onListKeyDown = (event: React.KeyboardEvent) => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        moveActive(1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        moveActive(-1);
        break;
      case 'Home':
        event.preventDefault();
        setActiveIndex(0);
        break;
      case 'End':
        event.preventDefault();
        setActiveIndex(options.length - 1);
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        commit(activeIndex);
        break;
      case 'Escape':
        event.preventDefault();
        close();
        break;
      case 'Tab':
        close(false);
        break;
      default: {
        // Type-ahead: jump to the next option starting with the typed letters.
        if (event.key.length !== 1) return;
        const now = event.timeStamp;
        const store = typeahead.current;
        store.query = now - store.at > 600 ? event.key : store.query + event.key;
        store.at = now;
        const match = options.findIndex((option) =>
          option.label.toLowerCase().startsWith(store.query.toLowerCase()),
        );
        if (match >= 0) setActiveIndex(match);
      }
    }
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => {
          if (!open && (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault();
            setOpen(true);
          }
        }}
        className={`${TRIGGER_BASE} ${triggerClassName}`}
      >
        {renderTrigger ? renderTrigger(selected, open) : selected?.label}
      </button>

      {open && (
        <ul
          ref={listRef}
          id={listboxId}
          role="listbox"
          tabIndex={-1}
          aria-label={label}
          aria-activedescendant={`${listboxId}-${activeIndex}`}
          onKeyDown={onListKeyDown}
          className={`${MENU_BASE} ${menuClassName} focus:outline-none`}
        >
          {options.map((option, index) => {
            const isSelected = option.value === value;
            const isActive = index === activeIndex;
            return (
              <li
                key={option.value}
                id={`${listboxId}-${index}`}
                role="option"
                aria-selected={isSelected}
                data-active={isActive}
                onClick={() => commit(index)}
                onMouseEnter={() => setActiveIndex(index)}
                className={`flex cursor-pointer items-center gap-2 rounded-chip px-3 py-2 text-[0.9rem] transition-colors duration-100 ${
                  isActive ? 'bg-surface-2' : ''
                } ${isSelected ? 'font-semibold text-brand' : 'text-ink'}`}
              >
                <span className="flex min-w-0 flex-col">
                  <span className="truncate">{option.label}</span>
                  {option.hint && <span className="truncate text-[0.75rem] font-normal text-muted">{option.hint}</span>}
                </span>
                {isSelected && <CheckIcon className="ml-auto shrink-0 text-brand" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
