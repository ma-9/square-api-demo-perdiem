import type { MenuItemVariation } from '@perdiem/shared';
import { ChevronDownIcon } from './icons';
import { Select } from './Select';

interface VariationSelectProps {
  itemName: string;
  variations: MenuItemVariation[];
  value: string;
  onChange: (id: string) => void;
  fullWidth?: boolean;
}

/** Size/variation picker driving a single dynamic price. */
export function VariationSelect({ itemName, variations, value, onChange, fullWidth = false }: VariationSelectProps) {
  const shape = fullWidth
    ? 'w-full justify-between rounded-field py-[9px] pl-3 pr-3'
    : 'w-auto min-w-[118px] max-w-[180px] justify-between rounded-pill py-[9px] pl-3 pr-3';

  return (
    <Select
      options={variations.map((variation) => ({ value: variation.id, label: variation.name }))}
      value={value}
      onChange={onChange}
      label={`Choose a size for ${itemName}`}
      triggerClassName={`${shape} text-[0.9rem] font-semibold`}
      menuClassName={fullWidth ? 'w-full' : 'min-w-[160px]'}
      renderTrigger={(selected, open) => (
        <>
          <span className="truncate">{selected?.label}</span>
          <ChevronDownIcon
            className={`shrink-0 text-muted transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
          />
        </>
      )}
    />
  );
}
