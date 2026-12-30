import { and, desc, eq, gte, lt, or, sql, type SQL } from 'drizzle-orm';

import { db } from '@/db/client';
import { useLiveQuery } from '@/db/live';
import { transactions, type Transaction } from '@/db/schema';
import { CASH_CATEGORY_ID } from '@/domain/categories';
import type { Cycle } from '@/domain/cycle';
import { parseAmount, type Fils } from '@/domain/money';
import { searchRange, type SearchPeriod } from '@/domain/search';

export type { SearchPeriod };

export type SearchType = 'all' | 'expense' | 'income';

export interface SearchFilters {
  text: string;
  type: SearchType;
  categoryId: string | null;
  period: SearchPeriod;
}

export interface SearchResult {
  rows: Transaction[];
  count: number;
  spent: Fils;
  income: Fils;
}

const LIMIT = 300;

function conditions(f: SearchFilters, cycle: Cycle, today: number): SQL | undefined {
  const parts: (SQL | undefined)[] = [];
  const text = f.text.trim();
  if (text) {
    const pattern = `%${text.replace(/[%_\\]/g, (c) => `\\${c}`)}%`;
    const fils = parseAmount(text);
    parts.push(
      or(
        sql`${transactions.name} like ${pattern} escape '\\'`,
        sql`${transactions.note} like ${pattern} escape '\\'`,
        sql`coalesce(${transactions.merchantRaw}, '') like ${pattern} escape '\\'`,
        fils ? eq(transactions.amountFils, fils) : undefined,
      ),
    );
  }
  if (f.type !== 'all') parts.push(eq(transactions.type, f.type));
  if (f.categoryId) parts.push(eq(transactions.categoryId, f.categoryId));
  const { from, to } = searchRange(f.period, cycle, today);
  if (from !== null) parts.push(gte(transactions.occurredAt, from));
  if (to !== null) parts.push(lt(transactions.occurredAt, to));
  return and(...parts);
}

export function useSearch(f: SearchFilters, cycle: Cycle, today: number): SearchResult {
  const where = conditions(f, cycle, today);
  const deps = [f.text.trim(), f.type, f.categoryId, f.period, cycle.start, cycle.end, today];
  const { data: rows } = useLiveQuery(
    db
      .select()
      .from(transactions)
      .where(where)
      .orderBy(desc(transactions.occurredAt), desc(transactions.id))
      .limit(LIMIT),
    deps,
  );
  const { data: totals } = useLiveQuery(
    db
      .select({
        count: sql<number>`count(*)`,
        spent: sql<number>`coalesce(sum(case when ${transactions.type} = 'expense' and ${transactions.categoryId} <> ${CASH_CATEGORY_ID} then ${transactions.amountFils} end), 0)`,
        income: sql<number>`coalesce(sum(case when ${transactions.type} = 'income' then ${transactions.amountFils} end), 0)`,
      })
      .from(transactions)
      .where(where),
    deps,
  );
  const t = totals[0];
  return { rows, count: t?.count ?? 0, spent: t?.spent ?? 0, income: t?.income ?? 0 };
}
