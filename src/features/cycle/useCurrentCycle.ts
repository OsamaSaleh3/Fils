import { and, eq, min } from 'drizzle-orm';
import { createContext, createElement, useContext, useMemo, type ReactNode } from 'react';
import { create } from 'zustand';

import { db } from '@/db/client';
import { useLiveQuery } from '@/db/live';
import { transactions } from '@/db/schema';
import { currentCycle, cycleHistory, type Cycle } from '@/domain/cycle';
import { useToday } from '@/ui/hooks/useToday';

const salaryTimesQuery = db
  .select({ at: transactions.occurredAt })
  .from(transactions)
  .where(and(eq(transactions.type, 'income'), eq(transactions.incomeKind, 'salary')));

const firstEntryQuery = db.select({ at: min(transactions.occurredAt) }).from(transactions);

interface CycleState {
  today: number;
  salaryTimes: number[];
  cycle: Cycle;
  ready: boolean;
}

const CycleContext = createContext<CycleState | null>(null);

export function CycleProvider({ children }: { children: ReactNode }) {
  const today = useToday();
  const { data, ready } = useLiveQuery(salaryTimesQuery);
  const value = useMemo(() => {
    const salaryTimes = data.map((r) => r.at);
    return { today, salaryTimes, cycle: currentCycle(today, salaryTimes), ready };
  }, [data, today, ready]);
  return createElement(CycleContext.Provider, { value }, children);
}

function useCycleState(): CycleState {
  const state = useContext(CycleContext);
  if (!state) throw new Error('useCurrentCycle must be used inside CycleProvider');
  return state;
}

export function useCurrentCycle(): { cycle: Cycle; today: number; ready: boolean } {
  const { cycle, today, ready } = useCycleState();
  return useMemo(() => ({ cycle, today, ready }), [cycle, today, ready]);
}

function padHistory(history: Cycle[], count: number): Cycle[] {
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
  return history;
}

export function useCycleHistory(count: number): { cycles: Cycle[]; today: number } {
  const { salaryTimes, today } = useCycleState();
  const cycles = useMemo(
    () => padHistory(cycleHistory(today, salaryTimes), count).slice(-count),
    [salaryTimes, today, count],
  );
  return { cycles, today };
}

interface ViewedMonth {
  back: number;
  setBack: (back: number) => void;
}

export const useViewedMonth = create<ViewedMonth>((set) => ({
  back: 0,
  setBack: (back) => set({ back: Math.max(0, back) }),
}));

export interface ViewedCycle {
  cycle: Cycle;
  today: number;
  back: number;
  current: boolean;
  hasOlder: boolean;
}

export function useViewedCycle(): ViewedCycle {
  const back = useViewedMonth((s) => s.back);
  const { cycles, today } = useCycleHistory(back + 1);
  const first = useLiveQuery(firstEntryQuery).data[0]?.at ?? null;
  const cycle = cycles[0]!;
  return {
    cycle,
    today,
    back,
    current: back === 0,
    hasOlder: first !== null && first < cycle.start,
  };
}

export function loadCycleHistory(now: number): Cycle[] {
  return cycleHistory(
    now,
    salaryTimesQuery.all().map((r) => r.at),
  );
}
