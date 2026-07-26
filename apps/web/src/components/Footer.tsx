import type { Location } from '@perdiem/shared';
import { FacebookIcon, InstagramIcon, PinIcon, TwitterIcon } from './icons';

interface FooterProps {
  brand: string;
  location: Location | null;
}

const HOURS: Array<[string, string]> = [
  ['Mon – Thu', '11:00 — 22:00'],
  ['Fri – Sat', '11:00 — 23:30'],
  ['Sunday', '12:00 — 21:00'],
];

const QUICK_LINKS = ['Menu', 'Locations', 'About us', 'Careers'];

const linkClass = 'text-ink-soft no-underline transition-colors hover:text-brand';

export function Footer({ brand, location }: FooterProps) {
  const [firstWord, ...rest] = brand.split(' ');
  const year = new Date().getFullYear();

  return (
    <footer className="mt-12 border-t border-line bg-surface">
      <div className="mx-auto grid max-w-shell grid-cols-1 gap-6 px-4 py-8 wide:grid-cols-[2fr_1fr_1fr_1.3fr] wide:gap-8">
        <div>
          <span className="mb-3 inline-flex items-center gap-2 font-bold tracking-[-0.01em] text-ink">
            <span
              className="grid h-8 w-8 place-items-center rounded-[10px] bg-[linear-gradient(135deg,var(--brand),var(--brand-hover))] text-base font-extrabold text-white"
              aria-hidden="true"
            >
              P
            </span>
            <span className="font-display text-[1.25rem]">
              {firstWord} <b className="font-extrabold">{rest.join(' ')}</b>
            </span>
          </span>
          <p className="m-0 max-w-[42ch] text-[0.9rem] leading-relaxed text-ink-soft">
            Fresh, made-to-order dishes from your neighbourhood kitchen. Browse the menu, pick a
            location, and order in a tap.
          </p>
          <div className="mt-4 flex gap-2">
            {[
              { href: '#instagram', label: 'Instagram', Icon: InstagramIcon },
              { href: '#twitter', label: 'Twitter', Icon: TwitterIcon },
              { href: '#facebook', label: 'Facebook', Icon: FacebookIcon },
            ].map(({ href, label, Icon }) => (
              <a
                key={label}
                href={href}
                aria-label={label}
                className="grid h-[38px] w-[38px] place-items-center rounded-full border border-line text-ink-soft transition-[color,border-color,transform] duration-150 hover:-translate-y-0.5 hover:border-brand hover:text-brand"
              >
                <Icon />
              </a>
            ))}
          </div>
        </div>

        <nav aria-label="Footer">
          <h2 className="m-0 mb-3 text-[0.78rem] font-extrabold uppercase tracking-[0.06em] text-muted">Explore</h2>
          <ul className="m-0 flex list-none flex-col gap-2 p-0 text-[0.9rem]">
            {QUICK_LINKS.map((label) => (
              <li key={label}>
                <a href={`#${label.toLowerCase().replace(/\s+/g, '-')}`} className={linkClass}>
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="m-0 mb-3 text-[0.78rem] font-extrabold uppercase tracking-[0.06em] text-muted">
            Opening hours
          </h2>
          <ul className="m-0 flex list-none flex-col gap-2 p-0 text-[0.9rem]">
            {HOURS.map(([days, time]) => (
              <li key={days} className="flex justify-between gap-3 text-ink-soft">
                <span>{days}</span>
                <span>{time}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="m-0 mb-3 text-[0.78rem] font-extrabold uppercase tracking-[0.06em] text-muted">Contact</h2>
          <address className="flex flex-col gap-2 text-[0.9rem] not-italic">
            <span className="inline-flex items-center gap-1.5 text-ink-soft">
              <PinIcon />
              {location?.address ?? location?.name ?? 'Multiple locations'}
            </span>
            <a href="tel:+15551234567" className={linkClass}>
              +1 (555) 123-4567
            </a>
            <a href="mailto:hello@perdiem.example" className={linkClass}>
              hello@perdiem.example
            </a>
          </address>
        </div>
      </div>

      <div className="flex flex-col items-center gap-1 border-t border-line p-4 text-center text-[0.8rem] text-muted wide:mx-auto wide:max-w-shell wide:flex-row wide:justify-between">
        <p>
          © {year} <b className="text-ink-soft">{brand}</b> · Menu powered by Square
        </p>
        <p>
          <a href="#privacy" className="text-muted no-underline hover:text-brand">
            Privacy
          </a>{' '}
          ·{' '}
          <a href="#terms" className="text-muted no-underline hover:text-brand">
            Terms
          </a>
        </p>
      </div>
    </footer>
  );
}
