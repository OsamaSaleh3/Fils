import { formatFils, type Fils } from './money';

export const ALERT_THRESHOLDS = [75, 90, 100] as const;
export type AlertThreshold = (typeof ALERT_THRESHOLDS)[number];

export function toThreshold(value: string | undefined): AlertThreshold {
  const n = Number(value);
  return (ALERT_THRESHOLDS as readonly number[]).includes(n) ? (n as AlertThreshold) : 90;
}

export type BudgetStatus = 'none' | 'ok' | 'near' | 'over';

export interface BudgetLine {
  categoryId: string;
  label: string;
  spentFils: Fils;
  limitFils: Fils | null;
  ratio: number;
  status: BudgetStatus;
}

export function budgetLine(
  category: { id: string; label: string; limitFils: Fils | null },
  spentFils: Fils,
  threshold: AlertThreshold,
): BudgetLine {
  const limit = category.limitFils && category.limitFils > 0 ? category.limitFils : null;
  const ratio = limit ? spentFils / limit : 0;
  const status: BudgetStatus = !limit
    ? 'none'
    : spentFils > limit
      ? 'over'
      : ratio * 100 >= threshold
        ? 'near'
        : 'ok';
  return {
    categoryId: category.id,
    label: category.label,
    spentFils,
    limitFils: limit,
    ratio,
    status,
  };
}

export function sortLines(lines: readonly BudgetLine[]): BudgetLine[] {
  return [...lines].sort((a, b) => Number(b.limitFils !== null) - Number(a.limitFils !== null));
}

export function lineNote(line: BudgetLine): string {
  if (line.limitFils === null) return 'بدون حد، اكبس لتحدد';
  const diff = Math.abs(line.limitFils - line.spentFils);
  if (line.status === 'over') return `متجاوز بـ ${formatFils(diff)}`;
  if (line.status === 'near') return `قربت، باقي ${formatFils(diff)}`;
  return `باقي ${formatFils(diff)}`;
}

export function budgetAlert(lines: readonly BudgetLine[]): string | null {
  const over = lines
    .filter((l) => l.status === 'over')
    .sort((a, b) => b.spentFils - b.limitFils! - (a.spentFils - a.limitFils!))[0];
  if (over)
    return `${over.label} تجاوزت حدها بـ ${formatFils(over.spentFils - over.limitFils!)} د.أ`;
  const near = lines.filter((l) => l.status === 'near').sort((a, b) => b.ratio - a.ratio)[0];
  if (near) return `${near.label} وصلت ${Math.round(near.ratio * 100)}% من حدها`;
  return null;
}

export function dailyAllowance(remainingFils: Fils, daysLeft: number): Fils {
  return Math.max(0, Math.floor(remainingFils / Math.max(1, daysLeft)));
}

export function alertFlags(lines: readonly BudgetLine[]): string[] {
  return lines
    .filter((l) => l.status === 'near' || l.status === 'over')
    .map((l) => `${l.categoryId}:${l.status}`)
    .sort();
}

const FLAG = /^[^:|,]+:(near|over)$/;

export function alertDecision(
  stored: string | undefined,
  cycleStart: number,
  flags: readonly string[],
): { notify: boolean; store: string } {
  const [storedCycle, storedFlags = ''] = (stored ?? '').split('|');
  const sameCycle = storedCycle === String(cycleStart);
  const legacy =
    sameCycle && storedFlags !== '' && !storedFlags.split(',').every((f) => FLAG.test(f));
  const seen = new Set(
    sameCycle && !legacy ? storedFlags.split(',').filter(Boolean) : legacy ? flags : [],
  );
  const notify = flags.some((f) => !seen.has(f));
  const all = [...new Set([...seen, ...flags])].sort();
  return { notify, store: `${cycleStart}|${all.join(',')}` };
}
