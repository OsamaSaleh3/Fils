import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { cycleLabel } from '@/domain/dates';
import { useCycleAt } from '@/features/cycle/useCurrentCycle';
import { CycleSummary } from '@/features/overview/CycleSummary';
import { HomeNotices } from '@/features/overview/HomeNotices';
import { usePendingSmsCount } from '@/features/sms/queries';
import { TransactionList } from '@/features/transactions/TransactionList';
import { AppText } from '@/ui/components/AppText';
import { Icon } from '@/ui/components/Icon';
import { Screen } from '@/ui/components/Screen';
import { colors, layout } from '@/ui/theme';

export default function HomeScreen() {
  const [back, setBack] = useState(0);
  const { cycle, today, hasOlder } = useCycleAt(back);
  const current = back === 0;
  const pending = usePendingSmsCount();

  return (
    <Screen
      scroll={false}
      header={
        <View style={styles.header}>
          <View style={styles.months}>
            <Pressable
              onPress={() => setBack((b) => b + 1)}
              disabled={!hasOlder}
              accessibilityRole="button"
              accessibilityLabel="الشهر السابق"
              style={styles.arrow}
            >
              <Icon
                name="chevronBack"
                size={18}
                color={hasOlder ? colors.inkSoft : colors.disabled}
                strokeWidth={2.2}
              />
            </Pressable>
            <Pressable
              onPress={() => setBack(0)}
              disabled={current}
              accessibilityRole="button"
              accessibilityLabel={current ? undefined : 'رجوع للشهر الحالي'}
            >
              <AppText size={15} weight="500" color={colors.inkSoft}>
                {cycleLabel(cycle)}
              </AppText>
            </Pressable>
            <Pressable
              onPress={() => setBack((b) => Math.max(0, b - 1))}
              disabled={current}
              accessibilityRole="button"
              accessibilityLabel="الشهر التالي"
              style={styles.arrow}
            >
              <Icon
                name="chevronForward"
                size={18}
                color={current ? colors.disabled : colors.inkSoft}
                strokeWidth={2.2}
              />
            </Pressable>
          </View>
          <View style={styles.actions}>
            <Pressable
              onPress={() => router.push('/settings')}
              accessibilityRole="button"
              accessibilityLabel="الإعدادات"
              style={styles.iconButton}
            >
              <Icon name="settings" size={20} />
            </Pressable>
            <Pressable
              onPress={() => router.push('/sms')}
              accessibilityRole="button"
              accessibilityLabel="رسائل البنك"
              style={styles.iconButton}
            >
              <Icon name="message" size={20} />
              {pending ? <View style={styles.badge} /> : null}
            </Pressable>
          </View>
        </View>
      }
    >
      <TransactionList
        cycle={cycle}
        today={today}
        emptyText={current ? undefined : 'ما في شي مسجّل بهذا الشهر.'}
        header={
          <View style={styles.top}>
            <CycleSummary cycle={cycle} today={today} current={current} />
            {current ? <HomeNotices /> : null}
          </View>
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    height: layout.headerHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: layout.screenPadding,
  },
  actions: { flexDirection: 'row', gap: 8 },
  months: { flexDirection: 'row', alignItems: 'center', gap: 2, marginStart: -10 },
  arrow: { width: 36, height: layout.minTouch, alignItems: 'center', justifyContent: 'center' },
  iconButton: {
    width: layout.minTouch,
    height: layout.minTouch,
    borderRadius: layout.minTouch / 2,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: 9,
    end: 10,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.warn,
    borderWidth: 2,
    borderColor: colors.surface,
  },
  top: { gap: layout.screenPadding + 4 },
});
