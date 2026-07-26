import { useEffect, useRef } from 'react';
import { WOW_CONFIG } from '../constants/animation';

/**
 * Wires up WOW.js scroll-reveal animations (with animate.css).
 *
 * WOW.js ships as a classic global script (loaded in index.html), so it's read
 * from `window.WOW` rather than imported. A few deliberate choices make a
 * jQuery-era library behave in a React SPA:
 *
 * - `live: true` lets WOW watch for nodes added after init, and `sync()` is
 *   called whenever the rendered content changes (a new location, a search, a
 *   category switch) so freshly mounted cards get revealed too.
 * - Elements are pre-hidden only in the real browser, via the `wow-on` class set
 *   by the boot script in index.html. That script never runs under jsdom (tests
 *   render <App/> directly), so test queries still see visible content.
 * - The whole thing is skipped under reduced-motion and outside a real browser,
 *   and guarded so a failure can never leave the UI blank.
 *
 * @param deps When these change, the reveal is re-synced for new nodes.
 */
function animationsDisabled(): boolean {
  if (typeof window === 'undefined') return true;
  if (/jsdom/i.test(window.navigator.userAgent)) return true;
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

export function useWow(deps: readonly unknown[] = []): void {
  const wowRef = useRef<WowInstance | null>(null);

  useEffect(() => {
    if (animationsDisabled()) return;
    const WowCtor = window.WOW;
    if (!WowCtor) return;

    try {
      document.documentElement.classList.add('wow-on');
      // `live` lets WOW watch for nodes added after init (MutationObserver).
      const wow = new WowCtor({ ...WOW_CONFIG, live: true });
      wow.init();
      wowRef.current = wow;
    } catch {
      // If WOW can't start, make sure nothing stays hidden.
      document.documentElement.classList.remove('wow-on');
    }

    return () => {
      try {
        wowRef.current?.stop();
      } catch {
        /* no-op */
      }
      wowRef.current = null;
    };
  }, []);

  // Re-sync when the rendered content changes, so new cards/sections animate in.
  useEffect(() => {
    if (animationsDisabled()) return;
    try {
      wowRef.current?.sync();
    } catch {
      /* no-op */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
