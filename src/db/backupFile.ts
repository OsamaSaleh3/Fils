import { drizzle } from 'drizzle-orm/expo-sqlite';
import { migrate } from 'drizzle-orm/expo-sqlite/migrator';
import { openDatabaseSync } from 'expo-sqlite';

import migrations from '../../drizzle/migrations';
import { sqlite } from './client';

const TABLES = [
  'categories',
  'sms_messages',
  'recurring',
  'transactions',
  'merchant_rules',
  'goals',
  'goal_deposits',
  'settings',
] as const;
export type TableName = (typeof TABLES)[number];
export const DATA_TABLES: readonly TableName[] = TABLES;

const quote = (path: string) => `'${path.replace(/'/g, "''")}'`;

export function snapshotTo(path: string): void {
  sqlite.execSync(`VACUUM INTO ${quote(path)}`);
}

export function tableRows(table: TableName): {
  columns: string[];
  rows: Record<string, unknown>[];
} {
  const columns = sqlite
    .getAllSync<{ name: string }>(`PRAGMA table_info(${table})`)
    .map((c) => c.name);
  const rows = sqlite.getAllSync<Record<string, unknown>>(`SELECT * FROM ${table}`);
  return { columns, rows };
}

export class NotABackupError extends Error {}

export async function replaceAllDataFrom(fileName: string, directory: string): Promise<void> {
  const backup = openDatabaseSync(fileName, {}, directory);
  try {
    const hasData = backup.getFirstSync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'transactions'",
    );
    if (!hasData) throw new NotABackupError('No transactions table');
    await migrate(drizzle(backup), migrations);
  } finally {
    backup.closeSync();
  }

  const path = `${directory.replace(/\/$/, '')}/${fileName}`;
  sqlite.execSync('PRAGMA foreign_keys = OFF');
  sqlite.execSync(`ATTACH DATABASE ${quote(path)} AS backup`);
  try {
    sqlite.withTransactionSync(() => {
      for (const table of [...TABLES].reverse()) sqlite.execSync(`DELETE FROM main.${table}`);
      for (const table of TABLES) {
        const columns = sqlite
          .getAllSync<{ name: string }>(`PRAGMA main.table_info(${table})`)
          .map((c) => `"${c.name}"`)
          .join(', ');
        sqlite.execSync(
          `INSERT INTO main.${table} (${columns}) SELECT ${columns} FROM backup.${table}`,
        );
      }
    });
  } finally {
    sqlite.execSync('DETACH DATABASE backup');
    sqlite.execSync('PRAGMA foreign_keys = ON');
  }
}

export function wipeAllData(reseed: () => void): void {
  sqlite.execSync('PRAGMA foreign_keys = OFF');
  try {
    sqlite.withTransactionSync(() => {
      for (const table of [...TABLES].reverse()) sqlite.execSync(`DELETE FROM main.${table}`);
      sqlite.execSync(
        `DELETE FROM sqlite_sequence WHERE name IN (${TABLES.map((t) => `'${t}'`).join(', ')})`,
      );
    });
  } finally {
    sqlite.execSync('PRAGMA foreign_keys = ON');
  }
  reseed();
}
