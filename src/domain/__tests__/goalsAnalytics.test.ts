import { describe, expect, it } from '@jest/globals';

import { breakdown, percentChange } from '../analytics';
import {
  goalHint,
  goalProgress,
  monthsText,
  salaryDeposit,
  suggestedMonthly,
  weeklyNeed,
  weeksLeft,
} from '../goals';

const created = new Date(2026, 11, 1).getTime();
const goal = { targetFils: 600000, savedFils: 100000, targetMonths: 3, createdAt: created };

describe('goals', () => {
  it('counts weeks left to the deadline', () => expect(weeksLeft(created, 3, created)).toBe(13));
  it('rounds the weekly amount up', () => expect(weeklyNeed(500000, 13)).toBe(38462));
  it('hints the weekly saving', () =>
    expect(goalHint(goal, created)).toBe('وفّر 38.462 بالأسبوع لتوصله بالموعد'));
  it('says when reached', () =>
    expect(goalHint({ ...goal, savedFils: 600000 }, created)).toBe('وصلت الهدف'));
  it('says when late', () =>
    expect(goalHint(goal, new Date(2027, 3, 1).getTime())).toBe('فات الموعد، باقي 500.000'));
  it('caps progress', () => expect(goalProgress({ ...goal, savedFils: 900000 })).toBe(1));
  it('names month spans', () =>
    expect([1, 3, 12].map(monthsText)).toEqual(['شهر', '3 أشهر', '12 شهر']));
});

describe('analytics', () => {
  it('compares to the previous period', () => {
    expect(percentChange(110, 100)).toBe(10);
    expect(percentChange(90, 100)).toBe(-10);
    expect(percentChange(90, 0)).toBeNull();
    expect(percentChange(90, null)).toBeNull();
  });
  it('builds a sorted breakdown', () => {
    const rows = breakdown([
      { categoryId: 'a', fils: 1000 },
      { categoryId: 'b', fils: 3000 },
      { categoryId: 'c', fils: 0 },
    ]);
    expect(rows.map((r) => [r.categoryId, r.share, r.width])).toEqual([
      ['b', 75, 1],
      ['a', 25, 1 / 3],
    ]);
  });
});

describe('salary deposits', () => {
  it('suggests the monthly share of what is left', () =>
    expect(suggestedMonthly(goal, created)).toBe(166667));
  it('deposits the monthly share', () =>
    expect(salaryDeposit({ targetFils: 600000, savedFils: 0, monthlyFils: 200000 })).toBe(200000));
  it('stops at the target', () =>
    expect(salaryDeposit({ targetFils: 600000, savedFils: 550000, monthlyFils: 200000 })).toBe(
      50000,
    ));
  it('does nothing without auto saving', () =>
    expect(salaryDeposit({ targetFils: 600000, savedFils: 0, monthlyFils: null })).toBe(0));
});
