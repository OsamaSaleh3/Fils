import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { merchantPattern, resolveMerchant } from '@/domain/sms/merchants';
import { useCategories } from '@/features/categories/useCategories';
import { useMerchantRules } from '@/features/sms/queries';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { Chip } from '@/ui/components/Chip';
import { SheetHeader } from '@/ui/components/SheetHeader';
import { TextField } from '@/ui/components/TextField';
import { ToggleRow } from '@/ui/components/ToggleRow';
import { colors, monoFamily, radius, space } from '@/ui/theme';
import { toast } from '@/ui/toast';

import { countPastMatches, saveMerchant } from './repository';

interface Props {
  raw: string;
  expenseId: number | null;
  smsId: number | null;
}

export function MerchantEditSheet({ raw, expenseId, smsId }: Props) {
  const insets = useSafeAreaInsets();
  const rules = useMerchantRules();
  const { pickable, byId } = useCategories();

  const initial = useMemo(() => resolveMerchant(raw, rules), [raw, rules]);
  const [name, setName] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [future, setFuture] = useState(true);
  const [past, setPast] = useState(true);

  const nameValue = name ?? (initial.how === 'none' ? '' : initial.name);
  const categoryValue = categoryId ?? (initial.how === 'none' ? null : initial.categoryId);
  const pattern = merchantPattern(raw);
  const pastCount = useMemo(() => countPastMatches(raw, expenseId), [raw, expenseId]);
  const ok = !!nameValue.trim() && !!categoryValue;

  const save = () => {
    if (!ok || !categoryValue) return;
    try {
      saveMerchant({
        raw,
        displayName: nameValue,
        categoryId: categoryValue,
        applyToFuture: future,
        applyToPast: past,
        expenseId,
        smsId,
      });
      const label = byId.get(categoryValue)?.label ?? '';
      toast(future ? `انحفظ. رسائل ${pattern} الجاية بتروح لـ ${label}` : 'انحفظ التعديل');
      router.back();
    } catch (e) {
      console.error(e);
      toast('ما انحفظ، جرّب مرة ثانية');
    }
  };

  return (
    <View style={[styles.sheet, { paddingBottom: insets.bottom + space.xl }]}>
      <SheetHeader title="تعديل التاجر" />

      <View style={styles.block}>
        <AppText size={13} color={colors.muted}>
          الاسم كما وصل من البنك
        </AppText>
        <View style={styles.rawBox}>
          <AppText size={13} color={colors.inkSoft} style={styles.mono}>
            {raw || '—'}
          </AppText>
        </View>
      </View>

      <TextField
        label="الاسم اللي بدك تشوفه"
        value={nameValue}
        onChangeText={setName}
        placeholder="مثلا: Netflix"
        maxLength={60}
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
              selected={categoryValue === c.id}
              onPress={setCategoryId}
            />
          ))}
        </View>
      </View>

      <View style={styles.toggles}>
        <ToggleRow
          title="طبّقها على الرسائل الجاية"
          subtitle={`أي رسالة تبدأ بـ ${pattern}`}
          value={future}
          onChange={setFuture}
        />
        <ToggleRow
          title="وحدّث المصاريف السابقة"
          subtitle={
            pastCount
              ? `${pastCount} مصاريف سابقة من نفس التاجر`
              : 'ما في مصاريف سابقة من نفس التاجر'
          }
          value={past}
          onChange={setPast}
          divider
        />
      </View>

      <Button label={smsId !== null ? 'حفظ واستيراد' : 'حفظ'} onPress={save} disabled={!ok} />
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { paddingHorizontal: space.xl, paddingTop: space.xl, gap: space.lg },
  block: { gap: space.sm },
  rawBox: {
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    backgroundColor: colors.bg,
  },
  mono: { fontFamily: monoFamily, writingDirection: 'ltr', textAlign: 'left' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  toggles: { borderRadius: radius.lg, backgroundColor: colors.bg, paddingHorizontal: space.lg },
});
