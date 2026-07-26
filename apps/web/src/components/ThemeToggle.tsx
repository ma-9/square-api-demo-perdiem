import type { Theme } from '../hooks/useTheme';
import { MoonIcon, SunIcon } from './icons';

interface ThemeToggleProps {
  theme: Theme;
  onToggle: () => void;
}

/** Shows the icon of the theme it will switch *to* — the more intuitive affordance. */
export function ThemeToggle({ theme, onToggle }: ThemeToggleProps) {
  const goingDark = theme === 'light';

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={goingDark ? 'Switch to dark mode' : 'Switch to light mode'}
      aria-pressed={theme === 'dark'}
      title={goingDark ? 'Dark mode' : 'Light mode'}
      className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line bg-surface text-ink-soft transition-[color,border-color,transform] duration-150 hover:-translate-y-px hover:border-brand hover:text-brand"
    >
      {goingDark ? <MoonIcon /> : <SunIcon />}
    </button>
  );
}
