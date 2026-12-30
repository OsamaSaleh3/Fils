import { and, gte, lt, sql } from 'drizzle-orm';
import { useLiveQuery } from '@/db/live';

import { db } from '@/db/client';
import { transactions } from '@/db/schema';
import { CASH_CATEGORY_ID } from '@/domain/categories';
import type { Cycle } from '@/domain/cycle';
import type { Fils } from '@/domain/money';
import { useBudgets } from '@/features/budgets/queries';

export interface CycleSummary {
  spent: Fils;
  income: Fils;
  budget: Fils;
}

export function useCycleSummary(cycle: Cycle): CycleSummary {
  const { data: totals } = useLiveQuery(
    db
      .select({
        spent: sql<number>`coalesce(sum(case when ${transactions.type} = 'expense' and ${transactions.categoryId} <> ${CASH_CATEGORY_ID} then ${transactions.amountFils} end), 0)`,
        income: sql<number>`coalesce(sum(case when ${transactions.type} = 'income' then ${transactions.amountFils} end), 0)`,
      })
      .from(transactions)
      .where(
        and(gte(transactions.occurredAt, cycle.start), lt(transactions.occurredAt, cycle.end)),
      ),
    [cycle.start, cycle.end],
  );
  const { budget } = useBudgets();

  return {
    spent: totals[0]?.spent ?? 0,
    income: totals[0]?.income ?? 0,
    budget,
  };
}
