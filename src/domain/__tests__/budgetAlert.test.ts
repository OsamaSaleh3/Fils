import { describe, expect, it } from '@jest/globals';

import { alertDecision, alertFlags, budgetLine } from '../budget';

const START = 1797973200000;
const line = (id: string, spent: number, limit: number) =>
  budgetLine({ id, label: id, limitFils: limit }, spent, 90);

describe('alertFlags', () => {
  it('lists categories near or over their limit', () => {
    expect(
      alertFlags([line('a', 10000, 15000), line('b', 14000, 15000), line('c', 16000, 15000)]),
    ).toEqual(['b:near', 'c:over']);
  });

  it('a 0.660 spend against a 15.000 limit is not an alert', () => {
    expect(alertFlags([line('personal', 660, 15000)])).toEqual([]);
  });
});

describe('alertDecision', () => {
  it('notifies the first time a category goes over', () => {
    expect(alertDecision(undefined, START, ['a:over'])).toEqual({
      notify: true,
      store: `${START}|a:over`,
    });
  });

  it('does not repeat for more spending in a category already over', () => {
    expect(alertDecision(`${START}|a:over`, START, ['a:over']).notify).toBe(false);
  });

  it('notifies again when a category goes from near to over', () => {
    expect(alertDecision(`${START}|a:near`, START, ['a:over']).notify).toBe(true);
  });

  it('starts fresh in a new month', () => {
    expect(alertDecision(`${START - 1}|a:over`, START, ['a:over']).notify).toBe(true);
  });

  it('does not re-fire everything after updating from the old stored format', () => {
    const legacy = `${START}|مطاعم تجاوزت حدها بـ 1.000 د.أ`;
    expect(alertDecision(legacy, START, ['a:over', 'b:near'])).toEqual({
      notify: false,
      store: `${START}|a:over,b:near`,
    });
  });

  it('stays quiet when nothing is flagged', () => {
    expect(alertDecision(undefined, START, []).notify).toBe(false);
  });
});
