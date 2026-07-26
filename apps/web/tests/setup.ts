import '@testing-library/jest-dom/vitest';

/**
 * Provide a complete in-memory `localStorage`.
 *
 * Recent Node versions ship their own experimental `localStorage` global, which
 * takes precedence over the jsdom implementation but only partially implements
 * the Storage interface (`clear` is missing). Rather than depend on which one
 * wins in a given Node release, install a known-good one for tests.
 */
class MemoryStorage implements Storage {
  #entries = new Map<string, string>();

  get length(): number {
    return this.#entries.size;
  }

  clear(): void {
    this.#entries.clear();
  }

  getItem(key: string): string | null {
    return this.#entries.get(key) ?? null;
  }

  key(index: number): string | null {
    return [...this.#entries.keys()][index] ?? null;
  }

  removeItem(key: string): void {
    this.#entries.delete(key);
  }

  setItem(key: string, value: string): void {
    this.#entries.set(key, String(value));
  }
}

Object.defineProperty(window, 'localStorage', {
  value: new MemoryStorage(),
  configurable: true,
  writable: true,
});

/**
 * jsdom implements neither of these scroll methods, and the category rail calls
 * them to keep the active tab in view. They are no-ops in a headless DOM — real
 * browsers provide them — so stub them once for the whole suite.
 */
Element.prototype.scrollTo = Element.prototype.scrollTo ?? (() => {});
Element.prototype.scrollIntoView = Element.prototype.scrollIntoView ?? (() => {});
