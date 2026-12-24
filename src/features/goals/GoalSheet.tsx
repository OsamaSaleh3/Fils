import { router } from 'expo-router';
import { Alert, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { goalHint, goalProgress, suggestedMonthly } from '@/domain/goals';
import { formatFils } from '@/domain/money';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { Chip } from '@/ui/components/Chip';
import { Money } from '@/ui/components/Money';
import { ProgressBar } from '@/ui/components/ProgressBar';
import { SheetHeader } from '@/ui/components/SheetHeader';
import { ToggleRow } from '@/ui/components/ToggleRow';
import { useToday } from '@/ui/hooks/useToday';
import { colors, radius, space } from '@/ui/theme';
import { toast } from '@/ui/toast';

import { useGoal } from './queries';
import { addToGoal, deleteGoal, setGoalMonthly } from './repository';

const QUICK = [10, 25, 50, 100] as const;

export function GoalSheet({ id }: { id: number }) {
  const insets = useSafeAreaInsets();
  const today = useToday();
  const goal = useGoal(id);
  if (!goal) return null;

  const putIn = (dinars: number) => {
    addToGoal(goal.id, dinars * 1000);
    toast(`انحط ${formatFils(dinars * 1000)} بـ${goal.name}`);
  };

  const done = goal.savedFils >= goal.targetFils;
  const toggleSalary = (on: boolean) => {
    const monthly = on ? suggestedMonthly(goal, today) : null;
    setGoalMonthly(goal.id, monthly || null);
    toast(monthly ? `بينحط ${formatFils(monthly)} من كل راتب` : 'وقف الاقتطاع من الراتب');
  };

  const remove = () =>
    Alert.alert('حذف الهدف؟', goal.name, [
      { text: 'إلغاء', style: 'cancel' },
      {
        text: 'حذف',
        style: 'destructive',
        onPress: () => {
          deleteGoal(goal.id);
          toast('انحذف الهدف');
          router.back();
        },
      },
    ]);

  return (
    <View style={[styles.sheet, { paddingBottom: insets.bottom + space.xl }]}>
      <SheetHeader title={goal.name} />
      <View style={styles.summary}>
        <AppText size={15} color={colors.muted}>
          <Money fils={goal.savedFils} size={28} weight="700" color={colors.ink} />
          {' / '}
          <Money fils={goal.targetFils} size={15} color={colors.muted} />
          {' د.أ'}
        </AppText>
        <ProgressBar value={goalProgress(goal)} height={8} trackColor={colors.chip} />
        <AppText size={13} color={colors.muted}>
          {goalHint(goal, today)}
        </AppText>
      </View>
      <View style={styles.block}>
        <AppText size={13} color={colors.muted}>
          حطّ بالحصالة
        </AppText>
        <View style={styles.chips}>
          {QUICK.map((n) => (
            <Chip
              key={n}
              id={String(n)}
              label={`+${n}`}
              selected={false}
              onPress={() => putIn(n)}
              size="lg"
            />
          ))}
        </View>
      </View>
      {done ? null : (
        <View style={styles.toggle}>
          <ToggleRow
            title="اقتطع من كل راتب تلقائيا"
            subtitle={
              goal.monthlyFils
                ? `بينحط ${formatFils(goal.monthlyFils)} د.أ كل ما ينزل راتبك`
                : `بنحسبلك ${formatFils(suggestedMonthly(goal, today))} د.أ بالشهر لتوصله بالموعد`
            }
            value={!!goal.monthlyFils}
            onChange={toggleSalary}
          />
        </View>
      )}
      <Button label="حذف الهدف" variant="danger" onPress={remove} />
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { paddingHorizontal: space.xl, paddingTop: space.xl, gap: space.lg },
  summary: { gap: space.sm },
  block: { gap: space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  toggle: { borderRadius: radius.lg, backgroundColor: colors.bg, paddingHorizontal: space.lg },
});
