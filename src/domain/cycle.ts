export const MIN_CYCLE_DAYS = 20;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface Cycle {
  start: number;
  end: number;
  estimatedEnd: boolean;
}

export function startOfDay(ms: number): number {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

export function addOneMonth(ms: number): number {
  const d = new Date(ms);
  const day = d.getDate();
  const lastDayOfNext = new Date(d.getFullYear(), d.getMonth() + 2, 0).getDate();
  return new Date(d.getFullYear(), d.getMonth() + 1, Math.min(day, lastDayOfNext)).getTime();
}

function startOfMonth(ms: number): number {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), 1).getTime();
}

function daysBetween(a: number, b: number): number {
  return Math.round((startOfDay(b) - startOfDay(a)) / DAY_MS);
}

export function cycleStarts(salaryTimes: readonly number[]): number[] {
  const sorted = [...salaryTimes].map(startOfDay).sort((a, b) => a - b);
  const starts: number[] = [];
  for (const t of sorted) {
    const last = starts[starts.length - 1];
    if (last === undefined || daysBetween(last, t) >= MIN_CYCLE_DAYS) starts.push(t);
  }
  return starts;
}

export function currentCycle(now: number, salaryTimes: readonly number[]): Cycle {
  const starts = cycleStarts(salaryTimes).filter((s) => s <= now);
  const start = starts[starts.length - 1];
  if (start === undefined) {
    const monthStart = startOfMonth(now);
    return { start: monthStart, end: addOneMonth(monthStart), estimatedEnd: false };
  }
  const end = addOneMonth(start);
  return { start, end: Math.max(end, startOfDay(now) + DAY_MS), estimatedEnd: true };
}

export function cycleHistory(now: number, salaryTimes: readonly number[]): Cycle[] {
  const starts = cycleStarts(salaryTimes).filter((s) => s <= now);
  const cycles: Cycle[] = [];
  starts.forEach((start, i) => {
    const next = starts[i + 1];
    if (next !== undefined) cycles.push({ start, end: next, estimatedEnd: false });
  });
  cycles.push(currentCycle(now, salaryTimes));
  return cycles;
}

export function daysLeft(cycle: Cycle, now: number): number {
  return Math.max(1, daysBetween(now, cycle.end));
}
