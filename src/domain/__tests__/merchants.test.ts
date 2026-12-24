import { describe, expect, it } from '@jest/globals';

import { merchantPattern, prettyMerchant, resolveMerchant, ruleMatches } from '../sms/merchants';

const rule = (pattern: string, categoryId = 'rest', displayName = 'Name') => ({
  pattern,
  matchMode: 'prefix' as const,
  displayName,
  categoryId,
});

describe('merchantPattern', () => {
  it.each([
    ['PAYPAL *NFLX4029', 'PAYPAL *NFLX'],
    ['TOTAL STATION 112', 'TOTAL STATION'],
    ['carrefour 7th circle', 'CARREFOUR 7TH CIRCLE'],
    ['1234', '1234'],
  ])('%s → %s', (raw, pattern) => expect(merchantPattern(raw)).toBe(pattern));
});

describe('ruleMatches', () => {
  it('matches prefixes case-insensitively', () =>
    expect(ruleMatches(rule('PAYPAL *NFLX'), 'paypal *nflx7781')).toBe(true));
  it('respects exact mode', () => {
    const exact = { pattern: 'CAREEM', matchMode: 'exact' as const };
    expect(ruleMatches(exact, 'CAREEM')).toBe(true);
    expect(ruleMatches(exact, 'CAREEM RIDE')).toBe(false);
  });
});

describe('resolveMerchant', () => {
  it('prefers the most specific rule', () => {
    const rules = [
      rule('CARREFOUR', 'cart', 'كارفور'),
      rule('CARREFOUR 7TH', 'cart', 'كارفور السابع'),
    ];
    expect(resolveMerchant('CARREFOUR 7TH CIRCLE', rules)).toEqual({
      how: 'rule',
      name: 'كارفور السابع',
      categoryId: 'cart',
    });
  });

  it('falls back to a keyword guess', () =>
    expect(resolveMerchant('STARBUCKS ABDOUN 3', [])).toEqual({
      how: 'guess',
      name: 'Starbucks Abdoun',
      categoryId: 'rest',
    }));

  it('reports unknown merchants', () =>
    expect(resolveMerchant('ZXQ*TRADING 22', [])).toEqual({ how: 'none', name: 'ZXQ*TRADING 22' }));

  it('handles a missing merchant', () =>
    expect(resolveMerchant(null, [])).toEqual({ how: 'none', name: '' }));
});

describe('prettyMerchant', () => {
  it('title-cases and trims noise', () =>
    expect(prettyMerchant('SNABEL REST 22')).toBe('Snabel Rest'));
});
