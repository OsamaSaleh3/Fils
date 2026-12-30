import { and, eq, isNotNull, lt, sql } from 'drizzle-orm';

import { db, type Tx } from '@/db/client';
import { depositSalary } from '@/features/goals/salary';
import { categories, smsMessages, transactions, type SmsMessage } from '@/db/schema';
import { CASH_CATEGORY_ID, type IncomeKind } from '@/domain/categories';
import type { Fils } from '@/domain/money';
import { isTransaction, parseSms, smsFingerprint } from '@/domain/sms/parser';
import { planSplit, type Allocation } from '@/domain/split';

export interface IncomingSms {
  body: string;
  sender: string | null;
  receivedAt: number;
}

export function queueSms(sms: IncomingSms): boolean {
  const body = sms.body.trim();
  if (!body) return false;
  const parsed = parseSms(body);
  if (!isTransaction(parsed)) return false;
  const result = db
    .insert(smsMessages)
    .values({
      body,
      sender: sms.sender,
      receivedAt: sms.receivedAt,
      kind: parsed.kind,
      amountFils: parsed.amountFils,
      merchantRaw: parsed.merchantRaw,
      fingerprint: smsFingerprint(sms.sender, sms.receivedAt, body),
    })
    .onConflictDoNothing()
    .run();
  return result.changes > 0;
}

function getPending(tx: Tx, id: number): SmsMessage & { amountFils: number } {
  const sms = tx.select().from(smsMessages).where(eq(smsMessages.id, id)).get();
  if (!sms || sms.status !== 'pending') throw new Error(`SMS ${id} is not pending`);
  if (sms.amountFils === null || sms.amountFils <= 0) throw new Error(`SMS ${id} has no amount`);
  return sms as SmsMessage & { amountFils: number };
}

function markImported(tx: Tx, id: number) {
  tx.update(smsMessages)
    .set({ status: 'imported', updatedAt: Date.now() })
    .where(eq(smsMessages.id, id))
    .run();
}

export function ignoreSms(id: number): void {
  db.update(smsMessages)
    .set({ status: 'ignored', updatedAt: Date.now() })
    .where(eq(smsMessages.id, id))
    .run();
}

export function insertSmsExpense(
  tx: Tx,
  smsId: number,
  expense: { name: string; categoryId: string },
): number {
  const sms = getPending(tx, smsId);
  const id = tx
    .insert(transactions)
    .values({
      type: 'expense',
      amountFils: sms.amountFils,
      categoryId: expense.categoryId,
      name: expense.name,
      occurredAt: sms.receivedAt,
      source: 'sms',
      merchantRaw: sms.merchantRaw,
      smsId: sms.id,
    })
    .returning({ id: transactions.id })
    .get().id;
  markImported(tx, sms.id);
  return id;
}

export function importSmsAsExpense(
  smsId: number,
  expense: { name: string; categoryId: string },
): number {
  return db.transaction((tx) => insertSmsExpense(tx, smsId, expense));
}

export function importSmsExpenses(
  items: readonly { smsId: number; name: string; categoryId: string }[],
): number {
  return db.transaction((tx) => {
    for (const item of items) insertSmsExpense(tx, item.smsId, item);
    return items.length;
  });
}

export function applySmsRefund(smsId: number, expenseId: number): void {
  db.transaction((tx) => {
    getPending(tx, smsId);
    tx.delete(transactions).where(eq(transactions.id, expenseId)).run();
    markImported(tx, smsId);
  });
}

export function reparsePending(): void {
  db.transaction((tx) => {
    const pending = tx.select().from(smsMessages).where(eq(smsMessages.status, 'pending')).all();
    for (const sms of pending) {
      const parsed = parseSms(sms.body);
      tx.update(smsMessages)
        .set(
          isTransaction(parsed)
            ? { kind: parsed.kind, amountFils: parsed.amountFils, merchantRaw: parsed.merchantRaw }
            : { status: 'ignored' },
        )
        .where(eq(smsMessages.id, sms.id))
        .run();
    }
  });
}

export function fixMisreadIncome(): number {
  return db.transaction((tx) => {
    const rows = tx
      .select({ tx: transactions, body: smsMessages.body })
      .from(transactions)
      .innerJoin(smsMessages, eq(smsMessages.id, transactions.smsId))
      .where(
        and(
          eq(transactions.type, 'expense'),
          eq(transactions.source, 'sms'),
          isNotNull(transactions.smsId),
          lt(sql`${transactions.updatedAt} - ${transactions.createdAt}`, 1000),
        ),
      )
      .all();
    let fixed = 0;
    for (const row of rows) {
      const parsed = parseSms(row.body);
      if (parsed.kind !== 'deposit' && parsed.kind !== 'salary') continue;
      if (parsed.amountFils !== row.tx.amountFils) continue;
      const salary = parsed.kind === 'salary';
      tx.update(transactions)
        .set({
          type: 'income',
          categoryId: null,
          incomeKind: salary ? 'salary' : 'transfer',
          name: salary ? 'راتب' : parsed.merchantRaw ? `من ${parsed.merchantRaw}` : 'إيداع',
          updatedAt: Date.now(),
        })
        .where(eq(transactions.id, row.tx.id))
        .run();
      fixed++;
    }
    return fixed;
  });
}

export type SmsImportPlan =
  | { type: 'income'; name: string; kind: IncomeKind }
  | { type: 'expense'; name: string; allocations: readonly Allocation[] };

export interface SmsImportResult {
  remainderFils: Fils;
  savedToGoalsFils: Fils;
}

export function importSmsWithPlan(smsId: number, plan: SmsImportPlan): SmsImportResult {
  if (!plan.name.trim()) throw new Error('Name cannot be empty');
  return db.transaction((tx) => {
    const sms = getPending(tx, smsId);
    const base = {
      occurredAt: sms.receivedAt,
      source: 'sms' as const,
      merchantRaw: sms.merchantRaw,
      smsId: sms.id,
    };

    if (plan.type === 'income') {
      const id = tx
        .insert(transactions)
        .values({
          ...base,
          type: 'income',
          amountFils: sms.amountFils,
          incomeKind: plan.kind,
          name: plan.name.trim(),
        })
        .returning({ id: transactions.id })
        .get().id;
      markImported(tx, sms.id);
      return { remainderFils: 0, savedToGoalsFils: depositSalary(tx, id) };
    }

    const split = plan.allocations.length
      ? planSplit(sms.amountFils, plan.allocations)
      : { parts: [], remainder: sms.amountFils };
    if (!split) throw new Error('Invalid split');
    const labels = new Map(
      tx
        .select({ id: categories.id, label: categories.label })
        .from(categories)
        .all()
        .map((c) => [c.id, c.label]),
    );
    for (const part of split.parts) {
      tx.insert(transactions)
        .values({
          ...base,
          type: 'expense',
          amountFils: part.amountFils,
          categoryId: part.categoryId,
          source: 'split',
          occurredAt: Date.now(),
          name: `${plan.name.trim()} · ${labels.get(part.categoryId) ?? ''}`,
        })
        .run();
    }
    if (split.remainder > 0) {
      tx.insert(transactions)
        .values({
          ...base,
          type: 'expense',
          amountFils: split.remainder,
          categoryId: CASH_CATEGORY_ID,
          name: plan.name.trim(),
        })
        .run();
    }
    markImported(tx, sms.id);
    return { remainderFils: split.remainder, savedToGoalsFils: 0 };
  });
}
