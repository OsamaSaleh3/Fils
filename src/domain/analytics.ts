import type { Fils } from './money';

export function percentChange(current: Fils, previous: Fils | null): number | null {
  if (previous === null || previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

export interface Share {
  categoryId: string;
  fils: Fils;
  share: number;
  width: number;
}

export function breakdown(byCategory: readonly { categoryId: string; fils: Fils }[]): Share[] {
  const rows = byCategory.filter((r) => r.fils > 0).sort((a, b) => b.fils - a.fils);
  const total = rows.reduce((s, r) => s + r.fils, 0);
  const top = rows[0]?.fils ?? 1;
  return rows.map((r) => ({
    categoryId: r.categoryId,
    fils: r.fils,
    share: total ? Math.round((r.fils / total) * 100) : 0,
    width: r.fils / top,
  }));
}
