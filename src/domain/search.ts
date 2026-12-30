import type { Cycle } from './cycle';

export type SearchPeriod = 'month' | 'year' | 'all';

export function searchRange(
  period: SearchPeriod,
  cycle: Cycle,
  today: number,
): { from: number | null; to: number | null } {
  if (period === 'month') return { from: cycle.start, to: cycle.end };
  if (period === 'year') {
    const year = new Date(today).getFullYear();
    return { from: new Date(year, 0, 1).getTime(), to: new Date(year + 1, 0, 1).getTime() };
  }
  return { from: null, to: null };
}
