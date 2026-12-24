import { and, eq, ne, sql } from 'drizzle-orm';

import { db } from '@/db/client';
import { merchantRules, transactions } from '@/db/schema';
import { CASH_CATEGORY_ID } from '@/domain/categories';
import { merchantPattern } from '@/domain/sms/merchants';
import { insertSmsExpense } from '@/features/sms/repository';

function matchesPattern(pattern: string) {
  return and(
    eq(transactions.type, 'expense'),
    ne(transactions.categoryId, CASH_CATEGORY_ID),
    sql`substr(upper(${transactions.merchantRaw}), 1, ${pattern.length}) = ${pattern}`,
  );
}

export function countPastMatches(raw: string, excludeExpenseId: number | null): number {
  const pattern = merchantPattern(raw);
  const row = db
    .select({ n: sql<number>`count(*)` })
    .from(transactions)
    .where(
      excludeExpenseId === null
        ? matchesPattern(pattern)
        : and(matchesPattern(pattern), ne(transactions.id, excludeExpenseId)),
    )
    .get();
  return row?.n ?? 0;
}

export interface MerchantEdit {
  raw: string;
  displayName: string;
  categoryId: string;
  applyToFuture: boolean;
  applyToPast: boolean;
  expenseId: number | null;
  smsId: number | null;
}

export function saveMerchant(edit: MerchantEdit): void {
  const name = edit.displayName.trim();
  if (!name) throw new Error('Merchant name is required');
  const pattern = merchantPattern(edit.raw);
  const now = Date.now();

  db.transaction((tx) => {
    if (edit.applyToFuture) {
      tx.insert(merchantRules)
        .values({ pattern, matchMode: 'prefix', displayName: name, categoryId: edit.categoryId })
        .onConflictDoUpdate({
          target: merchantRules.pattern,
          set: { displayName: name, categoryId: edit.categoryId, updatedAt: now },
        })
        .run();
    }
    if (edit.expenseId !== null) {
      tx.update(transactions)
        .set({ name, categoryId: edit.categoryId, updatedAt: now })
        .where(eq(transactions.id, edit.expenseId))
        .run();
    }
    if (edit.applyToPast) {
      tx.update(transactions)
        .set({ name, categoryId: edit.categoryId, updatedAt: now })
        .where(matchesPattern(pattern))
        .run();
    }
    if (edit.smsId !== null) {
      insertSmsExpense(tx, edit.smsId, { name, categoryId: edit.categoryId });
    }
  });
}
