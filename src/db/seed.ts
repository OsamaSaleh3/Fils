import { DEFAULT_CATEGORIES } from '@/domain/categories';

import type { Database } from './client';
import { categories, settings } from './schema';

export const DEFAULT_SETTINGS = {
  alertThreshold: '90',
} as const;

export function seed(db: Database): void {
  db.transaction((tx) => {
    tx.insert(categories)
      .values(DEFAULT_CATEGORIES.map((c) => ({ ...c, limitFils: null })))
      .onConflictDoNothing()
      .run();
    tx.insert(settings)
      .values(Object.entries(DEFAULT_SETTINGS).map(([key, value]) => ({ key, value })))
      .onConflictDoNothing()
      .run();
  });
}
