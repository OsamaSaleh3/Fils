export interface MerchantRuleLike {
  pattern: string;
  matchMode: 'prefix' | 'exact';
  displayName: string;
  categoryId: string;
}

export type Resolution =
  | { how: 'rule'; name: string; categoryId: string }
  | { how: 'guess'; name: string; categoryId: string }
  | { how: 'none'; name: string };

const GUESSES: readonly [RegExp, string][] = [
  [/REST|CAFE|COFFEE|BURGER|PIZZA|SHAWARMA|KFC|MCDONALD|STARBUCKS|TALABAT/i, 'rest'],
  [/CARREFOUR|COZMO|SAFEWAY|SAMEH|MARKET|SUPERMARKET/i, 'cart'],
  [/CAREEM|UBER|TOTAL|JOPETROL|MANASEER|PETROL|PARKING/i, 'car'],
  [/ZAIN|ORANGE|UMNIAH|ELECTRIC|WATER|MIYAHUNA|JEPCO/i, 'bill'],
  [/PHARM|HOSPITAL|CLINIC|LAB\b/i, 'health'],
  [/NETFLIX|NFLX|SPOTIFY|APPLE\.COM|GOOGLE|SHAHID|OSN/i, 'sub'],
  [/CINEMA|STEAM|PLAYSTATION|TAJ/i, 'fun'],
  [/ZARA|H&M|NIKE|ADIDAS|IKEA|AMAZON|NOON|MALL|OUTLET|STORE|SHOP\b/i, 'shop'],
];

const TRAILING_NOISE = /[\s\d#*.-]+$/;

export function merchantPattern(raw: string): string {
  const trimmed = raw.trim();
  return (trimmed.replace(TRAILING_NOISE, '').trim() || trimmed).toUpperCase();
}

export function ruleMatches(
  rule: Pick<MerchantRuleLike, 'pattern' | 'matchMode'>,
  raw: string,
): boolean {
  const value = raw.trim().toUpperCase();
  return rule.matchMode === 'exact' ? value === rule.pattern : value.startsWith(rule.pattern);
}

export function prettyMerchant(raw: string): string {
  return raw
    .trim()
    .replace(TRAILING_NOISE, '')
    .toLowerCase()
    .replace(/(^|\s)\S/g, (s) => s.toUpperCase());
}

export function guessCategory(raw: string): string | null {
  return GUESSES.find(([re]) => re.test(raw))?.[1] ?? null;
}

export function resolveMerchant(
  raw: string | null,
  rules: readonly MerchantRuleLike[],
): Resolution {
  if (!raw) return { how: 'none', name: '' };
  let best: MerchantRuleLike | undefined;
  for (const r of rules) {
    if (ruleMatches(r, raw) && (!best || r.pattern.length > best.pattern.length)) best = r;
  }
  if (best) return { how: 'rule', name: best.displayName, categoryId: best.categoryId };
  const guess = guessCategory(raw);
  if (guess) return { how: 'guess', name: prettyMerchant(raw), categoryId: guess };
  return { how: 'none', name: raw };
}
