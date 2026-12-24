import { describe, expect, it } from '@jest/globals';

import { daysUntil, dueText, frequencyText, monthlyEquivalent, nextDue } from '../recurring';

const at = (m: number, d: number) => new Date(2026, m, d).getTime();
const monthly = (day: number) => ({ frequency: 'monthly' as const, day, amountFils: 10000 });
const weekly = (day: number) => ({ frequency: 'weekly' as const, day, amountFils: 12000 });

describe('nextDue', () => {
  const today = at(11, 22);

  it('finds the day later this month', () =>
    expect(nextDue(monthly(25), today, [])).toBe(at(11, 25)));
  it('rolls to next month when the day passed', () =>
    expect(nextDue(monthly(5), today, [])).toBe(at(12, 5)));
  it('is today on the due day', () => expect(nextDue(monthly(22), today, [])).toBe(today));
  it('moves on once paid on the day', () =>
    expect(nextDue(monthly(22), today, [today])).toBe(at(12, 22)));
  it('counts an early payment', () =>
    expect(nextDue(monthly(25), today, [at(11, 20)])).toBe(at(12, 25)));
  it('ignores last period’s payment', () =>
    expect(nextDue(monthly(25), today, [at(10, 25)])).toBe(at(11, 25)));
  it('finds the next weekday', () => expect(nextDue(weekly(4), today, [])).toBe(at(11, 24)));
  it('weekly paid today moves a week', () =>
    expect(nextDue(weekly(2), today, [today])).toBe(at(11, 29)));

  const since = at(9, 1);
  it('stays overdue when the due day passed unpaid', () =>
    expect(nextDue(monthly(5), today, [], since)).toBe(at(11, 5)));
  it('stays overdue when only an older period was paid', () =>
    expect(nextDue(monthly(5), today, [at(10, 5)], since)).toBe(at(11, 5)));
  it('a late payment clears it', () =>
    expect(nextDue(monthly(5), today, [at(11, 10)], since)).toBe(at(12, 5)));
  it('a late payment does not also cover next month', () =>
    expect(nextDue(monthly(25), today, [at(11, 20)], since)).toBe(at(11, 25)));
  it('a late and an early payment cover both', () =>
    expect(nextDue(monthly(25), today, [at(10, 28), at(11, 20)], since)).toBe(at(12, 25)));
  it('is not overdue for a day before the commitment existed', () =>
    expect(nextDue(monthly(5), today, [], at(11, 15))).toBe(at(12, 5)));
  it('weekly: a missed week is overdue', () =>
    expect(nextDue(weekly(0), today, [], since)).toBe(at(11, 20)));
});

describe('text and totals', () => {
  it('says how late a payment is', () => {
    expect(dueText(-1)).toBe('متأخر يوم');
    expect(dueText(-2)).toBe('متأخر يومين');
    expect(dueText(-5)).toBe('متأخر 5 أيام');
    expect(dueText(-17)).toBe('متأخر 17 يوم');
  });

  it('counts days', () => expect(daysUntil(at(11, 25), at(11, 22))).toBe(3));
  it('says when', () => {
    expect(dueText(0)).toBe('اليوم');
    expect(dueText(1)).toBe('بكرا');
    expect(dueText(4)).toBe('بعد 4 أيام');
    expect(dueText(14)).toBe('بعد 14 يوم');
  });
  it('describes frequency', () => {
    expect(frequencyText(monthly(5))).toBe('شهري، يوم 5');
    expect(frequencyText(weekly(5))).toBe('أسبوعي، كل الجمعة');
  });
  it('spreads weekly over the month', () => expect(monthlyEquivalent(weekly(1))).toBe(52000));
});
