import { describe, expect, it } from '@jest/globals';

import { searchRange } from '../search';

const at = (y: number, m: number, d: number) => new Date(y, m, d).getTime();
const cycle = { start: at(2026, 11, 23), end: at(2027, 0, 23), estimatedEnd: true };

describe('searchRange', () => {
  it('"this year" is the calendar year of today, even when the salary month ends next year', () => {
    expect(searchRange('year', cycle, at(2026, 11, 30))).toEqual({
      from: at(2026, 0, 1),
      to: at(2027, 0, 1),
    });
  });

  it('"this year" follows today into January', () => {
    expect(searchRange('year', cycle, at(2027, 0, 5))).toEqual({
      from: at(2027, 0, 1),
      to: at(2028, 0, 1),
    });
  });

  it('"this month" is the salary month', () => {
    expect(searchRange('month', cycle, at(2026, 11, 30))).toEqual({
      from: cycle.start,
      to: cycle.end,
    });
  });

  it('"all time" has no bounds', () => {
    expect(searchRange('all', cycle, at(2026, 11, 30))).toEqual({ from: null, to: null });
  });
});
