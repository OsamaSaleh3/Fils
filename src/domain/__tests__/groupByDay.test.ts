import { describe, expect, it } from '@jest/globals';

import { groupByDay } from '../groupByDay';

const at = (day: number, hour: number) => new Date(2026, 11, day, hour).getTime();

describe('groupByDay', () => {
  it('groups consecutive items by local day', () => {
    const items = [
      { id: 1, occurredAt: at(20, 22) },
      { id: 2, occurredAt: at(20, 1) },
      { id: 3, occurredAt: at(19, 23) },
      { id: 4, occurredAt: at(17, 9) },
    ];
    const groups = groupByDay(items);
    expect(groups.map((g) => g.items.map((i) => i.id))).toEqual([[1, 2], [3], [4]]);
    expect(groups[0]?.dayStart).toBe(new Date(2026, 11, 20).getTime());
  });

  it('returns nothing for no items', () => expect(groupByDay([])).toEqual([]));
});
