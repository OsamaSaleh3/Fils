import { and, asc, desc, eq, gte, isNotNull, sql } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';

import { db } from '@/db/client';
import { merchantRules, smsMessages, transactions } from '@/db/schema';
import { CASH_CATEGORY_ID } from '@/domain/categories';
import { REFUND_WINDOW_MS } from '@/domain/sms/matching';

const pendingQuery = db
  .select()
  .from(smsMessages)
  .where(eq(smsMessages.status, 'pending'))
  .orderBy(desc(smsMessages.receivedAt), desc(smsMessages.id));

export function usePendingSms() {
  return useLiveQuery(pendingQuery).data;
}

const pendingCountQuery = db
  .select({ n: sql<number>`count(*)` })
  .from(smsMessages)
  .where(eq(smsMessages.status, 'pending'));

export function usePendingSmsCount(): number {
  return useLiveQuery(pendingCountQuery).data[0]?.n ?? 0;
}

const rulesQuery = db.select().from(merchantRules);

export function useMerchantRules() {
  return useLiveQuery(rulesQuery).data;
}

export function useMatchableExpenses(today: number) {
  const since = today - REFUND_WINDOW_MS;
  return useLiveQuery(
    db
      .select({
        id: transactions.id,
        name: transactions.name,
        amountFils: transactions.amountFils,
        merchantRaw: transactions.merchantRaw,
        occurredAt: transactions.occurredAt,
      })
      .from(transactions)
      .where(
        and(
          eq(transactions.type, 'expense'),
          isNotNull(transactions.merchantRaw),
          gte(transactions.occurredAt, since),
        ),
      ),
    [since],
  ).data;
}

const cashQuery = db
  .select({
    id: transactions.id,
    amountFils: transactions.amountFils,
    name: transactions.name,
    occurredAt: transactions.occurredAt,
  })
  .from(transactions)
  .where(eq(transactions.categoryId, CASH_CATEGORY_ID))
  .orderBy(asc(transactions.occurredAt), asc(transactions.id));

export type CashEntryRow = Awaited<ReturnType<typeof cashQuery.all>>[number];

export function useCashEntries(): CashEntryRow[] {
  return useLiveQuery(cashQuery).data;
}

export function useUncategorizedCash(): { total: number; count: number } {
  const rows = useCashEntries();
  return { total: rows.reduce((s, r) => s + r.amountFils, 0), count: rows.length };
}
