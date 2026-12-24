import { describe, expect, it } from '@jest/globals';

import {
  budgetAlert,
  budgetLine,
  dailyAllowance,
  lineNote,
  sortLines,
  toThreshold,
} from '../budget';

const cat = (id: string, limitFils: number | null) => ({ id, label: id, limitFils });

describe('budgetLine', () => {
  it('has no status without a limit', () =>
    expect(budgetLine(cat('a', null), 5000, 90).status).toBe('none'));
  it('is ok below the threshold', () =>
    expect(budgetLine(cat('a', 100000), 80000, 90).status).toBe('ok'));
  it('is near at the threshold', () =>
    expect(budgetLine(cat('a', 100000), 90000, 90).status).toBe('near'));
  it('is over past the limit', () =>
    expect(budgetLine(cat('a', 100000), 100001, 90).status).toBe('over'));
  it('at exactly the limit with a 100% threshold is near, not over', () =>
    expect(budgetLine(cat('a', 100000), 100000, 100).status).toBe('near'));
});

describe('notes and alerts', () => {
  const lines = [
    budgetLine(cat('rest', 100000), 112500, 90),
    budgetLine(cat('car', 50000), 70000, 90),
    budgetLine(cat('cart', 100000), 95000, 90),
    budgetLine(cat('fun', null), 3000, 90),
  ];
  it('writes row notes', () => {
    expect(lineNote(lines[0]!)).toBe('متجاوز بـ 12.500');
    expect(lineNote(lines[2]!)).toBe('قربت، باقي 5.000');
    expect(lineNote(lines[3]!)).toBe('بدون حد، اكبس لتحدد');
  });
  it('alerts on the biggest overrun first', () =>
    expect(budgetAlert(lines)).toBe('car تجاوزت حدها بـ 20.000 د.أ'));
  it('alerts on the nearest when nothing is over', () =>
    expect(budgetAlert([lines[2]!])).toBe('cart وصلت 95% من حدها'));
  it('is quiet when all is fine', () => expect(budgetAlert([lines[3]!])).toBeNull());
  it('sorts limited categories first', () =>
    expect(sortLines([lines[3]!, lines[0]!])[0]?.categoryId).toBe('rest'));
});

describe('helpers', () => {
  it('divides the remainder over days left', () => expect(dailyAllowance(100000, 8)).toBe(12500));
  it('never goes negative', () => expect(dailyAllowance(-5000, 3)).toBe(0));
  it('reads stored thresholds', () => {
    expect(toThreshold('75')).toBe(75);
    expect(toThreshold('33')).toBe(90);
    expect(toThreshold(undefined)).toBe(90);
  });
});
