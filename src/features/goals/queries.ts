import { asc, eq } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';

import { db } from '@/db/client';
import { goals, type Goal } from '@/db/schema';

const goalsQuery = db.select().from(goals).orderBy(asc(goals.createdAt));

export function useGoals(): Goal[] {
  return useLiveQuery(goalsQuery).data;
}

export function useGoal(id: number): Goal | undefined {
  return useLiveQuery(db.select().from(goals).where(eq(goals.id, id)), [id]).data[0];
}
