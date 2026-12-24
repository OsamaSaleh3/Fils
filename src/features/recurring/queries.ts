import { and, eq, gte, isNotNull } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';

import { db } from '@/db/client';
import { recurring, transactions, type Recurring } from '@/db/schema';
import { daysUntil, nextDue } from '@/domain/recurring';

export interface RecurringItem extends Recurring {
  dueAt: number;
  dueInDays: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const HISTORY_MS = 70 * DAY_MS;

const recurringQuery = db.select().from(recurring).where(eq(recurring.active, true));

export function useRecurring(today: number): RecurringItem[] {
  const { data: items } = useLiveQuery(recurringQuery);
  const from = today - HISTORY_MS;
  const { data: paid } = useLiveQuery(
    db
      .select({ recurringId: transactions.recurringId, occurredAt: transactions.occurredAt })
      .from(transactions)
      .where(and(isNotNull(transactions.recurringId), gte(transactions.occurredAt, from))),
    [from],
  );
  return useMemo(() => {
    const payments = new Map<number, number[]>();
    for (const p of paid) {
      if (p.recurringId === null) continue;
      const list = payments.get(p.recurringId) ?? [];
      list.push(p.occurredAt);
      payments.set(p.recurringId, list);
    }
    return items
      .map((r) => {
        const dueAt = nextDue(r, today, payments.get(r.id) ?? [], r.createdAt);
        return { ...r, dueAt, dueInDays: daysUntil(dueAt, today) };
      })
      .sort((a, b) => a.dueAt - b.dueAt);
  }, [items, paid, today]);
}
