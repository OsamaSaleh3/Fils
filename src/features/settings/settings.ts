import { eq } from 'drizzle-orm';
import { useLiveQuery } from '@/db/live';

import { db } from '@/db/client';
import { settings } from '@/db/schema';

export type SettingKey =
  | 'alertThreshold'
  | 'smsAutoRead'
  | 'backupFolder'
  | 'lastBackupAt'
  | 'backupCycle'
  | 'notifyRecurring'
  | 'notifyBudget'
  | 'lastBudgetAlert'
  | 'monthEndSeen';

export function useSetting(key: SettingKey): string | undefined {
  const { data } = useLiveQuery(db.select().from(settings).where(eq(settings.key, key)), [key]);
  return data[0]?.value;
}

export function getSetting(key: SettingKey): string | undefined {
  return db.select().from(settings).where(eq(settings.key, key)).get()?.value;
}

export function setSetting(key: SettingKey, value: string): void {
  db.insert(settings)
    .values({ key, value })
    .onConflictDoUpdate({ target: settings.key, set: { value } })
    .run();
}

export function clearSetting(key: SettingKey): void {
  db.delete(settings).where(eq(settings.key, key)).run();
}
