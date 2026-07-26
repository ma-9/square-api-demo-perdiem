import { useCallback, useEffect, useRef, useState } from 'react';
import type { MenuItem, MenuItemVariation } from '@perdiem/shared';
import { useCart } from '../context/CartContext';
import { CART_ADDED_FEEDBACK_MS } from '../constants/app';

/**
 * Adds an item to the cart and flashes a short "added" confirmation, shared by
 * the product card and the details modal.
 */
export function useAddToCart(item: MenuItem, variation: MenuItemVariation | undefined) {
  const cart = useCart();
  const [added, setAdded] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const add = useCallback(
    (quantity = 1) => {
      if (!variation) return;
      cart.add(item, variation.id, variation.name, quantity);
      setAdded(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setAdded(false), CART_ADDED_FEEDBACK_MS);
    },
    [cart, item, variation],
  );

  return { add, added };
}
