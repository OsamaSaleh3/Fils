export type IconName =
  | 'rest'
  | 'cart'
  | 'car'
  | 'bill'
  | 'shop'
  | 'health'
  | 'fun'
  | 'sub'
  | 'more'
  | 'cash'
  | 'income'
  | 'home'
  | 'gift'
  | 'book'
  | 'heart'
  | 'plane'
  | 'coffee'
  | 'pet'
  | 'tool'
  | 'phone'
  | 'school';

export const PICKABLE_ICONS: readonly IconName[] = [
  'more',
  'rest',
  'coffee',
  'cart',
  'shop',
  'car',
  'plane',
  'bill',
  'phone',
  'home',
  'health',
  'heart',
  'fun',
  'sub',
  'gift',
  'book',
  'school',
  'pet',
  'tool',
];

export function isProtectedCategory(c: { id: string; system: boolean }): boolean {
  return c.system || c.id === OTHER_CATEGORY_ID;
}

export interface CategorySeed {
  id: string;
  label: string;
  icon: IconName;
  system: boolean;
  sortOrder: number;
}

export const CASH_CATEGORY_ID = 'cash';
export const OTHER_CATEGORY_ID = 'more';

export const DEFAULT_CATEGORIES: readonly CategorySeed[] = [
  { id: 'rest', label: 'مطاعم', icon: 'rest', system: false, sortOrder: 1 },
  { id: 'cart', label: 'بقالة', icon: 'cart', system: false, sortOrder: 2 },
  { id: 'car', label: 'مواصلات', icon: 'car', system: false, sortOrder: 3 },
  { id: 'bill', label: 'فواتير', icon: 'bill', system: false, sortOrder: 4 },
  { id: 'shop', label: 'تسوق', icon: 'shop', system: false, sortOrder: 5 },
  { id: 'health', label: 'صحة', icon: 'health', system: false, sortOrder: 6 },
  { id: 'fun', label: 'ترفيه', icon: 'fun', system: false, sortOrder: 7 },
  { id: 'sub', label: 'اشتراكات', icon: 'sub', system: false, sortOrder: 8 },
  { id: 'more', label: 'أخرى', icon: 'more', system: false, sortOrder: 9 },
  { id: CASH_CATEGORY_ID, label: 'كاش غير مصنّف', icon: 'cash', system: true, sortOrder: 10 },
];

export type IncomeKind = 'salary' | 'transfer' | 'work' | 'refund' | 'other';

export const INCOME_KINDS: readonly { id: IncomeKind; label: string }[] = [
  { id: 'salary', label: 'راتب' },
  { id: 'transfer', label: 'تحويل وارد' },
  { id: 'work', label: 'عمل حر' },
  { id: 'refund', label: 'استرجاع' },
  { id: 'other', label: 'أخرى' },
];
