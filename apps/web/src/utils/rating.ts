/**
 * Demo-only star ratings.
 *
 * The Square catalog has no rating data, so — purely for the showcase UI — a
 * stable pseudo-rating is derived from the item id. It's deterministic (the same
 * item always shows the same rating) and never hits the network. This is clearly
 * a presentation-layer flourish, not real review data.
 */

export interface Rating {
  /** 3.6–5.0, one decimal place. */
  value: number;
  /** A plausible review count. */
  count: number;
}

/** A small, stable string hash (FNV-ish). */
function hash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function ratingFor(id: string): Rating {
  const h = hash(id);
  const value = 3.6 + (h % 15) / 10; // 3.6 … 5.0
  const count = 12 + (h % 488); // 12 … 499
  return { value: Math.round(value * 10) / 10, count };
}
