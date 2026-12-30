import type { Cycle } from './cycle';

export const MONTHS = [
  'كانون الثاني',
  'شباط',
  'آذار',
  'نيسان',
  'أيار',
  'حزيران',
  'تموز',
  'آب',
  'أيلول',
  'تشرين الأول',
  'تشرين الثاني',
  'كانون الأول',
] as const;

export const WEEKDAYS = [
  'الأحد',
  'الاثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
] as const;

export function monthName(ms: number): string {
  return MONTHS[new Date(ms).getMonth()] ?? '';
}

export function cycleLabel(cycle: Cycle): string {
  const start = new Date(cycle.start);
  if (start.getDate() === 1 && !cycle.estimatedEnd) {
    return `${monthName(cycle.start)} ${start.getFullYear()}`;
  }
  const last = new Date(cycle.end - 1);
  return `${start.getDate()} ${monthName(cycle.start)} – ${last.getDate()} ${monthName(last.getTime())}`;
}

export function cycleLabelShort(cycle: Cycle): string {
  const start = new Date(cycle.start);
  if (start.getDate() === 1 && !cycle.estimatedEnd)
    return `${start.getMonth() + 1}/${start.getFullYear()}`;
  const last = new Date(cycle.end - 1);
  return `${start.getDate()}/${start.getMonth() + 1} – ${last.getDate()}/${last.getMonth() + 1}`;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function dayLabel(dayStart: number, today: number): string {
  const diff = Math.round((today - dayStart) / DAY_MS);
  if (diff === 0) return 'اليوم';
  if (diff === 1) return 'أمس';
  const d = new Date(dayStart);
  const year = d.getFullYear() === new Date(today).getFullYear() ? '' : ` ${d.getFullYear()}`;
  return `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${monthName(dayStart)}${year}`;
}

export function timeLabel(ms: number): string {
  const d = new Date(ms);
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${h % 12 || 12}:${m} ${h < 12 ? 'ص' : 'م'}`;
}

export function whenLabel(ms: number, today: number): string {
  const d = new Date(ms);
  const day = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return day === today ? timeLabel(ms) : dayLabel(day, today);
}

export function daysText(n: number): string {
  if (n === 1) return 'يوم واحد';
  if (n === 2) return 'يومين';
  if (n >= 3 && n <= 10) return `${n} أيام`;
  return `${n} يوم`;
}

export const WEEK_START = 6;

export function monthGrid(year: number, month: number): (number | null)[][] {
  const lead = (new Date(year, month, 1).getDay() - WEEK_START + 7) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [...Array<null>(lead).fill(null)];
  for (let d = 1; d <= days; d++) cells.push(d);
  while (cells.length % 7) cells.push(null);
  const weeks: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

export function moveToDay(ms: number, year: number, month: number, day: number): number {
  const t = new Date(ms);
  return new Date(
    year,
    month,
    day,
    t.getHours(),
    t.getMinutes(),
    t.getSeconds(),
    t.getMilliseconds(),
  ).getTime();
}
