import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { MonthSwitcher } from '@/features/cycle/MonthSwitcher';
import { useViewedCycle } from '@/features/cycle/useCurrentCycle';
import { MonthEndCard } from '@/features/overview/MonthEndCard';
import { CycleSummary } from '@/features/overview/CycleSummary';
import { HomeNotices } from '@/features/overview/HomeNotices';
import { usePendingSmsCount } from '@/features/sms/queries';
import { useCycleTransactions } from '@/features/transactions/queries';
import { TransactionList } from '@/features/transactions/TransactionList';
import { Icon } from '@/ui/components/Icon';
import { Screen } from '@/ui/components/Screen';
import { colors, layout } from '@/ui/theme';

export default function HomeScreen() {
  const { cycle, today, current } = useViewedCycle();
  const rows = useCycleTransactions(cycle);
  const pending = usePendingSmsCount();

  return (
    <Screen
      scroll={false}
      header={
        <View style={styles.header}>
          <MonthSwitcher style={styles.switcher} />
          <View style={styles.actions}>
            <Pressable
              onPress={() => router.push('/search')}
              accessibilityRole="button"
              accessibilityLabel="بحث"
              style={styles.iconButton}
            >
              <Icon name="search" size={20} />
            </Pressable>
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
        rows={rows}
        today={today}
        emptyText={current ? undefined : 'ما في شي مسجّل بهذا الشهر.'}
        header={
          <View style={styles.top}>
            <CycleSummary cycle={cycle} today={today} current={current} />
            {current ? <MonthEndCard /> : null}
            {current ? <HomeNotices /> : null}
          </View>
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: layout.headerHeight,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 8,
    rowGap: 4,
    marginBottom: layout.screenPadding,
  },
  switcher: { flexGrow: 1, flexShrink: 1, flexBasis: 150, alignSelf: 'center' },
  actions: { flexDirection: 'row', gap: 6, flexShrink: 0, marginStart: 'auto' },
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
