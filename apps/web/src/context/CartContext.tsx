import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { MenuItem } from '@perdiem/shared';

/**
 * A demo-only shopping cart.
 *
 * The challenge is a menu *viewer* — there is no order/checkout API — so this is
 * purely a showcase layer: it tracks what a user has "added" in memory for the
 * session and drives the navbar badge and the "added" button feedback. Nothing
 * is persisted or sent anywhere.
 */

export interface CartLine {
  item: MenuItem;
  variationId: string;
  variationName: string;
  quantity: number;
}

interface CartValue {
  lines: CartLine[];
  /** Total quantity across all lines — what the navbar badge shows. */
  count: number;
  add: (item: MenuItem, variationId: string, variationName: string, quantity?: number) => void;
  remove: (item: MenuItem, variationId: string) => void;
  clear: () => void;
}

const CartContext = createContext<CartValue | null>(null);

const keyOf = (itemId: string, variationId: string) => `${itemId}::${variationId}`;

export function CartProvider({ children }: { children: ReactNode }) {
  const [byKey, setByKey] = useState<Record<string, CartLine>>({});

  const add = useCallback(
    (item: MenuItem, variationId: string, variationName: string, quantity = 1) => {
      setByKey((current) => {
        const key = keyOf(item.id, variationId);
        const existing = current[key];
        return {
          ...current,
          [key]: {
            item,
            variationId,
            variationName,
            quantity: (existing?.quantity ?? 0) + quantity,
          },
        };
      });
    },
    [],
  );

  const remove = useCallback((item: MenuItem, variationId: string) => {
    setByKey((current) => {
      const next = { ...current };
      delete next[keyOf(item.id, variationId)];
      return next;
    });
  }, []);

  const clear = useCallback(() => setByKey({}), []);

  const value = useMemo<CartValue>(() => {
    const lines = Object.values(byKey);
    return {
      lines,
      count: lines.reduce((total, line) => total + line.quantity, 0),
      add,
      remove,
      clear,
    };
  }, [byKey, add, remove, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartValue {
  const value = useContext(CartContext);
  if (!value) throw new Error('useCart must be used within a CartProvider');
  return value;
}
