import { FlashList, type ListRenderItem } from '@shopify/flash-list';
import { useCallback, useMemo, type ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Transaction } from '@/db/schema';
import { dayLabel } from '@/domain/dates';
import { groupByDay } from '@/domain/groupByDay';
import { useCategories } from '@/features/categories/useCategories';
import { AppText } from '@/ui/components/AppText';
import { EmptyState } from '@/ui/components/EmptyState';
import { colors, layout, space } from '@/ui/theme';

import { TransactionRow } from './TransactionRow';

type Item =
  | { kind: 'day'; key: string; label: string }
  | { kind: 'tx'; key: string; tx: Transaction; first: boolean; last: boolean };

interface Props {
  rows: readonly Transaction[];
  today: number;
  header: ReactElement;
  emptyText?: string;
  title?: string | null;
}

export function TransactionList({
  rows,
  today,
  header,
  title = 'آخر المصاريف',
  emptyText = 'ما في مصاريف لسا. اكبس + وأضف أول مصروف.',
}: Props) {
  const { byId } = useCategories();

  const items = useMemo<Item[]>(
    () =>
      groupByDay(rows).flatMap((g) => [
        { kind: 'day' as const, key: `d${g.dayStart}`, label: dayLabel(g.dayStart, today) },
        ...g.items.map((tx, i) => ({
          kind: 'tx' as const,
          key: `t${tx.id}`,
          tx,
          first: i === 0,
          last: i === g.items.length - 1,
        })),
      ]),
    [rows, today],
  );

  const renderItem = useCallback<ListRenderItem<Item>>(
    ({ item }) =>
      item.kind === 'day' ? (
        <AppText size={12} weight="500" color={colors.muted} style={styles.day}>
          {item.label}
        </AppText>
      ) : (
        <TransactionRow
          tx={item.tx}
          category={item.tx.categoryId ? byId.get(item.tx.categoryId) : undefined}
          first={item.first}
          last={item.last}
        />
      ),
    [byId],
  );

  return (
    <FlashList
      data={items}
      renderItem={renderItem}
      keyExtractor={(item) => item.key}
      getItemType={(item) => item.kind}
      ListHeaderComponent={
        <View style={styles.header}>
          {header}
          {title ? (
            <AppText size={17} weight="600">
              {title}
            </AppText>
          ) : null}
          {items.length === 0 ? <EmptyState text={emptyText} /> : null}
        </View>
      }
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: layout.screenPadding, paddingBottom: space.xxxl },
  header: { gap: space.xxl, paddingBottom: space.sm },
  day: { paddingTop: space.lg, paddingBottom: space.sm },
});
