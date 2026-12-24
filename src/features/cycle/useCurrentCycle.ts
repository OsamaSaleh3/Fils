import { and, eq, min } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { createContext, createElement, useContext, useMemo, type ReactNode } from 'react';

import { db } from '@/db/client';
import { transactions } from '@/db/schema';
import { currentCycle, cycleHistory, type Cycle } from '@/domain/cycle';
import { useToday } from '@/ui/hooks/useToday';

const salaryTimesQuery = db
  .select({ at: transactions.occurredAt })
  .from(transactions)
  .where(and(eq(transactions.type, 'income'), eq(transactions.incomeKind, 'salary')));

interface CycleState {
  today: number;
  salaryTimes: number[];
  cycle: Cycle;
}

const CycleContext = createContext<CycleState | null>(null);

export function CycleProvider({ children }: { children: ReactNode }) {
  const today = useToday();
  const { data } = useLiveQuery(salaryTimesQuery);
  const value = useMemo(() => {
    const salaryTimes = data.map((r) => r.at);
    return { today, salaryTimes, cycle: currentCycle(today, salaryTimes) };
  }, [data, today]);
  return createElement(CycleContext.Provider, { value }, children);
}

function useCycleState(): CycleState {
  const state = useContext(CycleContext);
  if (!state) throw new Error('useCurrentCycle must be used inside CycleProvider');
  return state;
}

export function useCurrentCycle(): { cycle: Cycle; today: number } {
  const { cycle, today } = useCycleState();
  return useMemo(() => ({ cycle, today }), [cycle, today]);
}

export function useCycleHistory(count: number): { cycles: Cycle[]; today: number } {
  const { salaryTimes, today } = useCycleState();
  const cycles = useMemo(() => {
    const history = cycleHistory(today, salaryTimes);
    while (history.length < count) {
      const end = history[0]!.start;
      const d = new Date(end);
      const lastDay = new Date(d.getFullYear(), d.getMonth(), 0).getDate();
      const start = new Date(
        d.getFullYear(),
        d.getMonth() - 1,
        Math.min(d.getDate(), lastDay),
      ).getTime();
      history.unshift({ start, end, estimatedEnd: false });
    }
    return history.slice(-count);
  }, [salaryTimes, today, count]);
  return { cycles, today };
}

const firstEntryQuery = db.select({ at: min(transactions.occurredAt) }).from(transactions);

export function useCycleAt(back: number): { cycle: Cycle; today: number; hasOlder: boolean } {
  const { cycles, today } = useCycleHistory(back + 1);
  const first = useLiveQuery(firstEntryQuery).data[0]?.at ?? null;
  const cycle = cycles[0]!;
  return { cycle, today, hasOlder: first !== null && first < cycle.start };
}

export function loadCycleHistory(now: number): Cycle[] {
  return cycleHistory(
    now,
    salaryTimesQuery.all().map((r) => r.at),
  );
}
