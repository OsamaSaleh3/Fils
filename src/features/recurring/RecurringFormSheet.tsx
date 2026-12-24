import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { WEEKDAYS } from '@/domain/dates';
import { parseAmount } from '@/domain/money';
import type { Frequency } from '@/domain/recurring';
import { useCategories } from '@/features/categories/useCategories';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { Chip } from '@/ui/components/Chip';
import { Segmented } from '@/ui/components/Segmented';
import { SheetHeader } from '@/ui/components/SheetHeader';
import { TextField } from '@/ui/components/TextField';
import { colors, space } from '@/ui/theme';
import { toast } from '@/ui/toast';

import { addRecurring } from './repository';

const FREQUENCIES = [
  { id: 'monthly', label: 'شهري' },
  { id: 'weekly', label: 'أسبوعي' },
] as const;
const MONTH_DAYS = Array.from({ length: 28 }, (_, i) => i + 1);

export function RecurringFormSheet() {
  const insets = useSafeAreaInsets();
  const { pickable } = useCategories();
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('sub');
  const [frequency, setFrequency] = useState<Frequency>('monthly');
  const [day, setDay] = useState(1);
  const amountFils = parseAmount(amount);
  const ok = !!name.trim() && !!amountFils;

  const changeFrequency = (f: Frequency) => {
    setFrequency(f);
    setDay(f === 'monthly' ? 1 : 0);
  };

  const save = () => {
    if (!ok || !amountFils) return;
    addRecurring({ name, amountFils, categoryId, frequency, day });
    toast('انضاف الالتزام');
    router.back();
  };

  const days =
    frequency === 'monthly'
      ? MONTH_DAYS.map((d) => ({ value: d, label: String(d) }))
      : WEEKDAYS.map((label, value) => ({ value, label }));

  return (
    <View style={[styles.sheet, { paddingBottom: insets.bottom + space.xl }]}>
      <SheetHeader title="التزام جديد" />
      <TextField label="الاسم" value={name} onChangeText={setName} placeholder="قسط، اشتراك…" />
      <TextField
        label="المبلغ (د.أ)"
        value={amount}
        onChangeText={setAmount}
        keyboardType="decimal-pad"
        placeholder="0.000"
        style={styles.ltr}
      />
      <View style={styles.block}>
        <AppText size={13} color={colors.muted}>
          الفئة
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
          التكرار
        </AppText>
        <Segmented options={FREQUENCIES} value={frequency} onChange={changeFrequency} />
      </View>
      <View style={styles.block}>
        <AppText size={13} color={colors.muted}>
          {frequency === 'monthly' ? 'يوم الشهر' : 'يوم الأسبوع'}
        </AppText>
        <View style={styles.chips}>
          {days.map((d) => (
            <Chip
              key={d.value}
              id={String(d.value)}
              label={d.label}
              selected={day === d.value}
              onPress={() => setDay(d.value)}
            />
          ))}
        </View>
      </View>
      <Button label="حفظ الالتزام" onPress={save} disabled={!ok} />
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { paddingHorizontal: space.xl, paddingTop: space.xl, gap: space.lg },
  ltr: { textAlign: 'left' },
  block: { gap: space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
