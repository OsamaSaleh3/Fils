import { and, desc, eq, gte, lt } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';

import { db } from '@/db/client';
import { transactions, type Transaction } from '@/db/schema';
import type { Cycle } from '@/domain/cycle';

export function useCycleTransactions(cycle: Cycle): Transaction[] {
  const { data } = useLiveQuery(
    db
      .select()
      .from(transactions)
      .where(and(gte(transactions.occurredAt, cycle.start), lt(transactions.occurredAt, cycle.end)))
      .orderBy(desc(transactions.occurredAt), desc(transactions.id)),
    [cycle.start, cycle.end],
  );
  return data;
}

export function useTransaction(id: number): Transaction | undefined {
  const { data } = useLiveQuery(
    db.select().from(transactions).where(eq(transactions.id, id)).limit(1),
    [id],
  );
  return data[0];
}
