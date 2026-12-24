import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { startOfDay } from '@/domain/cycle';
import { dayLabel } from '@/domain/dates';
import { formatFils, parseAmount } from '@/domain/money';
import type { Allocation } from '@/domain/split';
import { useCategories } from '@/features/categories/useCategories';
import { useCashEntries } from '@/features/sms/queries';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { Chip } from '@/ui/components/Chip';
import { Icon } from '@/ui/components/Icon';
import { Money } from '@/ui/components/Money';
import { SheetHeader } from '@/ui/components/SheetHeader';
import { useToday } from '@/ui/hooks/useToday';
import { colors, fontFamily, radius, space } from '@/ui/theme';
import { toast } from '@/ui/toast';

import { splitCash } from './split';

export function CashSplitSheet({ id }: { id: number | 'all' }) {
  const insets = useSafeAreaInsets();
  const today = useToday();
  const all = useCashEntries();
  const entries = id === 'all' ? all : all.filter((e) => e.id === id);
  const { pickable, byId } = useCategories();

  const [allocations, setAllocations] = useState<Allocation[]>([]);
  const [categoryId, setCategoryId] = useState('rest');
  const [value, setValue] = useState('');

  const first = entries[0];
  if (!first) return null;
  const total = entries.reduce((s, e) => s + e.amountFils, 0);
  const used = allocations.reduce((s, a) => s + a.amountFils, 0);
  const left = total - used;
  const typed = parseAmount(value);
  const canAdd = !!typed && typed <= left;

  const add = () => {
    if (!canAdd || !typed) return;
    setAllocations((list) => [...list, { categoryId, amountFils: typed }]);
    setValue('');
  };

  const save = () => {
    try {
      const remainder = splitCash(
        entries.map((e) => e.id),
        allocations,
      );
      toast(remainder > 0 ? `توزّع، وظل ${formatFils(remainder)} كاش مش مصنّف` : 'توزّع الكاش كامل');
      router.back();
    } catch (e) {
      console.error(e);
      toast('ما انحفظ التوزيع');
    }
  };

  return (
    <View style={[styles.sheet, { paddingBottom: insets.bottom + space.xl }]}>
      <SheetHeader title="توزيع الكاش" />

      <View style={styles.summary}>
        {entries.length === 1 ? (
          <AppText size={13} color={colors.muted}>
            {first.name} · {dayLabel(startOfDay(first.occurredAt), today)}
          </AppText>
        ) : (
          entries.map((e) => (
            <View key={e.id} style={styles.entryRow}>
              <AppText size={13} color={colors.muted} style={styles.flex} numberOfLines={1}>
                {e.name} · {dayLabel(startOfDay(e.occurredAt), today)}
              </AppText>
              <Money fils={e.amountFils} size={13} color={colors.muted} />
            </View>
          ))
        )}
        <AppText size={15}>
          {'باقي للتوزيع '}
          <Money fils={left} size={22} weight="700" />
          <AppText size={15} color={colors.muted}>
            {' من '}
          </AppText>
          <Money fils={total} size={15} color={colors.muted} />
        </AppText>
      </View>

      {allocations.length ? (
        <View style={styles.allocBox}>
          {allocations.map((a, i) => (
            <View key={`${a.categoryId}-${i}`} style={[styles.allocRow, i > 0 && styles.divider]}>
              <AppText size={14} style={styles.flex}>
                {byId.get(a.categoryId)?.label}
              </AppText>
              <Money fils={a.amountFils} size={14} weight="600" />
              <Pressable
                onPress={() => setAllocations((list) => list.filter((_, j) => j !== i))}
                accessibilityRole="button"
                accessibilityLabel="إزالة"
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
            onChangeText={setValue}
            keyboardType="decimal-pad"
            placeholder="0.000"
            placeholderTextColor={colors.disabled}
            accessibilityLabel="المبلغ"
            style={styles.input}
            onSubmitEditing={add}
          />
          <Pressable
            onPress={() => setValue((left / 1000).toFixed(3))}
            style={[styles.small, { backgroundColor: colors.chip }]}
          >
            <AppText size={13}>الباقي</AppText>
          </Pressable>
          <Pressable
            onPress={add}
            disabled={!canAdd}
            style={[styles.small, { backgroundColor: canAdd ? colors.ink : colors.disabled }]}
          >
            <AppText size={14} weight="600" color={colors.surface}>
              أضف
            </AppText>
          </Pressable>
        </View>
      </View>

      <Button
        label={left > 0 && allocations.length ? 'حفظ، والباقي يظل كاش' : 'حفظ التوزيع'}
        onPress={save}
        disabled={!allocations.length}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { paddingHorizontal: space.xl, paddingTop: space.xl, gap: space.lg },
  summary: { gap: space.xs },
  entryRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  allocBox: { borderRadius: radius.lg, backgroundColor: colors.bg, paddingHorizontal: space.lg },
  allocRow: { height: 48, flexDirection: 'row', alignItems: 'center', gap: space.md },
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
    height: 48,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    backgroundColor: colors.bg,
    fontFamily: fontFamily['400'],
    fontSize: 16,
    color: colors.ink,
    textAlign: 'left',
  },
  small: {
    height: 48,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
