/**
 * Presentation helpers.
 */

import type { Money } from '@perdiem/shared';

/**
 * Formats a Square money amount for display.
 *
 * The server sends minor units (1250) plus a currency code; converting and
 * formatting here means the output follows the *viewer's* locale conventions
 * rather than the server's.
 *
 * @returns e.g. "$12.50", or "Variable" when the item is priced at the counter.
 */
export function formatMoney(money: Money | null, locale?: string): string {
  if (!money) return 'Variable';

  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: money.currency,
      // Without this, a non-US locale renders USD as "US$9.00" to disambiguate
      // it from its own dollar. On a single-currency restaurant menu that
      // ambiguity doesn't exist, and "$9.00" is what the customer expects.
      currencyDisplay: 'narrowSymbol',
    }).format(money.amount / 100);
  } catch {
    // An unrecognised currency code would otherwise throw and blank the card.
    return `${(money.amount / 100).toFixed(2)} ${money.currency}`;
  }
}
