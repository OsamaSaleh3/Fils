import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { useCategories } from '@/features/categories/useCategories';
import { useCurrentCycle } from '@/features/cycle/useCurrentCycle';
import { TransactionList } from '@/features/transactions/TransactionList';
import { AppText } from '@/ui/components/AppText';
import { Chip } from '@/ui/components/Chip';
import { Icon } from '@/ui/components/Icon';
import { Money } from '@/ui/components/Money';
import { isNumberText } from '@/ui/components/numberInput';
import { Screen } from '@/ui/components/Screen';
import { Segmented } from '@/ui/components/Segmented';
import { colors, fontFamily, layout, radius, space } from '@/ui/theme';

import { useSearch, type SearchPeriod, type SearchType } from './queries';

const TYPES = [
  { id: 'all', label: 'الكل' },
  { id: 'expense', label: 'مصاريف' },
  { id: 'income', label: 'دخل' },
] as const;

const PERIODS = [
  { id: 'month', label: 'هذا الشهر' },
  { id: 'year', label: 'هذه السنة' },
  { id: 'all', label: 'كل الوقت' },
] as const;

export function SearchScreen() {
  const { cycle, today } = useCurrentCycle();
  const { pickable } = useCategories();
  const [text, setText] = useState('');
  const [type, setType] = useState<SearchType>('all');
  const [period, setPeriod] = useState<SearchPeriod>('year');
  const [categoryId, setCategoryId] = useState<string | null>(null);

  const result = useSearch({ text, type, categoryId, period }, cycle, today);
  const filtered = text.trim() !== '' || categoryId !== null || type !== 'all';

  const header = (
    <View style={styles.filters}>
      <View style={styles.searchBox}>
        <Icon name="search" size={18} color={colors.muted} />
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="اسم، تاجر، ملاحظة أو مبلغ"
          placeholderTextColor={colors.disabled}
          autoFocus
          returnKeyType="search"
          accessibilityLabel="بحث"
          style={[styles.input, isNumberText(text) && styles.inputNumber]}
        />
        {text ? (
          <Pressable
            onPress={() => setText('')}
            accessibilityRole="button"
            accessibilityLabel="مسح"
            hitSlop={8}
          >
            <Icon name="close" size={14} color={colors.muted} strokeWidth={2.4} />
          </Pressable>
        ) : null}
      </View>

      <Segmented
        options={TYPES}
        value={type}
        onChange={(t) => {
          setType(t);
          if (t === 'income') setCategoryId(null);
        }}
      />

      <View style={styles.row}>
        {PERIODS.map((p) => (
          <Chip
            key={p.id}
            {...p}
            variant="outline"
            selected={period === p.id}
            onPress={setPeriod}
          />
        ))}
      </View>

      {type === 'income' ? null : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipsScroll}
          contentContainerStyle={styles.chipsRow}
        >
          {pickable.map((c) => (
            <Chip
              key={c.id}
              id={c.id}
              label={c.label}
              selected={categoryId === c.id}
              onPress={(id) => setCategoryId((cur) => (cur === id ? null : id))}
            />
          ))}
        </ScrollView>
      )}

      <View style={styles.totals}>
        <AppText size={13} color={colors.muted}>
          {`${result.count} حركة`}
        </AppText>
        <View style={styles.totalsRow}>
          {type !== 'income' ? (
            <View style={styles.total}>
              <AppText size={12} color={colors.muted}>
                مصاريف
              </AppText>
              <Money fils={result.spent} size={20} weight="700" />
            </View>
          ) : null}
          {type !== 'expense' ? (
            <View style={styles.total}>
              <AppText size={12} color={colors.muted}>
                دخل
              </AppText>
              <Money fils={result.income} size={20} weight="700" color={colors.brandInk} signed />
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );

  return (
    <Screen
      scroll={false}
      header={
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="رجوع"
            style={styles.back}
          >
            <Icon name="chevronBack" size={22} strokeWidth={2} />
          </Pressable>
          <AppText size={22} weight="600">
            بحث
          </AppText>
        </View>
      }
    >
      <TransactionList
        rows={result.rows}
        today={today}
        header={header}
        title={null}
        emptyText={filtered ? 'ما في نتائج بهالبحث.' : 'ما في حركات بهالفترة.'}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    height: layout.headerHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  back: {
    width: layout.minTouch,
    height: layout.minTouch,
    alignItems: 'center',
    justifyContent: 'center',
    marginStart: -space.md,
  },
  filters: { gap: space.md },
  searchBox: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  inputNumber: { direction: 'ltr', textAlign: 'right' },
  input: {
    flex: 1,
    minWidth: 0,
    fontFamily: fontFamily['400'],
    fontSize: 16,
    color: colors.ink,
    textAlign: 'right',
  },
  row: { flexDirection: 'row', gap: space.sm },
  chipsScroll: { marginHorizontal: -layout.screenPadding, flexGrow: 0 },
  chipsRow: { paddingHorizontal: layout.screenPadding, gap: space.sm },
  totals: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space.lg,
    gap: space.sm,
  },
  totalsRow: { flexDirection: 'row', gap: space.xl },
  total: { gap: space.xxs },
});
