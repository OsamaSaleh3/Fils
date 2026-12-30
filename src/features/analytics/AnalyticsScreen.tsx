import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { breakdown, percentChange } from '@/domain/analytics';
import type { Cycle } from '@/domain/cycle';
import { monthName } from '@/domain/dates';
import { useCategories } from '@/features/categories/useCategories';
import { MonthSwitcher } from '@/features/cycle/MonthSwitcher';
import { useCycleHistory, useViewedMonth } from '@/features/cycle/useCurrentCycle';
import { AppText } from '@/ui/components/AppText';
import { Money } from '@/ui/components/Money';
import { ProgressBar } from '@/ui/components/ProgressBar';
import { Screen } from '@/ui/components/Screen';
import { Section } from '@/ui/components/Section';
import { colors, radius, space } from '@/ui/theme';

import { usePeriods } from './queries';

const PERIODS = 6;
const CHART_HEIGHT = 128;

const mainMonth = (c: Cycle) => (c.start + c.end) / 2;

export function AnalyticsScreen() {
  const back = useViewedMonth((s) => s.back);
  const setBack = useViewedMonth((s) => s.setBack);
  const offset = Math.max(0, back - (PERIODS - 1));
  const { cycles: history } = useCycleHistory(PERIODS + offset);
  const cycles = useMemo(() => history.slice(0, PERIODS), [history]);
  const periods = usePeriods(cycles);
  const { byId } = useCategories();
  const selected = PERIODS - 1 - (back - offset);

  const current = periods[selected];
  const previous = periods[selected - 1];
  const change = current ? percentChange(current.total, previous ? previous.total : null) : null;
  const max = Math.max(1, ...periods.map((p) => p.total));
  const rows = useMemo(() => (current ? breakdown(current.byCategory) : []), [current]);
  if (!current) return null;

  const name = monthName(mainMonth(current.cycle));
  const isNow = back === 0;
  const up = change !== null && change > 0;

  return (
    <Screen title="التحليلات">
      <MonthSwitcher />
      <View style={styles.card}>
        <View style={styles.headline}>
          <View style={styles.gapXs}>
            <AppText size={13} color={colors.muted}>
              {isNow ? 'مصاريف هذا الشهر' : `مصاريف ${name}`}
            </AppText>
            <AppText size={13} color={colors.muted}>
              <Money fils={current.total} size={28} weight="700" color={colors.ink} />
              {' د.أ'}
            </AppText>
          </View>
          <View
            style={[styles.delta, { backgroundColor: up ? colors.warnSoft : colors.brandSoft }]}
          >
            <AppText size={12} color={up ? colors.warnDeep : colors.brandInk}>
              {change === null || !previous
                ? 'أول شهر'
                : `${change > 0 ? 'أعلى' : 'أقل'} بـ ${Math.abs(change)}% من ${monthName(mainMonth(previous.cycle))}`}
            </AppText>
          </View>
        </View>

        <View
          style={styles.chart}
          accessibilityRole="image"
          accessibilityLabel={`المصاريف لآخر ${PERIODS} أشهر`}
        >
          {periods.map((p, i) => (
            <Pressable
              key={p.cycle.start}
              onPress={() => setBack(offset + PERIODS - 1 - i)}
              accessibilityRole="button"
              accessibilityLabel={monthName(mainMonth(p.cycle))}
              style={styles.barSlot}
            >
              <View
                style={[
                  styles.bar,
                  {
                    height: Math.max(4, Math.round((p.total / max) * CHART_HEIGHT)),
                    backgroundColor: i === selected ? colors.brand : colors.brandTint,
                  },
                ]}
              />
            </Pressable>
          ))}
        </View>
        <View style={styles.labels}>
          {periods.map((p, i) => (
            <AppText
              key={p.cycle.start}
              size={11}
              color={i === selected ? colors.ink : colors.faint}
              style={styles.label}
            >
              {String(new Date(mainMonth(p.cycle)).getMonth() + 1)}
            </AppText>
          ))}
        </View>
      </View>

      <Section title={`وين راحت مصاريف ${name}`}>
        <View style={[styles.card, styles.list]}>
          {rows.length === 0 ? (
            <AppText size={14} color={colors.muted} style={styles.center}>
              ما في مصاريف بهالفترة.
            </AppText>
          ) : (
            rows.map((r) => (
              <View key={r.categoryId} style={styles.gapSm}>
                <View style={styles.rowTop}>
                  <AppText size={14}>{byId.get(r.categoryId)?.label ?? 'أخرى'}</AppText>
                  <AppText size={14} color={colors.muted}>
                    <Money fils={r.fils} size={14} weight="600" color={colors.ink} />
                    {` · ${r.share}%`}
                  </AppText>
                </View>
                <ProgressBar value={r.width} height={8} trackColor={colors.chip} />
              </View>
            ))
          )}
        </View>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    paddingTop: space.xl,
    paddingHorizontal: space.lg,
    paddingBottom: space.lg,
    gap: space.lg,
  },
  list: { paddingTop: space.lg },
  headline: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: space.md,
  },
  gapXs: { gap: space.xs },
  gapSm: { gap: space.sm },
  delta: {
    flexShrink: 1,
    maxWidth: '100%',
    paddingVertical: space.xs,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  chart: {
    flexDirection: 'row',
    direction: 'ltr',
    alignItems: 'flex-end',
    gap: space.md,
    height: CHART_HEIGHT + 4,
  },
  barSlot: { flex: 1, height: '100%', justifyContent: 'flex-end' },
  bar: { borderRadius: 6 },
  labels: { flexDirection: 'row', direction: 'ltr', gap: space.md, marginTop: -space.sm },
  label: { flex: 1, textAlign: 'center' },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between' },
  center: { textAlign: 'center' },
});
