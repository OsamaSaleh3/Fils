import { startOfDay } from './cycle';

export interface DayGroup<T> {
  dayStart: number;
  items: T[];
}

export function groupByDay<T extends { occurredAt: number }>(items: readonly T[]): DayGroup<T>[] {
  const groups: DayGroup<T>[] = [];
  for (const item of items) {
    const day = startOfDay(item.occurredAt);
    const last = groups[groups.length - 1];
    if (last && last.dayStart === day) last.items.push(item);
    else groups.push({ dayStart: day, items: [item] });
  }
  return groups;
}
