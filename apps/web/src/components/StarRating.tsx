interface StarRatingProps {
  value: number;
  count?: number;
  size?: number;
}

/**
 * Five-star rating with fractional fill, rendered as inline SVG (never an
 * `<img>`, so it doesn't disturb image-based assertions). The numeric value and
 * review count carry the real information for assistive tech.
 */
export function StarRating({ value, count, size = 15 }: StarRatingProps) {
  const rounded = Math.round(value * 10) / 10;
  const label = count != null ? `Rated ${rounded} out of 5, ${count} reviews` : `Rated ${rounded} out of 5`;

  return (
    <span className="inline-flex items-center gap-1.5" role="img" aria-label={label}>
      <span className="inline-flex gap-0.5" aria-hidden="true">
        {Array.from({ length: 5 }, (_, i) => {
          const fill = Math.max(0, Math.min(1, value - i));
          return (
            <span key={i} className="relative inline-block leading-none text-line-strong" style={{ width: size, height: size }}>
              <Star size={size} />
              <span className="absolute left-0 top-0 h-full overflow-hidden text-gold" style={{ width: `${fill * 100}%` }}>
                <Star size={size} />
              </span>
            </span>
          );
        })}
      </span>
      <span className="text-[0.8rem] font-bold text-ink-soft" aria-hidden="true">
        {rounded.toFixed(1)}
        {count != null && <span className="font-medium text-muted"> ({count})</span>}
      </span>
    </span>
  );
}

function Star({ size }: { size: number }) {
  return (
    <svg className="block" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 2.5l2.9 5.88 6.5.94-4.7 4.58 1.11 6.47L12 17.9l-5.81 3.06 1.11-6.47-4.7-4.58 6.5-.94L12 2.5z"
        fill="currentColor"
      />
    </svg>
  );
}
