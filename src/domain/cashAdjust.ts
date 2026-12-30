import type { Fils } from './money';

export interface CashTx {
  type: 'expense' | 'income';
  source: string;
  amountFils: Fils;
  smsId: number | null;
}

export interface CashRow {
  id: number;
  amountFils: Fils;
  smsId: number | null;
}

export type CashPlan =
  | { ok: true; updates: { id: number; amountFils: Fils }[]; insert: Fils }
  | { ok: false; available: Fils };

export function paidFromCash(t: CashTx | null): Fils {
  return t && t.source === 'split' && t.type === 'expense' ? t.amountFils : 0;
}

export function cashChange(before: CashTx | null, after: CashTx | null): Fils {
  return paidFromCash(before) - paidFromCash(after);
}

export function planCashAdjust(
  rows: readonly CashRow[],
  change: Fils,
  smsId: number | null,
): CashPlan {
  if (change === 0) return { ok: true, updates: [], insert: 0 };
  const same = smsId === null ? [] : rows.filter((r) => r.smsId === smsId);

  if (change > 0) {
    const target = same[0] ?? rows[rows.length - 1];
    return target
      ? {
          ok: true,
          updates: [{ id: target.id, amountFils: target.amountFils + change }],
          insert: 0,
        }
      : { ok: true, updates: [], insert: change };
  }

  const available = rows.reduce((s, r) => s + r.amountFils, 0);
  let need = -change;
  if (need > available) return { ok: false, available };
  const updates: { id: number; amountFils: Fils }[] = [];
  for (const row of [...same, ...rows.filter((r) => !same.includes(r))]) {
    if (need === 0) break;
    const take = Math.min(need, row.amountFils);
    updates.push({ id: row.id, amountFils: row.amountFils - take });
    need -= take;
  }
  return { ok: true, updates, insert: 0 };
}

export class NotEnoughCashError extends Error {
  constructor(readonly available: Fils) {
    super(`Not enough cash: ${available} available`);
    this.name = 'NotEnoughCashError';
  }
}
