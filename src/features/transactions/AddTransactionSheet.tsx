import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { INCOME_KINDS, type IncomeKind } from '@/domain/categories';
import { startOfDay, type Cycle } from '@/domain/cycle';
import { dayLabel } from '@/domain/dates';
import { displayAmount, keypadFils, pressKey, type KeypadKey } from '@/domain/keypad';
import { formatFils } from '@/domain/money';
import { categoryIcon, useCategories } from '@/features/categories/useCategories';
import { useViewedCycle } from '@/features/cycle/useCurrentCycle';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { Chip } from '@/ui/components/Chip';
import { Keypad } from '@/ui/components/Keypad';
import { Segmented } from '@/ui/components/Segmented';
import { SheetHeader } from '@/ui/components/SheetHeader';
import { TextField } from '@/ui/components/TextField';
import { colors, space } from '@/ui/theme';
import { toast } from '@/ui/toast';

import { DatePicker } from './DatePicker';
import { addExpense, addIncome, type Repeat } from './repository';

type Mode = 'expense' | 'income';
type Day = 'today' | 'yesterday' | 'other';

const MODES = [
  { id: 'expense', label: 'مصروف' },
  { id: 'income', label: 'دخل' },
] as const;

const DAYS = [
  { id: 'today', label: 'اليوم' },
  { id: 'yesterday', label: 'أمس' },
] as const;

function defaultPastDay(cycle: Cycle): number {
  const lastDay = new Date(cycle.end - DAY_MS);
  return new Date(lastDay.getFullYear(), lastDay.getMonth(), lastDay.getDate(), 12).getTime();
}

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
  const { cycle, today, current } = useViewedCycle();
  const [day, setDay] = useState<Day>(current ? 'today' : 'other');
  const [pickedAt, setPickedAt] = useState(() => Math.min(Date.now(), defaultPastDay(cycle)));
  const [picking, setPicking] = useState(false);
  const [repeat, setRepeat] = useState<Repeat>('none');

  const onKey = useCallback((k: KeypadKey) => setAmount((a) => pressKey(a, k)), []);
  const fils = keypadFils(amount);
  const isIncome = mode === 'income';

  const save = () => {
    if (!fils) return;
    const occurredAt = day === 'other' ? pickedAt : Date.now() - (day === 'yesterday' ? DAY_MS : 0);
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
          <Chip
            key={d.id}
            {...d}
            variant="outline"
            selected={day === d.id}
            onPress={(id) => {
              setDay(id);
              setPicking(false);
            }}
          />
        ))}
        <Chip
          id="other"
          label={day === 'other' ? dayLabel(startOfDay(pickedAt), today) : 'تاريخ ثاني'}
          icon="calendar"
          variant="outline"
          selected={day === 'other'}
          onPress={() => {
            setDay('other');
            setPicking((p) => !p);
          }}
        />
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

      {picking ? (
        <DatePicker
          value={pickedAt}
          max={today}
          onPick={(y, m, d) => {
            setPickedAt(new Date(y, m, d, 12).getTime());
            setPicking(false);
          }}
        />
      ) : (
        <Keypad onPress={onKey} />
      )}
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
