import { and, eq, gte, lt, sql } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { createContext, createElement, useContext, useMemo, type ReactNode } from 'react';

import { db } from '@/db/client';
import { transactions } from '@/db/schema';
import {
  budgetAlert,
  budgetLine,
  toThreshold,
  type AlertThreshold,
  type BudgetLine,
} from '@/domain/budget';
import { OTHER_CATEGORY_ID } from '@/domain/categories';
import type { Cycle } from '@/domain/cycle';
import type { Fils } from '@/domain/money';
import { useCategories } from '@/features/categories/useCategories';
import { useCurrentCycle } from '@/features/cycle/useCurrentCycle';
import { useSetting } from '@/features/settings/settings';

export function useCategorySpend(cycle: Cycle): ReadonlyMap<string, Fils> {
  const { data } = useLiveQuery(
    db
      .select({
        categoryId: transactions.categoryId,
        total: sql<number>`sum(${transactions.amountFils})`,
      })
      .from(transactions)
      .where(
        and(
          eq(transactions.type, 'expense'),
          gte(transactions.occurredAt, cycle.start),
          lt(transactions.occurredAt, cycle.end),
        ),
      )
      .groupBy(transactions.categoryId),
    [cycle.start, cycle.end],
  );
  return useMemo(() => new Map(data.map((r) => [r.categoryId ?? '', r.total])), [data]);
}

export interface Budgets {
  cycle: Cycle;
  today: number;
  threshold: AlertThreshold;
  lines: BudgetLine[];
  spent: Fils;
  budget: Fils;
}

interface BudgetsState extends Budgets {
  alert: string | null;
}

const BudgetsContext = createContext<BudgetsState | null>(null);

export function BudgetsProvider({ children }: { children: ReactNode }) {
  const { cycle, today } = useCurrentCycle();
  const { all } = useCategories();
  const spend = useCategorySpend(cycle);
  const threshold = toThreshold(useSetting('alertThreshold'));

  const value = useMemo(() => {
    const lines = all
      .filter((c) => !c.system && c.id !== OTHER_CATEGORY_ID)
      .map((c) => budgetLine(c, spend.get(c.id) ?? 0, threshold));
    let spent = 0;
    for (const v of spend.values()) spent += v;
    const budget = lines.reduce((s, l) => s + (l.limitFils ?? 0), 0);
    return { cycle, today, threshold, lines, spent, budget, alert: budgetAlert(lines) };
  }, [all, spend, threshold, cycle, today]);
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
