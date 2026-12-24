import { and, eq, gte, lt, sql } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';

import { db } from '@/db/client';
import { transactions } from '@/db/schema';
import type { Cycle } from '@/domain/cycle';
import type { Fils } from '@/domain/money';

export interface Period {
  cycle: Cycle;
  total: Fils;
  byCategory: { categoryId: string; fils: Fils }[];
}

export function usePeriods(cycles: readonly Cycle[]): Period[] {
  const first = cycles[0]?.start ?? 0;
  const last = cycles[cycles.length - 1]?.end ?? 0;
  const key = cycles.map((c) => c.start).join(',') + `|${last}`;

  const bucket = sql<number>`case ${sql.join(
    cycles.map(
      (c, i) =>
        sql`when ${transactions.occurredAt} >= ${c.start} and ${transactions.occurredAt} < ${c.end} then ${i}`,
    ),
    sql` `,
  )} else -1 end`;

  const { data } = useLiveQuery(
    db
      .select({
        bucket,
        categoryId: transactions.categoryId,
        total: sql<number>`sum(${transactions.amountFils})`,
      })
      .from(transactions)
      .where(
        and(
          eq(transactions.type, 'expense'),
          gte(transactions.occurredAt, first),
          lt(transactions.occurredAt, last),
        ),
      )
      .groupBy(bucket, transactions.categoryId),
    [key],
  );

  return useMemo(() => {
    const periods: Period[] = cycles.map((cycle) => ({ cycle, total: 0, byCategory: [] }));
    for (const row of data) {
      const p = periods[row.bucket];
      if (!p) continue;
      p.total += row.total;
      p.byCategory.push({ categoryId: row.categoryId ?? '', fils: row.total });
    }
    return periods;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, key]);
}
