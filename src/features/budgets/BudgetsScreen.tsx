import { router } from 'expo-router';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  ALERT_THRESHOLDS,
  dailyAllowance,
  lineNote,
  sortLines,
  type BudgetLine,
} from '@/domain/budget';
import { daysLeft } from '@/domain/cycle';
import { MonthSwitcher } from '@/features/cycle/MonthSwitcher';
import { useViewedCycle } from '@/features/cycle/useCurrentCycle';
import { GoalsSection } from '@/features/goals/GoalsSection';
import { AppText } from '@/ui/components/AppText';
import { Money } from '@/ui/components/Money';
import { ProgressBar } from '@/ui/components/ProgressBar';
import { Screen } from '@/ui/components/Screen';
import { Section } from '@/ui/components/Section';
import { colors, radius, space } from '@/ui/theme';

import { useBudgetsFor } from './queries';
import { setAlertThreshold } from './repository';

const BAR: Record<BudgetLine['status'], string> = {
  none: colors.brand,
  ok: colors.brand,
  near: colors.warn,
  over: colors.danger,
};

export function BudgetsScreen() {
  const { cycle: viewed, today, current } = useViewedCycle();
  const { lines, spent, budget, threshold, cycle } = useBudgetsFor(viewed, today);
  const remaining = budget - spent;

  return (
    <Screen title="الميزانية">
      <MonthSwitcher />
      <View style={styles.summary}>
        <AppText size={14} color={colors.muted}>
          الميزانية الكلية = مجموع حدود الفئات
        </AppText>
        <View style={styles.totalRow}>
          <Money fils={spent} size={32} weight="700" />
          <AppText size={15} color={colors.muted}>
            {'/ '}
            <Money fils={budget} size={15} color={colors.muted} />
            {' د.أ'}
          </AppText>
        </View>
        <ProgressBar
          value={budget ? spent / budget : 0}
          color={remaining < 0 ? colors.danger : colors.brand}
        />
        <AppText size={13} color={colors.muted}>
          {budget && !current ? (
            remaining >= 0 ? (
              <>
                {'وفّرت '}
                <Money fils={remaining} size={13} weight="600" />
                {' من ميزانية هذاك الشهر'}
              </>
            ) : (
              <>
                {'تجاوزت الميزانية بـ '}
                <Money fils={-remaining} size={13} weight="600" />
              </>
            )
          ) : budget ? (
            <>
              {'بتقدر تصرف '}
              <Money
                fils={dailyAllowance(remaining, daysLeft(cycle, today))}
                size={13}
                weight="600"
              />
              {' باليوم لآخر الشهر'}
            </>
          ) : (
            'حدّد حد لكل فئة تحت، والمجموع بصير ميزانيتك'
          )}
        </AppText>
      </View>

      <Section
        title="حدود الفئات"
        end={
          <Pressable
            onPress={() => router.push('/category/new')}
            accessibilityRole="button"
            style={styles.newCategory}
          >
            <AppText size={13} weight="500">
              فئة جديدة
            </AppText>
          </Pressable>
        }
      >
        <AppText size={12} color={colors.muted} style={styles.hint}>
          اكبس على فئة لتعدّل حدها أو اسمها
        </AppText>
        <View style={styles.card}>
          {sortLines(lines).map((line, i) => (
            <LimitRow key={line.categoryId} line={line} first={i === 0} />
          ))}
        </View>
      </Section>

      <GoalsSection />

      <Section title="نبّهني لما أوصل">
        <View style={styles.thresholds} accessibilityRole="radiogroup">
          {ALERT_THRESHOLDS.map((p) => {
            const on = p === threshold;
            return (
              <Pressable
                key={p}
                onPress={() => setAlertThreshold(p)}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                style={[styles.threshold, { backgroundColor: on ? colors.ink : colors.surface }]}
              >
                <AppText size={14} weight="500" color={on ? colors.surface : colors.ink}>
                  {`${p}%`}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </Section>
    </Screen>
  );
}

const LimitRow = memo(function LimitRow({ line, first }: { line: BudgetLine; first: boolean }) {
  const noteColor =
    line.status === 'over' ? colors.danger : line.status === 'near' ? colors.warnInk : colors.muted;
  return (
    <Pressable
      onPress={() =>
        router.push({ pathname: '/budget/[category]', params: { category: line.categoryId } })
      }
      accessibilityRole="button"
      style={[styles.row, !first && styles.divider]}
    >
      <View style={styles.rowTop}>
        <View style={styles.flex}>
          <AppText size={15} weight="500">
            {line.label}
          </AppText>
          <AppText size={12} color={noteColor}>
            {lineNote(line)}
          </AppText>
        </View>
        <AppText size={13} color={colors.muted}>
          <Money fils={line.spentFils} size={13} weight="600" />
          {' / '}
          {line.limitFils !== null ? (
            <Money fils={line.limitFils} size={13} color={colors.muted} />
          ) : (
            '—'
          )}
        </AppText>
      </View>
      <ProgressBar value={line.ratio} color={BAR[line.status]} trackColor={colors.chip} />
    </Pressable>
  );
});

const styles = StyleSheet.create({
  summary: { gap: space.md },
  totalRow: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm, marginTop: -space.xs },
  card: { backgroundColor: colors.surface, borderRadius: radius.xl, paddingHorizontal: space.lg },
  row: { paddingVertical: space.lg, gap: 10 },
  divider: { borderTopWidth: 1, borderTopColor: colors.divider },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  flex: { flex: 1, gap: space.xxs },
  newCategory: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: colors.surface,
    justifyContent: 'center',
  },
  hint: { marginTop: -space.sm },
  thresholds: { flexDirection: 'row', gap: space.sm },
  threshold: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
