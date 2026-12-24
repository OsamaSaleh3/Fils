import type { Cycle } from './cycle';

const BOM = '\ufeff';

function csvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  const text = typeof value === 'boolean' ? (value ? '1' : '0') : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(
  columns: readonly string[],
  rows: readonly Record<string, unknown>[],
): string {
  const lines = [columns.map(csvCell).join(',')];
  for (const row of rows) lines.push(columns.map((c) => csvCell(row[c])).join(','));
  return BOM + lines.join('\r\n') + '\r\n';
}

const pad = (n: number) => String(n).padStart(2, '0');

export function backupFolderName(start: number): string {
  const d = new Date(start);
  return `Fils ${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function cycleDueForBackup(
  history: readonly Cycle[],
  lastBackedUpStart: number | null,
): Cycle | null {
  const closed = history[history.length - 2];
  if (!closed) return null;
  return lastBackedUpStart !== null && closed.start <= lastBackedUpStart ? null : closed;
}
