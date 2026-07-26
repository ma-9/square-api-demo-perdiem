/** Unit tests for currency and price-line formatting. */

import { describe, expect, it } from 'vitest';
import { formatMoney } from '../../src/utils/format';

describe('formatMoney', () => {
  it('converts minor units to a formatted currency string', () => {
    expect(formatMoney({ amount: 1250, currency: 'USD' }, 'en-US')).toBe('$12.50');
  });

  it('formats a zero price as a real price, not as free-form text', () => {
    expect(formatMoney({ amount: 0, currency: 'USD' }, 'en-US')).toBe('$0.00');
  });

  it('formats whole amounts with cents', () => {
    expect(formatMoney({ amount: 900, currency: 'USD' }, 'en-US')).toBe('$9.00');
  });

  it('respects the requested locale', () => {
    // Non-breaking space and comma decimal separator in de-DE.
    expect(formatMoney({ amount: 1250, currency: 'EUR' }, 'de-DE')).toMatch(/12,50/);
  });

  it('renders a null price as "Variable" rather than zero', () => {
    // Square omits the price for VARIABLE_PRICING items; showing $0.00 would
    // put a wrong price on the menu.
    expect(formatMoney(null)).toBe('Variable');
  });

  it('falls back gracefully on an unknown currency code', () => {
    // Intl throws on an invalid code; without the fallback the card blanks.
    expect(formatMoney({ amount: 1250, currency: 'NOTACURRENCY' })).toBe('12.50 NOTACURRENCY');
  });
});
