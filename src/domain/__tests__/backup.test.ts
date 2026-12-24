import { describe, expect, it } from '@jest/globals';

import { backupFolderName, cycleDueForBackup, toCsv } from '../backup';

describe('toCsv', () => {
  it('writes a header, quotes when needed, and starts with a BOM', () => {
    const csv = toCsv(
      ['id', 'name', 'note', 'ok'],
      [{ id: 1, name: 'مطعم, عمان', note: 'قال "هلا"', ok: true }],
    );
    expect(csv).toBe('\ufeffid,name,note,ok\r\n1,"مطعم, عمان","قال ""هلا""",1\r\n');
  });
  it('leaves nulls empty', () => expect(toCsv(['a'], [{ a: null }])).toBe('\ufeffa\r\n\r\n'));
});

describe('backup schedule', () => {
  const c = (m: number, d: number) => new Date(2026, m, d).getTime();
  const history = [
    { start: c(9, 25), end: c(10, 25), estimatedEnd: false },
    { start: c(10, 25), end: c(11, 25), estimatedEnd: true },
  ];

  it('names folders by cycle start', () =>
    expect(backupFolderName(c(10, 25))).toBe('Fils 2026-11-25'));
  it('backs up the cycle that just closed', () =>
    expect(cycleDueForBackup(history, null)?.start).toBe(c(9, 25)));
  it('skips a cycle already backed up', () =>
    expect(cycleDueForBackup(history, c(9, 25))).toBeNull());
  it('has nothing to do in the first cycle', () =>
    expect(cycleDueForBackup(history.slice(1), null)).toBeNull());
});
