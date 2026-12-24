import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { daysLeft, type Cycle } from '@/domain/cycle';
import { daysText } from '@/domain/dates';
import type { Fils } from '@/domain/money';
import { AppText } from '@/ui/components/AppText';
import { Money } from '@/ui/components/Money';
import { ProgressBar } from '@/ui/components/ProgressBar';
import { colors, radius, space } from '@/ui/theme';

import { useCycleSummary } from './useCycleSummary';

export const CycleSummary = memo(function CycleSummary({
  cycle,
  today,
  current = true,
}: {
  cycle: Cycle;
  today: number;
  current?: boolean;
}) {
  const { spent, income, budget } = useCycleSummary(cycle);
  const remaining = budget - spent;
  const net = income - spent;
  const over = remaining < 0;

  return (
    <View style={styles.summary}>
      <AppText size={14} color={colors.muted}>
        {current ? 'صرفت هذا الشهر' : 'صرفت بهذا الشهر'}
      </AppText>
      <View style={styles.totalRow}>
        <Money fils={spent} size={44} weight="700" style={styles.total} />
        <AppText size={16} color={colors.muted}>
          د.أ
        </AppText>
      </View>
      <ProgressBar
        value={budget ? spent / budget : 0}
        color={over ? colors.danger : colors.brand}
      />
      <AppText size={13} color={colors.muted}>
        {budget ? (
          <>
            {over ? 'تجاوزت بـ ' : 'باقي '}
            <Money fils={Math.abs(remaining)} size={13} weight="600" />
            {' من '}
            <Money fils={budget} size={13} color={colors.muted} />
            {' · '}
          </>
        ) : (
          'ما حددت ميزانية لسا · '
        )}
        {current ? `${daysText(daysLeft(cycle, today))} للشهر` : 'شهر منتهي'}
      </AppText>
      <View style={styles.cards}>
        <StatCard
          label={current ? 'الدخل هذا الشهر' : 'الدخل'}
          fils={income}
          color={colors.brandInk}
        />
        <StatCard label="الصافي" fils={net} color={net >= 0 ? colors.brandInk : colors.danger} />
      </View>
    </View>
  );
});

function StatCard({ label, fils, color }: { label: string; fils: Fils; color: string }) {
  return (
    <View style={styles.card}>
      <AppText size={12} color={colors.muted}>
        {label}
      </AppText>
      <Money fils={fils} size={17} weight="600" color={color} signed />
    </View>
  );
}

const styles = StyleSheet.create({
  summary: { gap: space.md },
  totalRow: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm, marginTop: -space.sm },
  total: { letterSpacing: -1, lineHeight: 52 },
  cards: { flexDirection: 'row', gap: space.sm, marginTop: space.xs },
  card: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    gap: space.xxs,
  },
});
