import { eq, sql } from 'drizzle-orm';

import { db } from '@/db/client';
import { goals } from '@/db/schema';
import type { Fils } from '@/domain/money';

export function addGoal(input: {
  name: string;
  targetFils: Fils;
  targetMonths: number;
  monthlyFils: Fils | null;
}): number {
  const name = input.name.trim();
  if (!name) throw new Error('Goal needs a name');
  if (!Number.isInteger(input.targetFils) || input.targetFils <= 0)
    throw new Error('Invalid target');
  return db
    .insert(goals)
    .values({
      name,
      targetFils: input.targetFils,
      targetMonths: input.targetMonths,
      monthlyFils: input.monthlyFils,
    })
    .returning({ id: goals.id })
    .get().id;
}

export function addToGoal(id: number, amountFils: Fils): void {
  if (!Number.isInteger(amountFils)) throw new Error('Invalid amount');
  db.update(goals)
    .set({
      savedFils: sql`max(0, ${goals.savedFils} + ${amountFils})`,
      updatedAt: Date.now(),
    })
    .where(eq(goals.id, id))
    .run();
}

export function setGoalMonthly(id: number, monthlyFils: Fils | null): void {
  if (monthlyFils !== null && (!Number.isInteger(monthlyFils) || monthlyFils <= 0)) {
    throw new Error('Invalid monthly amount');
  }
  db.update(goals).set({ monthlyFils, updatedAt: Date.now() }).where(eq(goals.id, id)).run();
}

export function deleteGoal(id: number): void {
  db.delete(goals).where(eq(goals.id, id)).run();
}
