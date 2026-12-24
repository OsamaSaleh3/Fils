import { describe, expect, it } from '@jest/globals';

import { planCashSplit } from '../split';

const entries = [
  { id: 1, amountFils: 13000 },
  { id: 2, amountFils: 37000 },
];

describe('planCashSplit', () => {
  it('splits the whole 50 across both entries, oldest first', () => {
    expect(planCashSplit(entries, [{ categoryId: 'food', amountFils: 50000 }])).toEqual([
      { id: 1, parts: [{ categoryId: 'food', amountFils: 13000 }], remainder: 0 },
      { id: 2, parts: [{ categoryId: 'food', amountFils: 37000 }], remainder: 0 },
    ]);
  });

  it('carries an allocation over into the next entry and keeps the rest as cash', () => {
    expect(
      planCashSplit(entries, [
        { categoryId: 'food', amountFils: 10000 },
        { categoryId: 'fuel', amountFils: 20000 },
      ]),
    ).toEqual([
      {
        id: 1,
        parts: [
          { categoryId: 'food', amountFils: 10000 },
          { categoryId: 'fuel', amountFils: 3000 },
        ],
        remainder: 0,
      },
      { id: 2, parts: [{ categoryId: 'fuel', amountFils: 17000 }], remainder: 20000 },
    ]);
  });

  it('leaves untouched entries out', () => {
    expect(planCashSplit(entries, [{ categoryId: 'food', amountFils: 5000 }])).toEqual([
      { id: 1, parts: [{ categoryId: 'food', amountFils: 5000 }], remainder: 8000 },
    ]);
  });

  it('rejects more than the total, or nothing at all', () => {
    expect(planCashSplit(entries, [{ categoryId: 'food', amountFils: 50001 }])).toBeNull();
    expect(planCashSplit(entries, [])).toBeNull();
    expect(planCashSplit([], [{ categoryId: 'food', amountFils: 1 }])).toBeNull();
  });

  it('never creates or loses a fils', () => {
    const result = planCashSplit(entries, [
      { categoryId: 'a', amountFils: 12345 },
      { categoryId: 'b', amountFils: 777 },
      { categoryId: 'a', amountFils: 30000 },
    ])!;
    const moved = result.flatMap((e) => e.parts).reduce((s, p) => s + p.amountFils, 0);
    const kept = result.reduce((s, e) => s + e.remainder, 0);
    expect(moved).toBe(43122);
    expect(moved + kept).toBe(50000);
  });
});
