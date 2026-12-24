import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Transaction } from '@/db/schema';
import { CASH_CATEGORY_ID, INCOME_KINDS, type IncomeKind } from '@/domain/categories';
import { startOfDay } from '@/domain/cycle';
import { dayLabel } from '@/domain/dates';
import { formatFils, parseAmount } from '@/domain/money';
import { useCategories } from '@/features/categories/useCategories';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { Chip } from '@/ui/components/Chip';
import { Icon } from '@/ui/components/Icon';
import { Segmented } from '@/ui/components/Segmented';
import { SheetHeader } from '@/ui/components/SheetHeader';
import { TextField } from '@/ui/components/TextField';
import { useToday } from '@/ui/hooks/useToday';
import { colors, monoFamily, radius, space } from '@/ui/theme';
import { toast } from '@/ui/toast';

import { useTransaction } from './queries';
import {
  changeTransactionType,
  deleteTransaction,
  updateTransaction,
  type TransactionPatch,
} from './repository';

const TYPES = [
  { id: 'expense', label: 'مصروف' },
  { id: 'income', label: 'دخل' },
] as const;

export function TransactionDetailSheet({ id }: { id: number }) {
  const tx = useTransaction(id);
  if (!tx) return null;
  return <DetailForm key={tx.id} tx={tx} />;
}

function DetailForm({ tx }: { tx: Transaction }) {
  const insets = useSafeAreaInsets();
  const today = useToday();
  const { pickable } = useCategories();

  const [name, setName] = useState<string | null>(null);
  const [amount, setAmount] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const income = tx.type === 'income';
  const cash = tx.categoryId === CASH_CATEGORY_ID;

  const save = (patch: TransactionPatch) => {
    try {
      updateTransaction(tx.id, patch);
    } catch {
      toast('القيمة مش صحيحة');
    }
  };

  const commitName = () => {
    if (name === null) return;
    if (name.trim() && name.trim() !== tx.name) save({ name: name.trim() });
    setName(null);
  };
  const commitAmount = () => {
    if (amount === null) return;
    const fils = parseAmount(amount);
    if (fils && fils !== tx.amountFils) save({ amountFils: fils });
    else if (!fils) toast('المبلغ مش صحيح');
    setAmount(null);
  };
  const commitNote = () => {
    if (note === null) return;
    if (note.trim() !== tx.note) save({ note: note.trim() });
    setNote(null);
  };

  const close = () => {
    commitName();
    commitAmount();
    commitNote();
    router.back();
  };

  const confirmDelete = () =>
    Alert.alert('حذف', `بدك تحذف "${tx.name}"؟`, [
      { text: 'لا', style: 'cancel' },
      {
        text: 'احذف',
        style: 'destructive',
        onPress: () => {
          deleteTransaction(tx.id);
          router.back();
          toast('انحذف');
        },
      },
    ]);

  return (
    <View style={[styles.sheet, { paddingBottom: insets.bottom + space.xl }]}>
      <SheetHeader title={income ? 'تفاصيل الدخل' : 'تفاصيل المصروف'} />
      <AppText size={13} color={colors.muted} style={styles.meta}>
        {dayLabel(startOfDay(tx.occurredAt), today)} ·{' '}
        {tx.source === 'sms'
          ? 'من رسالة بنك'
          : tx.source === 'split'
            ? 'من توزيع كاش'
            : 'إدخال يدوي'}
      </AppText>

      {cash ? null : (
        <Segmented
          options={TYPES}
          value={tx.type}
          onChange={(type) => type !== tx.type && changeTransactionType(tx.id, type)}
        />
      )}

      <View style={styles.fieldsRow}>
        <View style={styles.flex2}>
          <TextField
            label="الاسم"
            value={name ?? tx.name}
            onChangeText={setName}
            onEndEditing={commitName}
            maxLength={60}
          />
        </View>
        <View style={styles.flex1}>
          <TextField
            label="المبلغ (د.أ)"
            value={amount ?? formatFils(tx.amountFils).replace(/,/g, '')}
            onChangeText={setAmount}
            onEndEditing={commitAmount}
            keyboardType="decimal-pad"
            style={styles.amountInput}
          />
        </View>
      </View>

      {cash ? null : (
        <View style={styles.block}>
          <AppText size={13} color={colors.muted}>
            {income ? 'النوع' : 'الفئة'}
          </AppText>
          <View style={styles.chips}>
            {income
              ? INCOME_KINDS.map((k) => (
                  <Chip
                    key={k.id}
                    id={k.id}
                    label={k.label}
                    selected={tx.incomeKind === k.id}
                    onPress={(kind: IncomeKind) => save({ incomeKind: kind })}
                  />
                ))
              : pickable.map((c) => (
                  <Chip
                    key={c.id}
                    id={c.id}
                    label={c.label}
                    selected={tx.categoryId === c.id}
                    onPress={(categoryId) => save({ categoryId })}
                  />
                ))}
          </View>
        </View>
      )}

      <TextField
        label="ملاحظة"
        value={note ?? tx.note}
        onChangeText={setNote}
        onEndEditing={commitNote}
        placeholder="أضف ملاحظة"
        maxLength={120}
      />

      {cash ? (
        <Button
          label="وزّع الكاش على فئات"
          variant="dark"
          onPress={() => router.replace({ pathname: '/split/[id]', params: { id: String(tx.id) } })}
        />
      ) : null}

      {!income && !cash && tx.merchantRaw ? (
        <Pressable
          onPress={() =>
            router.replace({
              pathname: '/merchant',
              params: { raw: tx.merchantRaw ?? '', expenseId: String(tx.id) },
            })
          }
          accessibilityRole="button"
          style={styles.merchant}
        >
          <View style={styles.flex1}>
            <AppText size={14} weight="500">
              تعديل التاجر لكل الرسائل
            </AppText>
            <AppText size={12} color={colors.muted} style={styles.raw} numberOfLines={1}>
              {tx.merchantRaw}
            </AppText>
          </View>
          <Icon name="chevronForward" size={18} color={colors.faint} strokeWidth={2} />
        </Pressable>
      ) : null}

      <View style={styles.actions}>
        <Button label="حذف" variant="danger" onPress={confirmDelete} style={styles.flex1} />
        <Button label="تم" onPress={close} style={styles.flex1} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { paddingHorizontal: space.xl, paddingTop: space.xl, gap: space.lg },
  meta: { marginTop: -space.sm },
  fieldsRow: { flexDirection: 'row', gap: space.sm },
  flex1: { flex: 1 },
  flex2: { flex: 2 },
  amountInput: { textAlign: 'left', fontVariant: ['tabular-nums'] },
  block: { gap: space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  merchant: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: 14,
    paddingHorizontal: space.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.bg,
  },
  raw: { fontFamily: monoFamily, writingDirection: 'ltr', textAlign: 'right' },
  actions: { flexDirection: 'row', gap: space.sm },
});
