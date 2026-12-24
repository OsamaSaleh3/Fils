import { describe, expect, it } from '@jest/globals';

import { findRefundTarget } from '../sms/matching';
import { planSplit } from '../split';

const DAY = 24 * 60 * 60 * 1000;
const now = new Date(2026, 11, 20, 12).getTime();
const expenses = [
  { id: 1, amountFils: 18500, merchantRaw: 'BURGER MAKER ABDOUN', occurredAt: now - 2 * DAY },
  { id: 2, amountFils: 18500, merchantRaw: 'BURGER MAKER ABDOUN', occurredAt: now - 9 * DAY },
  { id: 3, amountFils: 42350, merchantRaw: 'CARREFOUR 7TH CIRCLE', occurredAt: now - DAY },
];

describe('findRefundTarget', () => {
  it('picks the most recent matching purchase', () =>
    expect(
      findRefundTarget(
        { amountFils: 18500, merchantRaw: 'BURGER MAKER ABDOUN', receivedAt: now },
        expenses,
      )?.id,
    ).toBe(1));
  it('returns nothing without a match', () =>
    expect(
      findRefundTarget(
        { amountFils: 1000, merchantRaw: 'BURGER MAKER', receivedAt: now },
        expenses,
      ),
    ).toBeUndefined());
});

describe('planSplit', () => {
  it('merges categories and keeps the remainder', () =>
    expect(
      planSplit(60000, [
        { categoryId: 'rest', amountFils: 20000 },
        { categoryId: 'cart', amountFils: 15000 },
        { categoryId: 'rest', amountFils: 5000 },
      ]),
    ).toEqual({
      parts: [
        { categoryId: 'rest', amountFils: 25000 },
        { categoryId: 'cart', amountFils: 15000 },
      ],
      remainder: 20000,
    }));
  it('rejects more than the total', () =>
    expect(planSplit(1000, [{ categoryId: 'rest', amountFils: 1001 }])).toBeNull());
  it('rejects an empty split', () => expect(planSplit(1000, [])).toBeNull());
});
