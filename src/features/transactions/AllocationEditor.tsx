import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { parseAmount, type Fils } from '@/domain/money';
import type { Allocation } from '@/domain/split';
import { guardAmount } from '@/features/amounts/AmountField';
import { useCategories } from '@/features/categories/useCategories';
import { AppText } from '@/ui/components/AppText';
import { Chip } from '@/ui/components/Chip';
import { Icon } from '@/ui/components/Icon';
import { Money } from '@/ui/components/Money';
import { numberInputStyle } from '@/ui/components/numberInput';
import { colors, fontFamily, radius, space } from '@/ui/theme';

interface Props {
  total: Fils;
  allocations: readonly Allocation[];
  onChange: (allocations: Allocation[]) => void;
}

export function AllocationEditor({ total, allocations, onChange }: Props) {
  const { pickable, byId } = useCategories();
  const [categoryId, setCategoryId] = useState('rest');
  const [value, setValue] = useState('');

  const left = total - allocations.reduce((s, a) => s + a.amountFils, 0);
  const typed = parseAmount(value);
  const canAdd = !!typed && typed <= left;

  const add = () => {
    if (!canAdd || !typed) return;
    onChange([...allocations, { categoryId, amountFils: typed }]);
    setValue('');
  };

  return (
    <View style={styles.root}>
      {allocations.length ? (
        <View style={styles.allocBox}>
          {allocations.map((a, i) => (
            <View key={`${a.categoryId}-${i}`} style={[styles.allocRow, i > 0 && styles.divider]}>
              <AppText size={14} style={styles.flex} numberOfLines={2}>
                {byId.get(a.categoryId)?.label}
              </AppText>
              <Money fils={a.amountFils} size={14} weight="600" />
              <Pressable
                onPress={() => onChange(allocations.filter((_, j) => j !== i))}
                accessibilityRole="button"
                accessibilityLabel="إزالة"
                hitSlop={6}
                style={styles.remove}
              >
                <Icon name="close" size={12} strokeWidth={2.6} />
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.block}>
        <AppText size={13} color={colors.muted}>
          1. اختار الفئة
        </AppText>
        <View style={styles.chips}>
          {pickable.map((c) => (
            <Chip
              key={c.id}
              id={c.id}
              label={c.label}
              selected={categoryId === c.id}
              onPress={setCategoryId}
            />
          ))}
        </View>
      </View>

      <View style={styles.block}>
        <AppText size={13} color={colors.muted}>
          2. كم صرفت عليها
        </AppText>
        <View style={styles.inputRow}>
          <TextInput
            value={value}
            onChangeText={guardAmount(setValue)}
            keyboardType="decimal-pad"
            placeholder="0.000"
            placeholderTextColor={colors.disabled}
            accessibilityLabel="المبلغ"
            style={[styles.input, numberInputStyle]}
            onSubmitEditing={add}
          />
          <Pressable
            onPress={() => setValue((left / 1000).toFixed(3))}
            accessibilityRole="button"
            style={[styles.small, { backgroundColor: colors.chip }]}
          >
            <AppText size={13}>الباقي</AppText>
          </Pressable>
          <Pressable
            onPress={add}
            disabled={!canAdd}
            accessibilityRole="button"
            style={[styles.small, { backgroundColor: canAdd ? colors.ink : colors.disabled }]}
          >
            <AppText size={14} weight="600" color={colors.surface}>
              أضف
            </AppText>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: space.lg },
  allocBox: { borderRadius: radius.lg, backgroundColor: colors.bg, paddingHorizontal: space.lg },
  allocRow: {
    minHeight: 48,
    paddingVertical: space.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  divider: { borderTopWidth: 1, borderTopColor: colors.hairline },
  flex: { flex: 1 },
  remove: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  block: { gap: space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  inputRow: { flexDirection: 'row', gap: space.sm },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    backgroundColor: colors.bg,
    fontFamily: fontFamily['400'],
    fontSize: 16,
    color: colors.ink,
    textAlign: 'left',
  },
  small: {
    minHeight: 48,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
