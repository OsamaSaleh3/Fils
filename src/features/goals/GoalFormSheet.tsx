import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GOAL_MONTHS, monthsText, weeklyNeed, weeksInMonths } from '@/domain/goals';
import { formatFils, parseAmount } from '@/domain/money';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { Chip } from '@/ui/components/Chip';
import { SheetHeader } from '@/ui/components/SheetHeader';
import { ToggleRow } from '@/ui/components/ToggleRow';
import { TextField } from '@/ui/components/TextField';
import { colors, radius, space } from '@/ui/theme';
import { toast } from '@/ui/toast';

import { addGoal } from './repository';

export function GoalFormSheet() {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [months, setMonths] = useState<number>(3);
  const [fromSalary, setFromSalary] = useState(true);
  const target = parseAmount(amount);
  const ok = !!name.trim() && !!target;
  const monthly = target ? Math.ceil(target / months) : 0;

  const save = () => {
    if (!ok || !target) return;
    addGoal({
      name,
      targetFils: target,
      targetMonths: months,
      monthlyFils: fromSalary ? monthly : null,
    });
    toast('انضاف الهدف');
    router.back();
  };

  return (
    <View style={[styles.sheet, { paddingBottom: insets.bottom + space.xl }]}>
      <SheetHeader title="هدف ادخار جديد" />
      <TextField label="الهدف" value={name} onChangeText={setName} placeholder="سفرة، سيارة…" />
      <TextField
        label="المبلغ (د.أ)"
        value={amount}
        onChangeText={setAmount}
        keyboardType="decimal-pad"
        placeholder="500.000"
        style={styles.ltr}
      />
      <View style={styles.block}>
        <AppText size={13} color={colors.muted}>
          بدي أوصله خلال
        </AppText>
        <View style={styles.chips}>
          {GOAL_MONTHS.map((n) => (
            <Chip
              key={n}
              id={String(n)}
              label={monthsText(n)}
              selected={months === n}
              onPress={() => setMonths(n)}
            />
          ))}
        </View>
      </View>
      <View style={styles.hint}>
        <AppText size={13} color={colors.brandInk}>
          {target
            ? `لازم توفّر ${formatFils(weeklyNeed(target, weeksInMonths(months)))} د.أ بالأسبوع، يعني تقريبا ${formatFils(Math.ceil(target / months))} بالشهر.`
            : 'اكتب المبلغ وبنحسبلك كم توفّر بالأسبوع.'}
        </AppText>
      </View>
      <View style={styles.toggle}>
        <ToggleRow
          title="اقتطع من كل راتب تلقائيا"
          subtitle={
            monthly
              ? `بينحط ${formatFils(monthly)} د.أ بالهدف كل ما ينزل راتبك`
              : 'المبلغ بنحسبه من الهدف والمدة'
          }
          value={fromSalary}
          onChange={setFromSalary}
        />
      </View>
      <Button label="حفظ الهدف" onPress={save} disabled={!ok} />
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { paddingHorizontal: space.xl, paddingTop: space.xl, gap: space.lg },
  ltr: { textAlign: 'left' },
  block: { gap: space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  toggle: { borderRadius: radius.lg, backgroundColor: colors.bg, paddingHorizontal: space.lg },
  hint: { padding: space.md + 2, borderRadius: radius.md, backgroundColor: colors.brandSoft },
});
