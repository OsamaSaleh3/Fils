import { WEEKDAYS } from './dates';
import type { Fils } from './money';

export type Frequency = 'monthly' | 'weekly';

export interface RecurringLike {
  frequency: Frequency;
  day: number;
  amountFils: Fils;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function dayStart(ms: number): Date {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function occurrenceOnOrAfter(r: RecurringLike, from: number): number {
  const d = dayStart(from);
  if (r.frequency === 'weekly') {
    const ahead = (r.day - d.getDay() + 7) % 7;
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + ahead).getTime();
  }
  const thisMonth = new Date(d.getFullYear(), d.getMonth(), r.day);
  if (thisMonth.getTime() >= d.getTime()) return thisMonth.getTime();
  return new Date(d.getFullYear(), d.getMonth() + 1, r.day).getTime();
}

function previousOccurrence(r: RecurringLike, due: number): number {
  const d = new Date(due);
  return r.frequency === 'weekly'
    ? new Date(d.getFullYear(), d.getMonth(), d.getDate() - 7).getTime()
    : new Date(d.getFullYear(), d.getMonth() - 1, r.day).getTime();
}

export function nextDue(
  r: RecurringLike,
  today: number,
  payments: readonly number[],
  since?: number,
): number {
  const due = occurrenceOnOrAfter(r, today);
  const missed = previousOccurrence(r, due);
  const paidAfter = (ms: number) => payments.filter((p) => dayStart(p).getTime() > ms).length;
  const after = occurrenceOnOrAfter(r, due + DAY_MS);

  if (since !== undefined && missed >= dayStart(since).getTime()) {
    const paid = paidAfter(previousOccurrence(r, missed));
    return paid === 0 ? missed : paid === 1 ? due : after;
  }
  return paidAfter(missed) > 0 ? after : due;
}

export function daysUntil(day: number, today: number): number {
  return Math.round((day - dayStart(today).getTime()) / DAY_MS);
}

export function monthlyEquivalent(r: RecurringLike): Fils {
  return r.frequency === 'monthly' ? r.amountFils : Math.round((r.amountFils * 52) / 12);
}

export function dueText(days: number): string {
  if (days < 0) {
    const late = -days;
    if (late === 1) return 'متأخر يوم';
    if (late === 2) return 'متأخر يومين';
    return late <= 10 ? `متأخر ${late} أيام` : `متأخر ${late} يوم`;
  }
  if (days === 0) return 'اليوم';
  if (days === 1) return 'بكرا';
  if (days === 2) return 'بعد يومين';
  return days <= 10 ? `بعد ${days} أيام` : `بعد ${days} يوم`;
}

export function frequencyText(r: Pick<RecurringLike, 'frequency' | 'day'>): string {
  return r.frequency === 'monthly' ? `شهري، يوم ${r.day}` : `أسبوعي، كل ${WEEKDAYS[r.day] ?? ''}`;
}
