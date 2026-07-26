import { useEffect, useRef } from 'react';

/**
 * Dialog behaviour: focus the close button on open, restore focus on close,
 * close on Escape, and lock body scroll while open.
 *
 * @returns a ref to attach to the element that should receive initial focus.
 */
export function useModalDismiss(onClose: () => void) {
  const initialFocusRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    initialFocusRef.current?.focus();

    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);

    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      previouslyFocused?.focus?.();
    };
  }, [onClose]);

  return initialFocusRef;
}
