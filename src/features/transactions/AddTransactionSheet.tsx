import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { INCOME_KINDS, type IncomeKind } from '@/domain/categories';
import { displayAmount, keypadFils, pressKey, type KeypadKey } from '@/domain/keypad';
import { formatFils } from '@/domain/money';
import { categoryIcon, useCategories } from '@/features/categories/useCategories';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { Chip } from '@/ui/components/Chip';
import { Keypad } from '@/ui/components/Keypad';
import { Segmented } from '@/ui/components/Segmented';
import { SheetHeader } from '@/ui/components/SheetHeader';
import { TextField } from '@/ui/components/TextField';
import { colors, space } from '@/ui/theme';
import { toast } from '@/ui/toast';

import { addExpense, addIncome, type Repeat } from './repository';

type Mode = 'expense' | 'income';
type Day = 'today' | 'yesterday';

const MODES = [
  { id: 'expense', label: 'مصروف' },
  { id: 'income', label: 'دخل' },
] as const;

const DAYS = [
  { id: 'today', label: 'اليوم' },
  { id: 'yesterday', label: 'أمس' },
] as const;

const REPEATS = [
  { id: 'none', label: 'بدون تكرار' },
  { id: 'monthly', label: 'شهري' },
  { id: 'weekly', label: 'أسبوعي' },
] as const;

const DAY_MS = 24 * 60 * 60 * 1000;
const LRI = '\u2066';
const PDI = '\u2069';

export function AddTransactionSheet() {
  const insets = useSafeAreaInsets();
  const { pickable, byId } = useCategories();

  const [mode, setMode] = useState<Mode>('expense');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('rest');
  const [incomeKind, setIncomeKind] = useState<IncomeKind>('salary');
  const [note, setNote] = useState('');
  const [day, setDay] = useState<Day>('today');
  const [repeat, setRepeat] = useState<Repeat>('none');

  const onKey = useCallback((k: KeypadKey) => setAmount((a) => pressKey(a, k)), []);
  const fils = keypadFils(amount);
  const isIncome = mode === 'income';

  const save = () => {
    if (!fils) return;
    const occurredAt = Date.now() - (day === 'yesterday' ? DAY_MS : 0);
    try {
      if (isIncome) {
        const { savedToGoalsFils } = addIncome({
          amountFils: fils,
          kind: incomeKind,
          note,
          occurredAt,
        });
        toast(
          `انضاف دخل ${formatFils(fils)} د.أ` +
            (savedToGoalsFils ? `، وانحط ${formatFils(savedToGoalsFils)} بأهدافك` : ''),
        );
      } else {
        addExpense({ amountFils: fils, categoryId, note, occurredAt, repeat });
        const label = byId.get(categoryId)?.label ?? '';
        toast(
          `انضاف ${formatFils(fils)} د.أ لـ ${label}${repeat !== 'none' ? '، وانحفظ كالتزام' : ''}`,
        );
      }
      router.back();
    } catch (e) {
      toast('ما انحفظ، جرّب مرة ثانية');
      console.error(e);
    }
  };

  return (
    <View style={[styles.sheet, { paddingBottom: insets.bottom + space.xl }]}>
      <SheetHeader title={isIncome ? 'دخل جديد' : 'مصروف جديد'} />
      <Segmented options={MODES} value={mode} onChange={setMode} />

      <View style={styles.amountRow}>
        <AppText
          size={48}
          weight="700"
          color={!fils ? colors.disabled : isIncome ? colors.brandInk : colors.ink}
          style={styles.amount}
        >
          {`${LRI}${isIncome ? '+' : ''}${displayAmount(amount)}${PDI}`}
        </AppText>
        <AppText size={17} color={colors.muted}>
          د.أ
        </AppText>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipsScroll}
        contentContainerStyle={styles.chipsRow}
      >
        {isIncome
          ? INCOME_KINDS.map((k) => (
              <Chip
                key={k.id}
                id={k.id}
                label={k.label}
                icon="income"
                size="lg"
                selected={incomeKind === k.id}
                onPress={setIncomeKind}
              />
            ))
          : pickable.map((c) => (
              <Chip
                key={c.id}
                id={c.id}
                label={c.label}
                icon={categoryIcon(c)}
                size="lg"
                selected={categoryId === c.id}
                onPress={setCategoryId}
              />
            ))}
        {isIncome ? null : (
          <Chip
            id="new"
            label="فئة جديدة"
            icon="plus"
            size="lg"
            variant="outline"
            selected={false}
            onPress={() => router.push('/category/new')}
          />
        )}
      </ScrollView>

      <TextField
        label="ملاحظة"
        value={note}
        onChangeText={setNote}
        placeholder={isIncome ? 'مثلا: مشروع تصميم' : 'مثلا: عشاء مع الشباب'}
        returnKeyType="done"
        maxLength={80}
      />

      <View style={styles.options}>
        {DAYS.map((d) => (
          <Chip key={d.id} {...d} variant="outline" selected={day === d.id} onPress={setDay} />
        ))}
        {isIncome
          ? null
          : REPEATS.map((r) => (
              <Chip
                key={r.id}
                {...r}
                variant="outline"
                selected={repeat === r.id}
                onPress={setRepeat}
              />
            ))}
      </View>

      <Keypad onPress={onKey} />
      <Button label="حفظ" onPress={save} disabled={!fils} />
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { paddingHorizontal: space.xl, paddingTop: space.xl, gap: space.lg },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: space.sm,
  },
  amount: { fontVariant: ['tabular-nums'], letterSpacing: -1, lineHeight: 56 },
  chipsScroll: { marginHorizontal: -space.xl, flexGrow: 0 },
  chipsRow: { paddingHorizontal: space.xl, gap: space.sm },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
