import { useState } from 'react';

/**
 * Collapses long text behind a toggle. Uses a character count rather than a CSS
 * clamp, because the toggle must only appear when text was genuinely hidden — a
 * clamp can't report whether it truncated anything.
 */
export function useTruncatedText(text: string, limit: number) {
  const [expanded, setExpanded] = useState(false);
  const isTruncatable = text.length > limit;
  const visible = isTruncatable && !expanded ? `${text.slice(0, limit).trimEnd()}…` : text;

  return {
    visible,
    expanded,
    isTruncatable,
    toggle: () => setExpanded((value) => !value),
  };
}
