import type { Location } from '@perdiem/shared';
import { ChevronDownIcon, PinIcon } from './icons';
import { Select } from './Select';

interface LocationSelectorProps {
  locations: Location[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  disabled?: boolean;
}

/**
 * A branded location switcher. Uses the shared custom `Select` so the popup
 * matches our theme (a native `<select>` menu is OS-drawn and ignores dark
 * mode), while the trigger keeps the "Ordering from" pill chrome.
 */
export function LocationSelector({ locations, selectedId, onSelect, disabled = false }: LocationSelectorProps) {
  return (
    <Select
      options={locations.map((location) => ({
        value: location.id,
        label: location.name,
        hint: location.address ?? undefined,
      }))}
      value={selectedId ?? ''}
      onChange={onSelect}
      label="Choose a location"
      disabled={disabled || locations.length === 0}
      triggerClassName="max-w-[42vw] gap-2 rounded-pill px-2.5 py-1.5 !bg-surface hover:shadow-sm nav:max-w-[44vw] nav:px-3 nav:py-[7px]"
      menuClassName="min-w-[220px] max-w-[80vw]"
      renderTrigger={(selected, open) => (
        <>
          <span className="grid shrink-0 place-items-center text-brand">
            <PinIcon />
          </span>
          <span className="flex min-w-0 flex-col text-left leading-[1.15]">
            <span className="hidden text-[0.6rem] uppercase tracking-[0.08em] text-muted nav:block">
              Ordering from
            </span>
            <span className="overflow-hidden text-ellipsis whitespace-nowrap text-[0.8rem] font-bold nav:text-[0.85rem]">
              {selected?.label ?? 'Select location'}
            </span>
          </span>
          <ChevronDownIcon
            className={`shrink-0 text-muted transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
          />
        </>
      )}
    />
  );
}
