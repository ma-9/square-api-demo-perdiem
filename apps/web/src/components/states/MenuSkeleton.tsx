const SHIMMER =
  'animate-shimmer bg-[linear-gradient(100deg,var(--surface-2)_30%,var(--border)_50%,var(--surface-2)_70%)] bg-[length:200%_100%]';

const BODY_LINES = [
  'h-[10px] w-[42%]',
  'h-[18px] w-[70%]',
  'h-3 w-full',
  'h-3 w-[85%]',
];

/**
 * Skeleton cards shaped like the real ones, so the layout doesn't jump when
 * content arrives. Hidden from assistive tech — the live region announces
 * loading in words, which beats describing grey boxes.
 */
export function MenuSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 grid2:grid-cols-2" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="flex flex-col overflow-hidden rounded-card border border-line bg-surface">
          <div className={`aspect-[4/3] w-full ${SHIMMER}`} />
          <div className="grid content-start gap-2 p-4">
            {BODY_LINES.map((size, lineIndex) => (
              <div key={lineIndex} className={`rounded-chip ${size} ${SHIMMER}`} />
            ))}
            <div className="mt-3 flex flex-col gap-2">
              <div className={`h-5 w-[35%] rounded-chip ${SHIMMER}`} />
              <div className="flex gap-2">
                <div className={`h-10 flex-1 rounded-pill ${SHIMMER}`} />
                <div className={`h-10 flex-1 rounded-pill ${SHIMMER}`} />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
