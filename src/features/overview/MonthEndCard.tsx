import { and, eq, gte, lt, sql } from 'drizzle-orm';
import { memo, useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { db } from '@/db/client';
import { useLiveQuery } from '@/db/live';
import { goalDeposits, settings, transactions } from '@/db/schema';
import type { Cycle } from '@/domain/cycle';
import { cycleLabel } from '@/domain/dates';
import { useBudgetsFor } from '@/features/budgets/queries';
import { useCategories } from '@/features/categories/useCategories';
import { useCycleHistory, useViewedMonth } from '@/features/cycle/useCurrentCycle';
import { setSetting } from '@/features/settings/settings';
import { AppText } from '@/ui/components/AppText';
import { Money } from '@/ui/components/Money';
import { colors, radius, space } from '@/ui/theme';

const seenQuery = db.select().from(settings).where(eq(settings.key, 'monthEndSeen'));

export const MonthEndCard = memo(function MonthEndCard() {
  const { cycles, today } = useCycleHistory(2);
  const [previous, current] = cycles;
  const seen = useLiveQuery(seenQuery);
  if (!previous || !current || !current.estimatedEnd || !seen.ready) return null;
  if (seen.data[0]?.value === String(current.start)) return null;
  return <Summary previous={previous} current={current} today={today} />;
});

function Summary({ previous, current, today }: { previous: Cycle; current: Cycle; today: number }) {
  const { lines, spent, ready } = useBudgetsFor(previous, today);
  const { byId } = useCategories();
  const setBack = useViewedMonth((s) => s.setBack);
  const { data: saved } = useLiveQuery(
    db
      .select({ total: sql<number>`coalesce(sum(${goalDeposits.amountFils}), 0)` })
      .from(goalDeposits)
      .innerJoin(transactions, eq(transactions.id, goalDeposits.transactionId))
      .where(
        and(
          gte(transactions.occurredAt, previous.start),
          lt(transactions.occurredAt, previous.end),
        ),
      ),
    [previous.start, previous.end],
  );

  const top = useMemo(
    () =>
      [...lines]
        .filter((l) => l.spentFils > 0)
        .sort((a, b) => b.spentFils - a.spentFils)
        .slice(0, 3),
    [lines],
  );
  const over = lines.filter((l) => l.status === 'over');
  if (!ready || spent === 0) return null;

  const dismiss = () => setSetting('monthEndSeen', String(current.start));

  return (
    <View style={styles.card}>
      <AppText size={13} color={colors.muted}>
        {`ملخص الشهر اللي خلص · ${cycleLabel(previous)}`}
      </AppText>
      <AppText size={15}>
        {'صرفت '}
        <Money fils={spent} size={22} weight="700" />
        {' د.أ'}
      </AppText>

      <View style={styles.list}>
        {top.map((l) => (
          <View key={l.categoryId} style={styles.line}>
            <AppText size={14} style={styles.flex}>
              {byId.get(l.categoryId)?.label ?? l.label}
            </AppText>
            <Money fils={l.spentFils} size={14} weight="600" />
          </View>
        ))}
      </View>

      {over.length ? (
        <AppText size={13} color={colors.dangerInk}>
          {`تجاوزت حد: ${over.map((l) => l.label).join('، ')}`}
        </AppText>
      ) : (
        <AppText size={13} color={colors.brandInk}>
          ما تجاوزت ولا حد
        </AppText>
      )}
      {saved[0]?.total ? (
        <AppText size={13} color={colors.brandInk}>
          {'انحط بأهدافك '}
          <Money fils={saved[0].total} size={13} weight="600" color={colors.brandInk} />
          {' د.أ'}
        </AppText>
      ) : null}

      <View style={styles.actions}>
        <Pressable
          onPress={() => setBack(1)}
          accessibilityRole="button"
          style={[styles.button, { backgroundColor: colors.chip }]}
        >
          <AppText size={14} weight="500">
            شوف الشهر
          </AppText>
        </Pressable>
        <Pressable
          onPress={dismiss}
          accessibilityRole="button"
          style={[styles.button, { backgroundColor: colors.ink }]}
        >
          <AppText size={14} weight="600" color={colors.surface}>
            تمام
          </AppText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space.lg,
    gap: space.sm,
  },
  list: { gap: space.xs },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  flex: { flex: 1 },
  actions: { flexDirection: 'row', gap: space.sm, marginTop: space.xs },
  button: {
    flex: 1,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
