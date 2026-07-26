import type { ReactNode } from 'react';

/**
 * Wraps case-insensitive occurrences of `query` in `text` with a highlight mark
 * so search matches are emphasised. Returns the plain string when there's no
 * query, so a no-search render stays a single text node.
 */
export function highlight(text: string, query: string): ReactNode {
  const needle = query.trim();
  if (!needle) return text;

  const parts: ReactNode[] = [];
  const lower = text.toLowerCase();
  const target = needle.toLowerCase();
  let from = 0;
  let index = lower.indexOf(target);

  while (index !== -1) {
    if (index > from) parts.push(text.slice(from, index));
    parts.push(
      <mark className="hl" key={`${index}-${parts.length}`}>
        {text.slice(index, index + target.length)}
      </mark>,
    );
    from = index + target.length;
    index = lower.indexOf(target, from);
  }
  if (from < text.length) parts.push(text.slice(from));

  return parts;
}
