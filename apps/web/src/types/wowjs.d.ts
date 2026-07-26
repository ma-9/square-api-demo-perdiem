/**
 * WOW.js is loaded as a classic script (see index.html and public/vendor/wow.js)
 * because its distribution attaches `WOW` to the global rather than exporting a
 * module. This ambient declaration describes the global surface this app uses.
 *
 * No top-level import/export, so these are global (ambient) types.
 */
interface WowOptions {
  boxClass?: string;
  animateClass?: string;
  offset?: number;
  mobile?: boolean;
  live?: boolean;
}

interface WowInstance {
  init(): void;
  sync(): void;
  stop(): void;
}

interface WowConstructor {
  new (options?: WowOptions): WowInstance;
}

interface Window {
  WOW?: WowConstructor;
}
