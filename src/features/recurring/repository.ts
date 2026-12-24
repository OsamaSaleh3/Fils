import { eq } from 'drizzle-orm';

import { db } from '@/db/client';
import { recurring } from '@/db/schema';
import type { Fils } from '@/domain/money';
import type { Frequency } from '@/domain/recurring';

export interface NewRecurring {
  name: string;
  amountFils: Fils;
  categoryId: string;
  frequency: Frequency;
  day: number;
}

export function addRecurring(input: NewRecurring): number {
  const name = input.name.trim();
  if (!name) throw new Error('Recurring needs a name');
  if (!Number.isInteger(input.amountFils) || input.amountFils <= 0)
    throw new Error('Invalid amount');
  const valid =
    input.frequency === 'monthly'
      ? input.day >= 1 && input.day <= 28
      : input.day >= 0 && input.day <= 6;
  if (!valid) throw new Error(`Invalid day ${input.day} for ${input.frequency}`);
  return db
    .insert(recurring)
    .values({ ...input, name })
    .returning({ id: recurring.id })
    .get().id;
}

export function deleteRecurring(id: number): void {
  db.delete(recurring).where(eq(recurring.id, id)).run();
}
