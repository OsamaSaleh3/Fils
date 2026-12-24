import { sql } from 'drizzle-orm';
import { index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

const now = sql`(CAST(unixepoch('subsec') * 1000 AS INTEGER))`;

const timestamps = {
  createdAt: integer('created_at').notNull().default(now),
  updatedAt: integer('updated_at').notNull().default(now),
};

export const categories = sqliteTable('categories', {
  id: text('id').primaryKey(),
  label: text('label').notNull(),
  icon: text('icon').notNull(),
  system: integer('system', { mode: 'boolean' }).notNull().default(false),
  sortOrder: integer('sort_order').notNull().default(0),
  limitFils: integer('limit_fils'),
});

export const smsMessages = sqliteTable(
  'sms_messages',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    body: text('body').notNull(),
    sender: text('sender'),
    receivedAt: integer('received_at').notNull(),
    kind: text('kind').notNull(),
    amountFils: integer('amount_fils'),
    merchantRaw: text('merchant_raw'),
    status: text('status', { enum: ['pending', 'imported', 'ignored'] })
      .notNull()
      .default('pending'),
    fingerprint: text('fingerprint').notNull(),
    ...timestamps,
  },
  (t) => [
    uniqueIndex('sms_fingerprint_idx').on(t.fingerprint),
    index('sms_status_idx').on(t.status),
  ],
);

export const recurring = sqliteTable('recurring', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  amountFils: integer('amount_fils').notNull(),
  categoryId: text('category_id')
    .notNull()
    .references(() => categories.id),
  frequency: text('frequency', { enum: ['monthly', 'weekly'] }).notNull(),
  day: integer('day').notNull(),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  ...timestamps,
});

export const transactions = sqliteTable(
  'transactions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    type: text('type', { enum: ['expense', 'income'] }).notNull(),
    amountFils: integer('amount_fils').notNull(),
    categoryId: text('category_id').references(() => categories.id),
    incomeKind: text('income_kind'),
    name: text('name').notNull(),
    note: text('note').notNull().default(''),
    occurredAt: integer('occurred_at').notNull(),
    source: text('source', { enum: ['manual', 'sms', 'recurring', 'split'] }).notNull(),
    merchantRaw: text('merchant_raw'),
    smsId: integer('sms_id').references(() => smsMessages.id, { onDelete: 'set null' }),
    recurringId: integer('recurring_id').references(() => recurring.id, { onDelete: 'set null' }),
    ...timestamps,
  },
  (t) => [
    index('tx_occurred_idx').on(t.occurredAt),
    index('tx_type_occurred_idx').on(t.type, t.occurredAt),
    index('tx_category_idx').on(t.categoryId, t.occurredAt),
    index('tx_merchant_idx').on(t.merchantRaw),
  ],
);

export const merchantRules = sqliteTable(
  'merchant_rules',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    pattern: text('pattern').notNull(),
    matchMode: text('match_mode', { enum: ['prefix', 'exact'] })
      .notNull()
      .default('prefix'),
    displayName: text('display_name').notNull(),
    categoryId: text('category_id')
      .notNull()
      .references(() => categories.id),
    ...timestamps,
  },
  (t) => [uniqueIndex('rule_pattern_idx').on(t.pattern)],
);

export const goals = sqliteTable('goals', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  targetFils: integer('target_fils').notNull(),
  savedFils: integer('saved_fils').notNull().default(0),
  targetMonths: integer('target_months').notNull(),
  monthlyFils: integer('monthly_fils'),
  ...timestamps,
});

export const goalDeposits = sqliteTable(
  'goal_deposits',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    goalId: integer('goal_id')
      .notNull()
      .references(() => goals.id, { onDelete: 'cascade' }),
    amountFils: integer('amount_fils').notNull(),
    transactionId: integer('transaction_id')
      .notNull()
      .references(() => transactions.id, { onDelete: 'cascade' }),
    ...timestamps,
  },
  (t) => [index('deposit_tx_idx').on(t.transactionId), index('deposit_goal_idx').on(t.goalId)],
);

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});

export type Category = typeof categories.$inferSelect;
export type Transaction = typeof transactions.$inferSelect;
export type NewTransaction = typeof transactions.$inferInsert;
export type SmsMessage = typeof smsMessages.$inferSelect;
export type MerchantRule = typeof merchantRules.$inferSelect;
export type Recurring = typeof recurring.$inferSelect;
export type Goal = typeof goals.$inferSelect;
