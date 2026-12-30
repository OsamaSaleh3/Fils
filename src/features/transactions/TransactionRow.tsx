import { router } from 'expo-router';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { Category, Transaction } from '@/db/schema';
import { CASH_CATEGORY_ID, INCOME_KINDS } from '@/domain/categories';
import { AppText } from '@/ui/components/AppText';
import { Icon } from '@/ui/components/Icon';
import { Money } from '@/ui/components/Money';
import { colors, radius, space } from '@/ui/theme';

import { categoryIcon } from '@/features/categories/useCategories';

interface Props {
  tx: Transaction;
  category: Category | undefined;
  first: boolean;
  last: boolean;
}

function subtitle(tx: Transaction, category: Category | undefined): string {
  const base =
    tx.type === 'income'
      ? `دخل · ${INCOME_KINDS.find((k) => k.id === tx.incomeKind)?.label ?? 'أخرى'}`
      : tx.categoryId === CASH_CATEGORY_ID
        ? 'كاش بإيدك · بينحسب لما توزّعه'
        : (category?.label ?? 'أخرى');
  return tx.note ? `${base} · ${tx.note}` : base;
}

export const TransactionRow = memo(function TransactionRow({ tx, category, first, last }: Props) {
  const income = tx.type === 'income';
  const cash = tx.categoryId === CASH_CATEGORY_ID;
  return (
    <View style={[styles.card, first && styles.first, last && styles.last]}>
      <Pressable
        onPress={() =>
          router.push({ pathname: '/transaction/[id]', params: { id: String(tx.id) } })
        }
        accessibilityRole="button"
        style={[styles.row, !first && styles.divider]}
      >
        <View
          style={[
            styles.icon,
            { backgroundColor: income ? colors.brandSoft : cash ? colors.segment : colors.chip },
          ]}
        >
          <Icon
            name={income ? 'income' : categoryIcon(category)}
            size={18}
            strokeWidth={1.7}
            color={income ? colors.brandInk : colors.ink}
          />
        </View>
        <View style={styles.text}>
          <AppText size={15} weight="500" numberOfLines={1}>
            {tx.name}
          </AppText>
          <AppText size={12} color={colors.muted} numberOfLines={1}>
            {subtitle(tx, category)}
          </AppText>
        </View>
        <Money
          fils={tx.amountFils}
          signed={income}
          size={15}
          weight="600"
          color={income ? colors.brandInk : cash ? colors.muted : colors.ink}
        />
      </Pressable>
    </View>
  );
});

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, paddingHorizontal: space.lg },
  first: { borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl },
  last: { borderBottomLeftRadius: radius.xl, borderBottomRightRadius: radius.xl },
  row: { height: 64, flexDirection: 'row', alignItems: 'center', gap: space.md },
  divider: { borderTopWidth: 1, borderTopColor: colors.divider },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, minWidth: 0, gap: 2 },
});
