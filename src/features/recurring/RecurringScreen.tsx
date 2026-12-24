import { router } from 'expo-router';
import { memo, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { dueText, frequencyText, monthlyEquivalent, type Frequency } from '@/domain/recurring';
import { useCategories } from '@/features/categories/useCategories';
import { AppText } from '@/ui/components/AppText';
import { Icon } from '@/ui/components/Icon';
import { Money } from '@/ui/components/Money';
import { Screen } from '@/ui/components/Screen';
import { Segmented } from '@/ui/components/Segmented';
import { useToday } from '@/ui/hooks/useToday';
import { colors, radius, space } from '@/ui/theme';

import { useRecurring, type RecurringItem } from './queries';

type Filter = 'all' | Frequency;
const FILTERS = [
  { id: 'all', label: 'الكل' },
  { id: 'monthly', label: 'شهري' },
  { id: 'weekly', label: 'أسبوعي' },
] as const satisfies readonly { id: Filter; label: string }[];

const SOON_DAYS = 7;

export function RecurringScreen() {
  const today = useToday();
  const items = useRecurring(today);
  const { byId } = useCategories();
  const [filter, setFilter] = useState<Filter>('all');

  const shown = useMemo(
    () => (filter === 'all' ? items : items.filter((r) => r.frequency === filter)),
    [items, filter],
  );
  const monthly = items.reduce((s, r) => s + monthlyEquivalent(r), 0);
  const soon = items.filter((r) => r.dueInDays <= SOON_DAYS).reduce((s, r) => s + r.amountFils, 0);

  return (
    <Screen
      title="الالتزامات"
      headerEnd={
        <Pressable
          onPress={() => router.push('/commitment/new')}
          accessibilityRole="button"
          style={styles.newButton}
        >
          <Icon name="plus" size={16} color={colors.surface} strokeWidth={2.2} />
          <AppText size={14} weight="500" color={colors.surface}>
            جديد
          </AppText>
        </Pressable>
      }
    >
      <View style={styles.summary}>
        <AppText size={14} color={colors.muted}>
          بتدفع تقريبا كل شهر
        </AppText>
        <AppText size={15} color={colors.muted}>
          <Money fils={monthly} size={32} weight="700" color={colors.ink} />
          {' د.أ'}
        </AppText>
        <AppText size={13} color={colors.muted}>
          {'منها '}
          <Money fils={soon} size={13} weight="600" color={colors.ink} />
          {` مستحقة خلال ${SOON_DAYS} أيام`}
        </AppText>
      </View>

      <Segmented options={FILTERS} value={filter} onChange={setFilter} />

      {shown.length === 0 ? (
        <View style={styles.empty}>
          <AppText size={14} color={colors.muted} style={styles.center}>
            {items.length
              ? 'ما في التزامات بهاد التصنيف.'
              : 'ضيف اشتراكاتك وأقساطك، وبنذكّرك قبل ما تستحق.'}
          </AppText>
        </View>
      ) : (
        <View style={styles.card}>
          {shown.map((r, i) => (
            <RecurringRow
              key={r.id}
              item={r}
              first={i === 0}
              category={byId.get(r.categoryId)?.label ?? ''}
            />
          ))}
        </View>
      )}
    </Screen>
  );
}

const RecurringRow = memo(function RecurringRow({
  item,
  first,
  category,
}: {
  item: RecurringItem;
  first: boolean;
  category: string;
}) {
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/commitment/[id]', params: { id: String(item.id) } })}
      accessibilityRole="button"
      style={[styles.row, !first && styles.divider]}
    >
      <View style={styles.flex}>
        <AppText size={15} weight="500" numberOfLines={1}>
          {item.name}
        </AppText>
        <AppText size={12} color={colors.muted}>
          {`${frequencyText(item)} · ${category}`}
        </AppText>
      </View>
      <View style={styles.end}>
        <Money fils={item.amountFils} size={15} weight="600" />
        <AppText
          size={12}
          color={
            item.dueInDays < 0
              ? colors.danger
              : item.dueInDays <= SOON_DAYS
                ? colors.warnInk
                : colors.muted
          }
        >
          {dueText(item.dueInDays)}
        </AppText>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  newButton: {
    height: 40,
    paddingStart: 14,
    paddingEnd: space.lg,
    borderRadius: 20,
    backgroundColor: colors.ink,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  summary: { gap: space.xs },
  empty: {
    paddingVertical: space.xxxl,
    paddingHorizontal: space.lg,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
  },
  center: { textAlign: 'center' },
  card: { backgroundColor: colors.surface, borderRadius: radius.xl, paddingHorizontal: space.lg },
  row: { height: 68, flexDirection: 'row', alignItems: 'center', gap: space.md },
  divider: { borderTopWidth: 1, borderTopColor: colors.divider },
  flex: { flex: 1, minWidth: 0, gap: space.xxs },
  end: { alignItems: 'flex-end', gap: space.xxs },
});
