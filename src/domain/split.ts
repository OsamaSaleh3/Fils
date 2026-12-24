import type { Fils } from './money';

export interface Allocation {
  categoryId: string;
  amountFils: Fils;
}

export interface SplitPlan {
  parts: Allocation[];
  remainder: Fils;
}

export function planSplit(total: Fils, allocations: readonly Allocation[]): SplitPlan | null {
  const merged = new Map<string, Fils>();
  for (const a of allocations) {
    if (!Number.isInteger(a.amountFils) || a.amountFils <= 0) return null;
    merged.set(a.categoryId, (merged.get(a.categoryId) ?? 0) + a.amountFils);
  }
  const used = [...merged.values()].reduce((s, v) => s + v, 0);
  if (used === 0 || used > total) return null;
  return {
    parts: [...merged].map(([categoryId, amountFils]) => ({ categoryId, amountFils })),
    remainder: total - used,
  };
}

export interface CashEntry {
  id: number;
  amountFils: Fils;
}

export interface EntrySplit {
  id: number;
  parts: Allocation[];
  remainder: Fils;
}

export function planCashSplit(
  entries: readonly CashEntry[],
  allocations: readonly Allocation[],
): EntrySplit[] | null {
  const total = entries.reduce((s, e) => s + e.amountFils, 0);
  const plan = planSplit(total, allocations);
  if (!plan) return null;

  const left = entries.map((e) => ({
    id: e.id,
    left: e.amountFils,
    parts: new Map<string, Fils>(),
  }));
  let i = 0;
  for (const part of plan.parts) {
    let need = part.amountFils;
    while (need > 0) {
      const entry = left[i];
      if (!entry) return null;
      const take = Math.min(need, entry.left);
      if (take > 0) {
        entry.parts.set(part.categoryId, (entry.parts.get(part.categoryId) ?? 0) + take);
        entry.left -= take;
        need -= take;
      }
      if (entry.left === 0) i++;
    }
  }
  return left
    .filter((e) => e.parts.size > 0)
    .map((e) => ({
      id: e.id,
      parts: [...e.parts].map(([categoryId, amountFils]) => ({ categoryId, amountFils })),
      remainder: e.left,
    }));
}
