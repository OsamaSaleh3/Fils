import { describe, expect, it } from '@jest/globals';

import { cycleLabel, cycleLabelShort, dayLabel, daysText } from '../dates';

const d = (y: number, m: number, day: number) => new Date(y, m - 1, day).getTime();
const today = d(2026, 12, 20);

describe('dayLabel', () => {
  it('says today and yesterday', () => {
    expect(dayLabel(today, today)).toBe('اليوم');
    expect(dayLabel(d(2026, 12, 19), today)).toBe('أمس');
  });
  it('names older days', () =>
    expect(dayLabel(d(2026, 12, 14), today)).toBe('الاثنين 14 كانون الأول'));
  it('adds the year for another year', () =>
    expect(dayLabel(d(2025, 12, 31), today)).toBe('الأربعاء 31 كانون الأول 2025'));
});

describe('cycleLabel', () => {
  it('shows a calendar month', () =>
    expect(cycleLabel({ start: d(2026, 12, 1), end: d(2027, 1, 1), estimatedEnd: false })).toBe(
      'كانون الأول 2026',
    ));
  it('shows a salary cycle range', () =>
    expect(cycleLabel({ start: d(2026, 11, 25), end: d(2026, 12, 25), estimatedEnd: true })).toBe(
      '25 تشرين الثاني – 24 كانون الأول',
    ));
});

describe('daysText', () => {
  it.each([
    [1, 'يوم واحد'],
    [2, 'يومين'],
    [5, '5 أيام'],
    [11, '11 يوم'],
  ])('%d → %s', (n, text) => expect(daysText(n)).toBe(text));
});

describe('cycleLabelShort', () => {
  it('is day/month for a salary month', () => {
    expect(
      cycleLabelShort({ start: d(2026, 12, 23), end: d(2027, 1, 23), estimatedEnd: true }),
    ).toBe('23/12 – 22/1');
  });

  it('is month/year for a calendar month', () => {
    expect(
      cycleLabelShort({ start: d(2026, 12, 1), end: d(2027, 1, 1), estimatedEnd: false }),
    ).toBe('12/2026');
  });
});
