import { and, eq, gte, lt, ne, sql } from 'drizzle-orm';
import { createContext, createElement, useContext, useMemo, type ReactNode } from 'react';

import { db } from '@/db/client';
import { useLiveQuery } from '@/db/live';
import { transactions } from '@/db/schema';
import {
  budgetAlert,
  budgetLine,
  toThreshold,
  type AlertThreshold,
  type BudgetLine,
} from '@/domain/budget';
import { CASH_CATEGORY_ID, OTHER_CATEGORY_ID } from '@/domain/categories';
import type { Cycle } from '@/domain/cycle';
import type { Fils } from '@/domain/money';
import { useCategories } from '@/features/categories/useCategories';
import { useCurrentCycle } from '@/features/cycle/useCurrentCycle';
import { useSetting } from '@/features/settings/settings';

export const spentInRange = (start: number, end: number) =>
  and(
    eq(transactions.type, 'expense'),
    ne(transactions.categoryId, CASH_CATEGORY_ID),
    gte(transactions.occurredAt, start),
    lt(transactions.occurredAt, end),
  );

export function useCategorySpend(cycle: Cycle): {
  spend: ReadonlyMap<string, Fils>;
  ready: boolean;
} {
  const { data, ready } = useLiveQuery(
    db
      .select({
        categoryId: transactions.categoryId,
        total: sql<number>`sum(${transactions.amountFils})`,
      })
      .from(transactions)
      .where(spentInRange(cycle.start, cycle.end))
      .groupBy(transactions.categoryId),
    [cycle.start, cycle.end],
  );
  const spend = useMemo(() => new Map(data.map((r) => [r.categoryId ?? '', r.total])), [data]);
  return { spend, ready };
}

export interface Budgets {
  cycle: Cycle;
  today: number;
  threshold: AlertThreshold;
  lines: BudgetLine[];
  spent: Fils;
  budget: Fils;
  ready: boolean;
}

export function useBudgetsFor(cycle: Cycle, today: number): Budgets {
  const { all } = useCategories();
  const { spend, ready } = useCategorySpend(cycle);
  const threshold = toThreshold(useSetting('alertThreshold'));

  return useMemo(() => {
    const lines = all
      .filter((c) => !c.system && c.id !== OTHER_CATEGORY_ID)
      .map((c) => budgetLine(c, spend.get(c.id) ?? 0, threshold));
    let spent = 0;
    for (const v of spend.values()) spent += v;
    const budget = lines.reduce((s, l) => s + (l.limitFils ?? 0), 0);
    return { cycle, today, threshold, lines, spent, budget, ready };
  }, [all, spend, threshold, cycle, today, ready]);
}

interface BudgetsState extends Budgets {
  alert: string | null;
}

const BudgetsContext = createContext<BudgetsState | null>(null);

export function BudgetsProvider({ children }: { children: ReactNode }) {
  const { cycle, today, ready: cycleReady } = useCurrentCycle();
  const budgets = useBudgetsFor(cycle, today);
  const value = useMemo(() => {
    const ready = cycleReady && budgets.ready;
    return { ...budgets, ready, alert: ready ? budgetAlert(budgets.lines) : null };
  }, [budgets, cycleReady]);
  return createElement(BudgetsContext.Provider, { value }, children);
}

export function useBudgets(): BudgetsState {
  const state = useContext(BudgetsContext);
  if (!state) throw new Error('useBudgets must be used inside BudgetsProvider');
  return state;
}

export function useBudgetAlert(): string | null {
  return useBudgets().alert;
}
