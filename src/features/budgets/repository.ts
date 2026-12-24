import { eq } from 'drizzle-orm';

import { db } from '@/db/client';
import { categories } from '@/db/schema';
import type { AlertThreshold } from '@/domain/budget';
import type { Fils } from '@/domain/money';
import { setSetting } from '@/features/settings/settings';

export function setCategoryLimit(categoryId: string, limitFils: Fils | null): void {
  if (limitFils !== null && (!Number.isInteger(limitFils) || limitFils < 0)) {
    throw new Error(`Invalid limit: ${limitFils}`);
  }
  db.update(categories)
    .set({ limitFils: limitFils || null })
    .where(eq(categories.id, categoryId))
    .run();
}

export function setAlertThreshold(value: AlertThreshold): void {
  setSetting('alertThreshold', String(value));
}
