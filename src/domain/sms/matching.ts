import type { Fils } from '../money';
import { merchantPattern, ruleMatches } from './merchants';

export interface ExpenseLike {
  id: number;
  amountFils: Fils;
  merchantRaw: string | null;
  occurredAt: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;
export const REFUND_WINDOW_MS = 60 * DAY_MS;

export function findRefundTarget<T extends ExpenseLike>(
  sms: { amountFils: Fils | null; merchantRaw: string | null; receivedAt: number },
  expenses: readonly T[],
): T | undefined {
  if (sms.amountFils === null || !sms.merchantRaw) return undefined;
  const rule = { pattern: merchantPattern(sms.merchantRaw), matchMode: 'prefix' as const };
  let best: T | undefined;
  for (const e of expenses) {
    if (
      e.amountFils === sms.amountFils &&
      e.merchantRaw &&
      ruleMatches(rule, e.merchantRaw) &&
      e.occurredAt <= sms.receivedAt &&
      sms.receivedAt - e.occurredAt <= REFUND_WINDOW_MS &&
      (!best || e.occurredAt > best.occurredAt)
    ) {
      best = e;
    }
  }
  return best;
}
