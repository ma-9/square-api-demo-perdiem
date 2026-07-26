/**
 * Maps a category name to a representative emoji for the sidebar/drawer.
 *
 * Categories are merchant-defined and arrive from Square, so this matches on
 * keywords and falls back to a neutral icon — never throwing for an unknown
 * category name.
 */
const RULES: Array<[RegExp, string]> = [
  [/starter|appet|small plate|snack|share/i, '🥗'],
  [/main|entr|dinner|plate|bowl|burger|grill/i, '🍽️'],
  [/pizza|pasta|italian/i, '🍕'],
  [/drink|beverage|coffee|tea|juice|soda/i, '🥤'],
  [/cocktail|bar|wine|beer|spirit/i, '🍸'],
  [/dessert|sweet|cake|ice/i, '🍰'],
  [/breakfast|brunch|morning/i, '🍳'],
  [/salad|green|veg/i, '🥙'],
  [/seafood|fish|sushi/i, '🍤'],
  [/side/i, '🍟'],
  [/kid/i, '🧸'],
  [/special|feature|chef/i, '⭐'],
];

export function categoryIcon(name: string): string {
  for (const [pattern, icon] of RULES) {
    if (pattern.test(name)) return icon;
  }
  return '🍴';
}
