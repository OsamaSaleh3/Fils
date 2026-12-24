import { addOneMonth } from './cycle';
import { formatFils, type Fils } from './money';

export const GOAL_MONTHS = [1, 3, 6, 12] as const;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export function monthsText(n: number): string {
  if (n === 1) return 'شهر';
  return n <= 10 ? `${n} أشهر` : `${n} شهر`;
}

export function deadline(createdAt: number, months: number): number {
  let t = createdAt;
  for (let i = 0; i < months; i++) t = addOneMonth(t);
  return t;
}

export function weeksLeft(createdAt: number, months: number, now: number): number {
  return Math.max(1, Math.round((deadline(createdAt, months) - now) / WEEK_MS));
}

export function weeklyNeed(remainingFils: Fils, weeks: number): Fils {
  return Math.ceil(Math.max(0, remainingFils) / Math.max(1, weeks));
}

export function weeksInMonths(months: number): number {
  return Math.max(1, Math.round(months * 4.345));
}

export interface GoalLike {
  targetFils: Fils;
  savedFils: Fils;
  targetMonths: number;
  createdAt: number;
}

export function goalProgress(g: GoalLike): number {
  return g.targetFils > 0 ? Math.min(1, g.savedFils / g.targetFils) : 0;
}

export function goalHint(g: GoalLike, now: number): string {
  if (g.savedFils >= g.targetFils) return 'وصلت الهدف';
  const end = deadline(g.createdAt, g.targetMonths);
  if (now >= end) return `فات الموعد، باقي ${formatFils(g.targetFils - g.savedFils)}`;
  const weeks = weeksLeft(g.createdAt, g.targetMonths, now);
  const need = weeklyNeed(g.targetFils - g.savedFils, weeks);
  return `وفّر ${formatFils(need)} بالأسبوع لتوصله بالموعد`;
}

const MONTH_MS = 30.44 * 24 * 60 * 60 * 1000;

export function monthsLeft(createdAt: number, months: number, now: number): number {
  return Math.max(1, Math.round((deadline(createdAt, months) - now) / MONTH_MS));
}

export function suggestedMonthly(g: GoalLike, now: number): Fils {
  const remaining = Math.max(0, g.targetFils - g.savedFils);
  return Math.ceil(remaining / monthsLeft(g.createdAt, g.targetMonths, now));
}

export function salaryDeposit(
  g: Pick<GoalLike, 'targetFils' | 'savedFils'> & { monthlyFils: Fils | null },
): Fils {
  if (!g.monthlyFils || g.monthlyFils <= 0) return 0;
  return Math.max(0, Math.min(g.monthlyFils, g.targetFils - g.savedFils));
}
