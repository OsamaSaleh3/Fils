import { describe, expect, it } from '@jest/globals';

import { cashChange, planCashAdjust, type CashRow, type CashTx } from '../cashAdjust';

const part = (amountFils: number, type: CashTx['type'] = 'expense'): CashTx => ({
  type,
  source: 'split',
  amountFils,
  smsId: 7,
});
const card = (amountFils: number): CashTx => ({
  type: 'expense',
  source: 'sms',
  amountFils,
  smsId: 9,
});

const pool: CashRow[] = [
  { id: 1, amountFils: 21500, smsId: 3 },
  { id: 2, amountFils: 55500, smsId: 7 },
];

describe('cashChange', () => {
  it('increase: 0.500 → 0.660 takes 0.160 more from cash', () => {
    expect(cashChange(part(500), part(660))).toBe(-160);
  });

  it('decrease: returns the difference to cash', () => {
    expect(cashChange(part(660), part(500))).toBe(160);
  });

  it('delete: returns the whole amount to cash', () => {
    expect(cashChange(part(660), null)).toBe(660);
  });

  it('type change to income returns the amount to cash, and back to expense takes it again', () => {
    expect(cashChange(part(660), part(660, 'income'))).toBe(660);
    expect(cashChange(part(660, 'income'), part(660))).toBe(-660);
  });

  it('category, name, note or date changes do not touch cash', () => {
    expect(cashChange(part(660), part(660))).toBe(0);
  });

  it('expenses not paid from cash never touch cash', () => {
    expect(cashChange(card(5000), card(9000))).toBe(0);
    expect(cashChange(card(5000), null)).toBe(0);
  });
});

describe('planCashAdjust', () => {
  it('increase deducts from the same withdrawal first', () => {
    expect(planCashAdjust(pool, -160, 7)).toEqual({
      ok: true,
      updates: [{ id: 2, amountFils: 55340 }],
      insert: 0,
    });
  });

  it('increase spills into other cash, oldest first, and removes emptied entries', () => {
    expect(planCashAdjust(pool, -60000, 7)).toEqual({
      ok: true,
      updates: [
        { id: 2, amountFils: 0 },
        { id: 1, amountFils: 17000 },
      ],
      insert: 0,
    });
  });

  it('not enough cash: refuses and reports what is available', () => {
    expect(planCashAdjust(pool, -77001, 7)).toEqual({ ok: false, available: 77000 });
    expect(planCashAdjust([], -1, null)).toEqual({ ok: false, available: 0 });
  });

  it('decrease returns to the same withdrawal', () => {
    expect(planCashAdjust(pool, 160, 7)).toEqual({
      ok: true,
      updates: [{ id: 2, amountFils: 55660 }],
      insert: 0,
    });
  });

  it('return with no matching withdrawal goes to the newest cash entry', () => {
    expect(planCashAdjust(pool, 500, 99)).toEqual({
      ok: true,
      updates: [{ id: 2, amountFils: 56000 }],
      insert: 0,
    });
  });

  it('return when all cash was allocated recreates a cash entry', () => {
    expect(planCashAdjust([], 660, 7)).toEqual({ ok: true, updates: [], insert: 660 });
  });

  it('no change, no plan', () => {
    expect(planCashAdjust(pool, 0, 7)).toEqual({ ok: true, updates: [], insert: 0 });
  });
});
