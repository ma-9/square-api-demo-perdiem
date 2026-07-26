import type { Location } from '@perdiem/shared';
import { BRAND } from '../constants/app';

const DEFAULT_SUBTITLE = 'Fresh picks, made to order — browse by category or search for a craving.';

const HERO_BACKGROUND =
  'radial-gradient(120% 130% at 0% 0%, var(--accent-soft) 0%, transparent 46%),' +
  'radial-gradient(120% 150% at 100% 0%, var(--brand-soft) 0%, transparent 55%),' +
  'var(--surface)';

export function HeroBanner({ location }: { location: Location | null }) {
  return (
    <section
      className="relative mb-6 animate-fadeUp overflow-hidden rounded-hero border border-line"
      style={{ background: HERO_BACKGROUND }}
    >
      <p
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[-0.22em] left-1/2 m-0 -translate-x-1/2 select-none whitespace-nowrap font-display text-[clamp(5rem,22vw,16rem)] font-extrabold leading-[0.8] tracking-[-0.03em] text-brand opacity-[0.06] dark:opacity-[0.1]"
      >
        {BRAND.toUpperCase()}
      </p>
      <div className="relative z-[1] px-6 py-8">
        <p className="mb-3 inline-flex items-center gap-2 text-[0.72rem] font-bold uppercase tracking-[0.06em] text-brand">
          <span className="relative flex size-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75"></span>
            <span className="relative inline-flex size-2.5 rounded-full bg-success"></span>
          </span>
          {location ? `Now serving · ${location.name}` : 'Finding locations…'}
        </p>
        <h1 className="m-0 mb-2 text-[clamp(1.8rem,6vw,2.8rem)] font-[850] leading-[1.04] tracking-[-0.02em]">
          Today’s Menu
        </h1>
        <p className="m-0 max-w-prose text-base text-ink-soft">{location?.address ?? DEFAULT_SUBTITLE}</p>
      </div>
    </section>
  );
}
