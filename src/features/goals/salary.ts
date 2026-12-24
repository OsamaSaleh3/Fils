import { and, eq, gt, isNotNull, lt, sql } from 'drizzle-orm';

import type { Tx } from '@/db/client';
import { goalDeposits, goals, transactions } from '@/db/schema';
import { MIN_CYCLE_DAYS } from '@/domain/cycle';
import { salaryDeposit } from '@/domain/goals';
import type { Fils } from '@/domain/money';

const DAY_MS = 24 * 60 * 60 * 1000;

export function depositSalary(tx: Tx, transactionId: number): Fils {
  const salary = tx.select().from(transactions).where(eq(transactions.id, transactionId)).get();
  if (!salary || salary.type !== 'income' || salary.incomeKind !== 'salary') return 0;

  const window = MIN_CYCLE_DAYS * DAY_MS;
  let total = 0;
  for (const goal of tx.select().from(goals).where(isNotNull(goals.monthlyFils)).all()) {
    const already = tx
      .select({ id: goalDeposits.id })
      .from(goalDeposits)
      .innerJoin(transactions, eq(transactions.id, goalDeposits.transactionId))
      .where(
        and(
          eq(goalDeposits.goalId, goal.id),
          gt(transactions.occurredAt, salary.occurredAt - window),
          lt(transactions.occurredAt, salary.occurredAt + window),
        ),
      )
      .get();
    const amount = already ? 0 : salaryDeposit(goal);
    if (!amount) continue;
    tx.insert(goalDeposits).values({ goalId: goal.id, amountFils: amount, transactionId }).run();
    tx.update(goals)
      .set({ savedFils: sql`${goals.savedFils} + ${amount}`, updatedAt: Date.now() })
      .where(eq(goals.id, goal.id))
      .run();
    total += amount;
  }
  return total;
}

export function undoSalaryDeposits(tx: Tx, transactionId: number): void {
  const deposits = tx
    .select()
    .from(goalDeposits)
    .where(eq(goalDeposits.transactionId, transactionId))
    .all();
  for (const d of deposits) {
    tx.update(goals)
      .set({ savedFils: sql`max(0, ${goals.savedFils} - ${d.amountFils})`, updatedAt: Date.now() })
      .where(eq(goals.id, d.goalId))
      .run();
  }
  if (deposits.length)
    tx.delete(goalDeposits).where(eq(goalDeposits.transactionId, transactionId)).run();
}
