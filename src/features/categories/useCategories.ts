import { asc } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';

import { db } from '@/db/client';
import { categories, type Category } from '@/db/schema';
import type { IconName } from '@/domain/categories';

const categoriesQuery = db.select().from(categories).orderBy(asc(categories.sortOrder));

export interface CategoriesIndex {
  all: Category[];
  pickable: Category[];
  byId: ReadonlyMap<string, Category>;
}

export function useCategories(): CategoriesIndex {
  const { data } = useLiveQuery(categoriesQuery);
  return useMemo(
    () => ({
      all: data,
      pickable: data.filter((c) => !c.system),
      byId: new Map(data.map((c) => [c.id, c])),
    }),
    [data],
  );
}

export function categoryIcon(category: Category | undefined): IconName {
  return (category?.icon as IconName | undefined) ?? 'more';
}
