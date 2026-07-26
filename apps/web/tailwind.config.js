/**
 * The palette is driven by CSS custom properties (defined in styles.css) so the
 * `[data-theme='dark']` overrides swap every colour at runtime without any
 * `dark:` variants. Tailwind utilities just reference those vars.
 */
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: ['selector', '[data-theme="dark"]'],
  theme: {
    extend: {
      screens: {
        grid2: '560px',
        wide: '720px',
        nav: '760px',
        desk: '900px',
      },
      colors: {
        ink: { DEFAULT: 'var(--ink)', soft: 'var(--ink-soft)' },
        paper: 'var(--paper)',
        surface: { DEFAULT: 'var(--surface)', 2: 'var(--surface-2)' },
        line: { DEFAULT: 'var(--border)', strong: 'var(--border-strong)' },
        brand: {
          DEFAULT: 'var(--brand)',
          hover: 'var(--brand-hover)',
          soft: 'var(--brand-soft)',
          contrast: 'var(--brand-contrast)',
        },
        accent: { DEFAULT: 'var(--accent)', soft: 'var(--accent-soft)' },
        gold: 'var(--gold)',
        heart: 'var(--heart)',
        muted: 'var(--muted)',
        danger: 'var(--danger)',
        success: 'var(--success)',
      },
      borderRadius: {
        chip: '8px',
        field: '12px',
        card: '20px',
        hero: '26px',
        pill: '9999px',
      },
      boxShadow: {
        sm: 'var(--shadow-sm)',
        md: 'var(--shadow-md)',
        lg: 'var(--shadow-lg)',
      },
      fontFamily: {
        display: ['Georgia', "'Times New Roman'", 'serif'],
        body: ['system-ui', '-apple-system', "'Segoe UI'", 'Roboto', "'Helvetica Neue'", 'sans-serif'],
      },
      maxWidth: {
        shell: '1240px',
        prose: '46ch',
      },
      keyframes: {
        rise: {
          from: { opacity: '0', transform: 'translateY(10px)' },
          to: { opacity: '1', transform: 'none' },
        },
        fadeUp: {
          from: { opacity: '0', transform: 'translateY(10px)' },
          to: { opacity: '1', transform: 'none' },
        },
        shimmer: {
          from: { backgroundPosition: '200% 0' },
          to: { backgroundPosition: '-200% 0' },
        },
        cartGlow: {
          '0%': { boxShadow: '0 0 0 0 color-mix(in srgb, var(--success) 65%, transparent)' },
          '100%': { boxShadow: '0 0 0 18px transparent' },
        },
        heartPop: {
          '0%': { transform: 'scale(1)' },
          '40%': { transform: 'scale(1.35)' },
          '70%': { transform: 'scale(0.9)' },
          '100%': { transform: 'scale(1)' },
        },
        pop: {
          from: { transform: 'scale(0.4)', opacity: '0' },
          to: { transform: 'scale(1)', opacity: '1' },
        },
        overlayIn: { from: { opacity: '0' }, to: { opacity: '1' } },
        modalIn: {
          from: { opacity: '0', transform: 'translateY(14px) scale(0.98)' },
          to: { opacity: '1', transform: 'none' },
        },
      },
      animation: {
        rise: 'rise 300ms ease both',
        fadeUp: 'fadeUp 340ms ease both',
        shimmer: 'shimmer 1.4s ease-in-out infinite',
        cartGlow: 'cartGlow 800ms ease',
        heartPop: 'heartPop 340ms ease',
        pop: 'pop 220ms ease',
        overlayIn: 'overlayIn 200ms ease',
        modalIn: 'modalIn 280ms cubic-bezier(0.2, 0.8, 0.2, 1)',
      },
    },
  },
  plugins: [],
};
