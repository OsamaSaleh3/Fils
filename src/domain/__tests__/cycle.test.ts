import { describe, expect, it } from '@jest/globals';

import { addOneMonth, currentCycle, cycleHistory, cycleStarts, daysLeft } from '../cycle';

const d = (y: number, m: number, day: number, h = 0) => new Date(y, m - 1, day, h).getTime();

describe('addOneMonth', () => {
  it('keeps the day', () => expect(addOneMonth(d(2026, 11, 25))).toBe(d(2026, 12, 25)));
  it('clamps to month end', () => expect(addOneMonth(d(2027, 1, 31))).toBe(d(2027, 2, 28)));
  it('rolls the year', () => expect(addOneMonth(d(2026, 12, 20))).toBe(d(2027, 1, 20)));
});

describe('cycleStarts', () => {
  it('ignores a second salary within 20 days', () => {
    const starts = cycleStarts([d(2026, 11, 25, 9), d(2026, 12, 2), d(2026, 12, 24)]);
    expect(starts).toEqual([d(2026, 11, 25), d(2026, 12, 24)]);
  });
});

describe('currentCycle', () => {
  it('uses the calendar month before any salary', () => {
    const c = currentCycle(d(2026, 12, 20, 15), []);
    expect(c).toEqual({ start: d(2026, 12, 1), end: d(2027, 1, 1), estimatedEnd: false });
  });

  it('starts on the latest salary day', () => {
    const c = currentCycle(d(2026, 12, 20, 15), [d(2026, 11, 25, 10), d(2026, 12, 18, 8)]);
    expect(c.start).toBe(d(2026, 12, 18));
    expect(c.end).toBe(d(2027, 1, 18));
    expect(c.estimatedEnd).toBe(true);
  });

  it('ignores future-dated salaries', () => {
    const c = currentCycle(d(2026, 12, 10), [d(2026, 11, 25), d(2026, 12, 25)]);
    expect(c.start).toBe(d(2026, 11, 25));
  });

  it('stays open while the salary is late', () => {
    const c = currentCycle(d(2026, 12, 28, 12), [d(2026, 11, 25)]);
    expect(c.start).toBe(d(2026, 11, 25));
    expect(c.end).toBe(d(2026, 12, 29));
    expect(daysLeft(c, d(2026, 12, 28, 12))).toBe(1);
  });
});

describe('cycleHistory', () => {
  it('closes each cycle at the next salary', () => {
    const h = cycleHistory(d(2026, 12, 20), [d(2026, 10, 26), d(2026, 11, 25), d(2026, 12, 18)]);
    expect(h.map((c) => [c.start, c.end])).toEqual([
      [d(2026, 10, 26), d(2026, 11, 25)],
      [d(2026, 11, 25), d(2026, 12, 18)],
      [d(2026, 12, 18), d(2027, 1, 18)],
    ]);
  });
});

describe('daysLeft', () => {
  it('counts today', () => {
    const c = currentCycle(d(2026, 12, 20, 15), []);
    expect(daysLeft(c, d(2026, 12, 20, 15))).toBe(12);
  });
});
