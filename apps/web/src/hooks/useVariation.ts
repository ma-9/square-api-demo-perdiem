import { useMemo, useState } from 'react';
import type { MenuItem, MenuItemVariation } from '@perdiem/shared';
import { formatMoney } from '../utils/format';

/**
 * Tracks the selected variation for an item and derives the single price to
 * display, so a card/modal shows one price that updates when the size changes
 * rather than listing every variation at once.
 */
export function useVariation(item: MenuItem): {
  variationId: string;
  setVariationId: (id: string) => void;
  selected: MenuItemVariation | undefined;
  priceLabel: string;
  hasChoices: boolean;
} {
  const [variationId, setVariationId] = useState(() => item.variations[0]?.id ?? '');

  const selected = useMemo(
    () => item.variations.find((variation) => variation.id === variationId) ?? item.variations[0],
    [item.variations, variationId],
  );

  const priceLabel = selected?.price ? formatMoney(selected.price) : 'Market price';

  return {
    variationId: selected?.id ?? '',
    setVariationId,
    selected,
    priceLabel,
    hasChoices: item.variations.length > 1,
  };
}
