import { asc, eq, inArray } from 'drizzle-orm';

import { db } from '@/db/client';
import { categories, transactions } from '@/db/schema';
import { CASH_CATEGORY_ID } from '@/domain/categories';
import { planCashSplit, type Allocation } from '@/domain/split';

export function splitCash(
  entryIds: readonly number[],
  allocations: readonly Allocation[],
  at: number = Date.now(),
): number {
  return db.transaction((tx) => {
    const entries = tx
      .select()
      .from(transactions)
      .where(inArray(transactions.id, [...entryIds]))
      .orderBy(asc(transactions.occurredAt), asc(transactions.id))
      .all();
    if (
      entries.length !== entryIds.length ||
      entries.some((e) => e.categoryId !== CASH_CATEGORY_ID)
    ) {
      throw new Error('Not a cash expense');
    }
    const plan = planCashSplit(entries, allocations);
    if (!plan) throw new Error('Invalid split');

    const labels = new Map(
      tx
        .select({ id: categories.id, label: categories.label })
        .from(categories)
        .all()
        .map((c) => [c.id, c.label]),
    );
    const byId = new Map(entries.map((e) => [e.id, e]));
    for (const entry of plan) {
      const cash = byId.get(entry.id)!;
      for (const part of entry.parts) {
        tx.insert(transactions)
          .values({
            type: 'expense',
            amountFils: part.amountFils,
            categoryId: part.categoryId,
            name: `${cash.name} · ${labels.get(part.categoryId) ?? ''}`,
            occurredAt: at,
            source: 'split',
            smsId: cash.smsId,
          })
          .run();
      }
      if (entry.remainder > 0) {
        tx.update(transactions)
          .set({ amountFils: entry.remainder, updatedAt: Date.now() })
          .where(eq(transactions.id, cash.id))
          .run();
      } else {
        tx.delete(transactions).where(eq(transactions.id, cash.id)).run();
      }
    }
    const total = entries.reduce((s, e) => s + e.amountFils, 0);
    return total - allocations.reduce((s, a) => s + a.amountFils, 0);
  });
}
