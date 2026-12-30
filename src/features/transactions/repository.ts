import { asc, eq } from 'drizzle-orm';

import { db } from '@/db/client';
import { categories, recurring, transactions, type Transaction } from '@/db/schema';
import { cashChange, NotEnoughCashError, planCashAdjust, type CashTx } from '@/domain/cashAdjust';
import {
  CASH_CATEGORY_ID,
  INCOME_KINDS,
  OTHER_CATEGORY_ID,
  type IncomeKind,
} from '@/domain/categories';
import type { Fils } from '@/domain/money';
import { depositSalary, undoSalaryDeposits } from '@/features/goals/salary';

const DAY_MS = 24 * 60 * 60 * 1000;

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

function settleCash(tx: Tx, before: Transaction, after: CashTx | null): void {
  const change = cashChange(before, after);
  if (change === 0) return;
  const rows = tx
    .select({ id: transactions.id, amountFils: transactions.amountFils, smsId: transactions.smsId })
    .from(transactions)
    .where(eq(transactions.categoryId, CASH_CATEGORY_ID))
    .orderBy(asc(transactions.occurredAt), asc(transactions.id))
    .all();
  const plan = planCashAdjust(rows, change, before.smsId);
  if (!plan.ok) throw new NotEnoughCashError(plan.available);
  const now = Date.now();
  for (const u of plan.updates) {
    if (u.amountFils > 0) {
      tx.update(transactions)
        .set({ amountFils: u.amountFils, updatedAt: now })
        .where(eq(transactions.id, u.id))
        .run();
    } else {
      tx.delete(transactions).where(eq(transactions.id, u.id)).run();
    }
  }
  if (plan.insert > 0) {
    tx.insert(transactions)
      .values({
        type: 'expense',
        amountFils: plan.insert,
        categoryId: CASH_CATEGORY_ID,
        name: before.name.split(' · ')[0] || 'كاش',
        occurredAt: before.occurredAt,
        source: before.smsId ? 'sms' : 'manual',
        smsId: before.smsId,
      })
      .run();
  }
}

function getTx(tx: Tx, id: number): Transaction {
  const row = tx.select().from(transactions).where(eq(transactions.id, id)).get();
  if (!row) throw new Error(`Unknown transaction: ${id}`);
  return row;
}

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
  occurredAt?: number;
}

export function updateTransaction(id: number, patch: TransactionPatch): void {
  if (patch.amountFils !== undefined) assertPositive(patch.amountFils);
  if (patch.name !== undefined && !patch.name.trim()) throw new Error('Name cannot be empty');
  if (patch.occurredAt !== undefined && patch.occurredAt > Date.now() + DAY_MS)
    throw new Error('Date in the future');
  db.transaction((tx) => {
    const before = getTx(tx, id);
    settleCash(tx, before, { ...before, ...patch });
    tx.update(transactions)
      .set({ ...patch, updatedAt: Date.now() })
      .where(eq(transactions.id, id))
      .run();
    if (patch.incomeKind !== undefined && patch.incomeKind !== before.incomeKind) {
      undoSalaryDeposits(tx, id);
      depositSalary(tx, id);
    }
  });
}

export function changeTransactionType(id: number, type: 'expense' | 'income'): void {
  db.transaction((tx) => {
    const before = getTx(tx, id);
    settleCash(tx, before, { ...before, type });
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
    const before = getTx(tx, id);
    settleCash(tx, before, null);
    undoSalaryDeposits(tx, id);
    tx.delete(transactions).where(eq(transactions.id, id)).run();
  });
}

export interface TransactionEdit {
  type: 'expense' | 'income';
  name: string;
  amountFils: Fils;
  categoryId: string | null;
  incomeKind: IncomeKind | null;
  note: string;
  occurredAt: number;
}

export function editTransaction(id: number, e: TransactionEdit): void {
  assertPositive(e.amountFils);
  if (!e.name.trim()) throw new Error('Name cannot be empty');
  if (e.occurredAt > Date.now() + DAY_MS) throw new Error('Date in the future');
  db.transaction((tx) => {
    const before = getTx(tx, id);
    const kind =
      e.type === 'income'
        ? { type: e.type, categoryId: null, incomeKind: e.incomeKind ?? 'other' }
        : { type: e.type, categoryId: e.categoryId ?? OTHER_CATEGORY_ID, incomeKind: null };
    settleCash(tx, before, { ...before, type: kind.type, amountFils: e.amountFils });
    tx.update(transactions)
      .set({
        ...kind,
        name: e.name.trim(),
        amountFils: e.amountFils,
        note: e.note.trim(),
        occurredAt: e.occurredAt,
        updatedAt: Date.now(),
      })
      .where(eq(transactions.id, id))
      .run();
    if (before.type !== kind.type || before.incomeKind !== kind.incomeKind) {
      undoSalaryDeposits(tx, id);
      depositSalary(tx, id);
    }
  });
}
