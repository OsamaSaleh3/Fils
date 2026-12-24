import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Category } from '@/db/schema';
import { parseAmount } from '@/domain/money';
import { useCategories } from '@/features/categories/useCategories';
import { useCurrentCycle } from '@/features/cycle/useCurrentCycle';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { Chip } from '@/ui/components/Chip';
import { Money } from '@/ui/components/Money';
import { SheetHeader } from '@/ui/components/SheetHeader';
import { TextField } from '@/ui/components/TextField';
import { colors, space } from '@/ui/theme';
import { toast } from '@/ui/toast';

import { useCategorySpend } from './queries';
import { setCategoryLimit } from './repository';

const QUICK = [50, 100, 150, 200] as const;

export function BudgetLimitSheet({ categoryId }: { categoryId: string }) {
  const category = useCategories().byId.get(categoryId);
  return category ? <LimitForm category={category} /> : null;
}

function LimitForm({ category }: { category: Category }) {
  const insets = useSafeAreaInsets();
  const { cycle } = useCurrentCycle();
  const spent = useCategorySpend(cycle).get(category.id) ?? 0;
  const [value, setValue] = useState(
    category.limitFils ? (category.limitFils / 1000).toFixed(3) : '',
  );
  const limit = value.trim() === '' ? 0 : parseAmount(value);

  const save = () => {
    if (limit === null) return;
    setCategoryLimit(category.id, limit);
    toast(limit ? `انحفظ حد ${category.label}` : `انشال حد ${category.label}`);
    router.back();
  };

  return (
    <View style={[styles.sheet, { paddingBottom: insets.bottom + space.xl }]}>
      <SheetHeader title={`حد ${category.label}`} />
      <AppText size={14} color={colors.muted}>
        {'صرفت '}
        <Money fils={spent} size={14} weight="600" color={colors.ink} />
        {` على ${category.label} هذا الشهر`}
      </AppText>
      <TextField
        label="الحد الشهري بالدينار (0 = بدون حد)"
        value={value}
        onChangeText={setValue}
        keyboardType="decimal-pad"
        placeholder="0.000"
        style={styles.amount}
        onSubmitEditing={save}
      />
      <View style={styles.chips}>
        {QUICK.map((n) => (
          <Chip
            key={n}
            id={`${n}.000`}
            label={`${n}.000`}
            selected={value === `${n}.000`}
            onPress={setValue}
          />
        ))}
      </View>
      <Button label="حفظ الحد" onPress={save} disabled={limit === null} />
      <Button
        label="تعديل اسم الفئة وأيقونتها"
        variant="soft"
        onPress={() => router.replace({ pathname: '/category/[id]', params: { id: category.id } })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { paddingHorizontal: space.xl, paddingTop: space.xl, gap: space.lg },
  amount: { textAlign: 'left' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
