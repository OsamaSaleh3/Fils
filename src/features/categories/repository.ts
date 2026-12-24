import { and, eq, gte, sql } from 'drizzle-orm';

import { db } from '@/db/client';
import { categories, merchantRules, recurring, transactions } from '@/db/schema';
import { isProtectedCategory, OTHER_CATEGORY_ID, type IconName } from '@/domain/categories';

export interface CategoryInput {
  label: string;
  icon: IconName;
}

function cleanLabel(label: string): string {
  const clean = label.trim().replace(/\s+/g, ' ');
  if (!clean) throw new Error('Category needs a name');
  return clean;
}

export function addCategory(input: CategoryInput): string {
  const label = cleanLabel(input.label);
  const id = `c${Date.now().toString(36)}`;
  db.transaction((tx) => {
    const other = tx.select().from(categories).where(eq(categories.id, OTHER_CATEGORY_ID)).get();
    const at = other?.sortOrder ?? 1000;
    tx.update(categories)
      .set({ sortOrder: sql`${categories.sortOrder} + 1` })
      .where(gte(categories.sortOrder, at))
      .run();
    tx.insert(categories)
      .values({ id, label, icon: input.icon, system: false, sortOrder: at, limitFils: null })
      .run();
  });
  return id;
}

export function updateCategory(id: string, input: CategoryInput): void {
  db.update(categories)
    .set({ label: cleanLabel(input.label), icon: input.icon })
    .where(and(eq(categories.id, id), eq(categories.system, false)))
    .run();
}

export function deleteCategory(id: string): void {
  db.transaction((tx) => {
    const category = tx.select().from(categories).where(eq(categories.id, id)).get();
    if (!category || isProtectedCategory(category)) throw new Error(`Cannot delete category ${id}`);
    tx.update(transactions)
      .set({ categoryId: OTHER_CATEGORY_ID })
      .where(eq(transactions.categoryId, id))
      .run();
    tx.update(recurring)
      .set({ categoryId: OTHER_CATEGORY_ID })
      .where(eq(recurring.categoryId, id))
      .run();
    tx.update(merchantRules)
      .set({ categoryId: OTHER_CATEGORY_ID })
      .where(eq(merchantRules.categoryId, id))
      .run();
    tx.delete(categories).where(eq(categories.id, id)).run();
  });
}
