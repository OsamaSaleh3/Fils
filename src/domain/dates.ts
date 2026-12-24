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
