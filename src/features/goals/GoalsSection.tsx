import { router } from 'expo-router';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { Goal } from '@/db/schema';
import { goalHint, goalProgress } from '@/domain/goals';
import { AppText } from '@/ui/components/AppText';
import { Money } from '@/ui/components/Money';
import { ProgressBar } from '@/ui/components/ProgressBar';
import { Section } from '@/ui/components/Section';
import { useToday } from '@/ui/hooks/useToday';
import { colors, radius, space } from '@/ui/theme';

import { useGoals } from './queries';

export const GoalsSection = memo(function GoalsSection() {
  const goals = useGoals();
  const today = useToday();

  return (
    <Section
      title="أهداف الادخار"
      end={
        <Pressable
          onPress={() => router.push('/goal/new')}
          accessibilityRole="button"
          style={styles.add}
        >
          <AppText size={13} weight="500">
            هدف جديد
          </AppText>
        </Pressable>
      }
    >
      {goals.length === 0 ? (
        <View style={styles.empty}>
          <AppText size={14} color={colors.muted} style={styles.center}>
            حط هدف مثل سفرة أو صندوق طوارئ، وبنحسبلك كم توفّر بالأسبوع.
          </AppText>
        </View>
      ) : (
        goals.map((g) => <GoalCard key={g.id} goal={g} today={today} />)
      )}
    </Section>
  );
});

const GoalCard = memo(function GoalCard({ goal, today }: { goal: Goal; today: number }) {
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/goal/[id]', params: { id: String(goal.id) } })}
      accessibilityRole="button"
      style={styles.card}
    >
      <View style={styles.top}>
        <AppText size={15} weight="600" style={styles.flex}>
          {goal.name}
        </AppText>
        <AppText size={13} color={colors.muted}>
          <Money fils={goal.savedFils} size={13} weight="600" color={colors.ink} />
          {' / '}
          <Money fils={goal.targetFils} size={13} color={colors.muted} />
        </AppText>
      </View>
      <ProgressBar value={goalProgress(goal)} trackColor={colors.chip} />
      <AppText size={12} color={colors.muted}>
        {goalHint(goal, today)}
      </AppText>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  add: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: colors.surface,
    justifyContent: 'center',
  },
  empty: {
    padding: space.xxl,
    paddingHorizontal: space.lg,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
  },
  center: { textAlign: 'center' },
  card: { padding: space.lg, gap: 10, borderRadius: radius.xl, backgroundColor: colors.surface },
  top: { flexDirection: 'row', alignItems: 'baseline', gap: space.md },
  flex: { flex: 1 },
});
