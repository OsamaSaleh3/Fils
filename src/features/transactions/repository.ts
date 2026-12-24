import { eq } from 'drizzle-orm';

import { db } from '@/db/client';
import { categories, recurring, transactions } from '@/db/schema';
import { INCOME_KINDS, OTHER_CATEGORY_ID, type IncomeKind } from '@/domain/categories';
import type { Fils } from '@/domain/money';
import { depositSalary, undoSalaryDeposits } from '@/features/goals/salary';

export type Repeat = 'none' | 'monthly' | 'weekly';

export interface NewExpense {
  amountFils: Fils;
  categoryId: string;
  note: string;
  occurredAt: number;
  repeat: Repeat;
}

export interface NewIncome {
  amountFils: Fils;
  kind: IncomeKind;
  note: string;
  occurredAt: number;
}

function assertPositive(amount: Fils) {
  if (!Number.isInteger(amount) || amount <= 0) throw new Error(`Invalid amount: ${amount}`);
}

export function addExpense(input: NewExpense): number {
  assertPositive(input.amountFils);
  return db.transaction((tx) => {
    const category = tx.select().from(categories).where(eq(categories.id, input.categoryId)).get();
    if (!category) throw new Error(`Unknown category: ${input.categoryId}`);
    const name = input.note.trim() || category.label;

    let recurringId: number | null = null;
    if (input.repeat !== 'none') {
      const date = new Date(input.occurredAt);
      recurringId = tx
        .insert(recurring)
        .values({
          name,
          amountFils: input.amountFils,
          categoryId: category.id,
          frequency: input.repeat,
          day: input.repeat === 'monthly' ? Math.min(date.getDate(), 28) : date.getDay(),
        })
        .returning({ id: recurring.id })
        .get().id;
    }

    return tx
      .insert(transactions)
      .values({
        type: 'expense',
        amountFils: input.amountFils,
        categoryId: category.id,
        name,
        occurredAt: input.occurredAt,
        source: 'manual',
        recurringId,
      })
      .returning({ id: transactions.id })
      .get().id;
  });
}

export function addRecurringPayment(recurringId: number, occurredAt: number = Date.now()): number {
  return db.transaction((tx) => {
    const r = tx.select().from(recurring).where(eq(recurring.id, recurringId)).get();
    if (!r) throw new Error(`Unknown recurring: ${recurringId}`);
    return tx
      .insert(transactions)
      .values({
        type: 'expense',
        amountFils: r.amountFils,
        categoryId: r.categoryId,
        name: r.name,
        occurredAt,
        source: 'recurring',
        recurringId: r.id,
      })
      .returning({ id: transactions.id })
      .get().id;
  });
}

export interface IncomeResult {
  id: number;
  savedToGoalsFils: Fils;
}

export function addIncome(input: NewIncome): IncomeResult {
  assertPositive(input.amountFils);
  const label = INCOME_KINDS.find((k) => k.id === input.kind)?.label ?? 'دخل';
  return db.transaction((tx) => {
    const id = tx
      .insert(transactions)
      .values({
        type: 'income',
        amountFils: input.amountFils,
        incomeKind: input.kind,
        name: input.note.trim() || label,
        occurredAt: input.occurredAt,
        source: 'manual',
      })
      .returning({ id: transactions.id })
      .get().id;
    return { id, savedToGoalsFils: depositSalary(tx, id) };
  });
}

export interface TransactionPatch {
  categoryId?: string;
  incomeKind?: IncomeKind;
  note?: string;
  name?: string;
  amountFils?: Fils;
}

export function updateTransaction(id: number, patch: TransactionPatch): void {
  if (patch.amountFils !== undefined) assertPositive(patch.amountFils);
  if (patch.name !== undefined && !patch.name.trim()) throw new Error('Name cannot be empty');
  db.transaction((tx) => {
    const before = tx.select().from(transactions).where(eq(transactions.id, id)).get();
    tx.update(transactions)
      .set({ ...patch, updatedAt: Date.now() })
      .where(eq(transactions.id, id))
      .run();
    if (patch.incomeKind !== undefined && patch.incomeKind !== before?.incomeKind) {
      undoSalaryDeposits(tx, id);
      depositSalary(tx, id);
    }
  });
}

export function changeTransactionType(id: number, type: 'expense' | 'income'): void {
  db.transaction((tx) => {
    undoSalaryDeposits(tx, id);
    tx.update(transactions)
      .set(
        type === 'income'
          ? { type, categoryId: null, incomeKind: 'other', updatedAt: Date.now() }
          : { type, categoryId: OTHER_CATEGORY_ID, incomeKind: null, updatedAt: Date.now() },
      )
      .where(eq(transactions.id, id))
      .run();
  });
}

export function deleteTransaction(id: number): void {
  db.transaction((tx) => {
    undoSalaryDeposits(tx, id);
    tx.delete(transactions).where(eq(transactions.id, id)).run();
  });
}
