import { router } from 'expo-router';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useBudgetAlert } from '@/features/budgets/queries';
import { usePendingSmsCount, useUncategorizedCash } from '@/features/sms/queries';
import { AppText } from '@/ui/components/AppText';
import { Icon } from '@/ui/components/Icon';
import { Money } from '@/ui/components/Money';
import { colors, radius, space } from '@/ui/theme';

export const HomeNotices = memo(function HomeNotices() {
  const pending = usePendingSmsCount();
  const cash = useUncategorizedCash();
  const alert = useBudgetAlert();
  if (!pending && !cash.total && !alert) return null;

  return (
    <View style={styles.list}>
      {alert ? (
        <Pressable
          onPress={() => router.navigate('/budgets')}
          style={[styles.notice, styles.alert]}
          accessibilityRole="button"
        >
          <View style={[styles.dot, { backgroundColor: colors.warn }]} />
          <AppText size={14} color={colors.warnDeep} style={styles.flex}>
            {alert}
          </AppText>
          <Icon name="chevronForward" size={18} color={colors.warnDeep} strokeWidth={2} />
        </Pressable>
      ) : null}
      {pending ? (
        <Pressable
          onPress={() => router.push('/sms')}
          style={styles.notice}
          accessibilityRole="button"
        >
          <View style={[styles.dot, { backgroundColor: colors.brand }]} />
          <AppText size={14} style={styles.flex}>
            <AppText size={14} weight="600">
              {pending === 1 ? 'رسالة بنك وحدة' : `${pending} رسائل بنك`}
            </AppText>
            {' جاهزة للمراجعة'}
          </AppText>
          <Icon name="chevronForward" size={18} color={colors.faint} strokeWidth={2} />
        </Pressable>
      ) : null}
      {cash.total ? (
        <Pressable
          onPress={() => router.push({ pathname: '/split/[id]', params: { id: 'all' } })}
          style={styles.notice}
          accessibilityRole="button"
        >
          <View style={[styles.dot, { backgroundColor: colors.faint }]} />
          <AppText size={14} style={styles.flex}>
            {'عندك '}
            <Money fils={cash.total} size={14} weight="600" />
            {' كاش بإيدك مش موزّع'}
          </AppText>
          <AppText size={13} weight="600" color={colors.brand}>
            وزّعه
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  list: { gap: space.sm },
  notice: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  alert: { backgroundColor: colors.warnSoft },
  dot: { width: 8, height: 8, borderRadius: 4 },
  flex: { flex: 1 },
});
