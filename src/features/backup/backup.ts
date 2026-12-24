import { Directory, File, Paths } from 'expo-file-system';

import {
  DATA_TABLES,
  NotABackupError,
  replaceAllDataFrom,
  snapshotTo,
  tableRows,
  wipeAllData,
} from '@/db/backupFile';
import { db } from '@/db/client';
import { seed } from '@/db/seed';
import { backupFolderName, cycleDueForBackup, toCsv } from '@/domain/backup';
import { loadCycleHistory } from '@/features/cycle/useCurrentCycle';
import { getSetting, setSetting, type SettingKey } from '@/features/settings/settings';

export { NotABackupError };

const DEVICE_SETTINGS: readonly SettingKey[] = [
  'backupFolder',
  'lastBackupAt',
  'backupCycle',
  'smsAutoRead',
];

const localPath = (uri: string) => decodeURIComponent(uri.replace(/^file:\/\//, ''));

export async function chooseBackupFolder(): Promise<boolean> {
  try {
    const dir = await Directory.pickDirectoryAsync();
    setSetting('backupFolder', dir.uri);
    return true;
  } catch {
    return false;
  }
}

export function writeBackup(name: string): void {
  const folderUri = getSetting('backupFolder');
  if (!folderUri) throw new Error('No backup folder chosen');

  const snapshot = new File(Paths.cache, 'fils-snapshot.db');
  if (snapshot.exists) snapshot.delete();
  snapshotTo(localPath(snapshot.uri));
  try {
    const dir = new Directory(folderUri).createDirectory(name);
    dir.createFile('fils.db', 'application/octet-stream').writeSync(snapshot.bytesSync());
    for (const table of DATA_TABLES) {
      const { columns, rows } = tableRows(table);
      dir.createFile(`${table}.csv`, 'text/csv').writeSync(toCsv(columns, rows));
    }
  } finally {
    snapshot.delete();
  }
  setSetting('lastBackupAt', String(Date.now()));
}

export function backupNow(now = Date.now()): void {
  writeBackup(`${backupFolderName(now)} يدوي`);
}

export function runDueBackup(now = Date.now()): boolean {
  if (!getSetting('backupFolder')) return false;
  const last = getSetting('backupCycle');
  const due = cycleDueForBackup(loadCycleHistory(now), last ? Number(last) : null);
  if (!due) return false;
  writeBackup(backupFolderName(due.start));
  setSetting('backupCycle', String(due.start));
  return true;
}

export async function restoreFromPickedFile(): Promise<boolean> {
  const picked = await File.pickFileAsync();
  if (picked.canceled) return false;

  const name = 'fils-restore.db';
  const copy = new File(Paths.cache, name);
  if (copy.exists) copy.delete();
  copy.writeSync(picked.result.bytesSync());

  const keep = DEVICE_SETTINGS.map((key) => [key, getSetting(key)] as const);
  try {
    await replaceAllDataFrom(name, localPath(Paths.cache.uri));
  } finally {
    copy.delete();
  }
  for (const [key, value] of keep) if (value !== undefined) setSetting(key, value);
  return true;
}

export function eraseAllData(): void {
  const keep = DEVICE_SETTINGS.map((key) => [key, getSetting(key)] as const);
  wipeAllData(() => seed(db));
  for (const [key, value] of keep) if (value !== undefined) setSetting(key, value);
}
