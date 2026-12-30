import { describe, expect, it } from '@jest/globals';

import { monthGrid, moveToDay } from '../dates';

describe('monthGrid', () => {
  it('starts weeks on Saturday', () => {
    const weeks = monthGrid(2026, 11);
    expect(weeks[0]).toEqual([null, null, null, 1, 2, 3, 4]);
    expect(weeks.every((w) => w.length === 7)).toBe(true);
    expect(weeks.flat().filter((d) => d !== null)).toHaveLength(31);
  });

  it('has no empty leading week when the 1st is a Saturday', () => {
    expect(monthGrid(2026, 7)[0]![0]).toBe(1);
  });
});

describe('moveToDay', () => {
  it('keeps the time of day', () => {
    const at = new Date(2026, 11, 20, 14, 35).getTime();
    expect(moveToDay(at, 2026, 10, 3)).toBe(new Date(2026, 10, 3, 14, 35).getTime());
  });
});
