import { router } from 'expo-router';
import { Alert, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { dueText, frequencyText } from '@/domain/recurring';
import { useCategories } from '@/features/categories/useCategories';
import { addRecurringPayment } from '@/features/transactions/repository';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { Money } from '@/ui/components/Money';
import { SheetHeader } from '@/ui/components/SheetHeader';
import { useToday } from '@/ui/hooks/useToday';
import { colors, space } from '@/ui/theme';
import { toast } from '@/ui/toast';

import { useRecurring } from './queries';
import { deleteRecurring } from './repository';

export function RecurringSheet({ id }: { id: number }) {
  const insets = useSafeAreaInsets();
  const today = useToday();
  const item = useRecurring(today).find((r) => r.id === id);
  const { byId } = useCategories();
  if (!item) return null;

  const pay = () => {
    addRecurringPayment(item.id);
    toast(`انسجلت دفعة ${item.name}`);
    router.back();
  };

  const remove = () =>
    Alert.alert('حذف الالتزام؟', 'الدفعات اللي سجلتها قبل بتضل بمصاريفك.', [
      { text: 'إلغاء', style: 'cancel' },
      {
        text: 'حذف',
        style: 'destructive',
        onPress: () => {
          deleteRecurring(item.id);
          toast('انحذف الالتزام');
          router.back();
        },
      },
    ]);

  return (
    <View style={[styles.sheet, { paddingBottom: insets.bottom + space.xl }]}>
      <SheetHeader title={item.name} />
      <View style={styles.summary}>
        <AppText size={15} color={colors.muted}>
          <Money fils={item.amountFils} size={28} weight="700" color={colors.ink} />
          {' د.أ'}
        </AppText>
        <AppText size={13} color={colors.muted}>
          {`${frequencyText(item)} · ${byId.get(item.categoryId)?.label ?? ''} · ${dueText(item.dueInDays)}`}
        </AppText>
      </View>
      <Button label="سجّل الدفعة كمصروف اليوم" onPress={pay} />
      <Button label="حذف الالتزام" variant="danger" onPress={remove} />
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { paddingHorizontal: space.xl, paddingTop: space.xl, gap: space.lg },
  summary: { gap: space.xs },
});
