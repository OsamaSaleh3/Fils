import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Transaction } from '@/db/schema';
import { NotEnoughCashError } from '@/domain/cashAdjust';
import {
  CASH_CATEGORY_ID,
  INCOME_KINDS,
  OTHER_CATEGORY_ID,
  type IncomeKind,
} from '@/domain/categories';
import { startOfDay } from '@/domain/cycle';
import { dayLabel, moveToDay } from '@/domain/dates';
import { formatFils, parseAmount } from '@/domain/money';
import { useCategories } from '@/features/categories/useCategories';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { Chip } from '@/ui/components/Chip';
import { Icon } from '@/ui/components/Icon';
import { Segmented } from '@/ui/components/Segmented';
import { SheetHeader } from '@/ui/components/SheetHeader';
import { AmountField } from '@/features/amounts/AmountField';
import { TextField } from '@/ui/components/TextField';
import { useSheetMaxHeight } from '@/ui/hooks/useSheetMaxHeight';
import { useToday } from '@/ui/hooks/useToday';
import { colors, monoFamily, radius, space } from '@/ui/theme';
import { confirmDelete, showDialog, showError } from '@/ui/dialog';
import { toast } from '@/ui/toast';

import { DatePicker } from './DatePicker';
import { useTransaction } from './queries';
import { deleteTransaction, editTransaction } from './repository';

const TYPES = [
  { id: 'expense', label: 'مصروف' },
  { id: 'income', label: 'دخل' },
] as const;

export function TransactionDetailSheet({ id }: { id: number }) {
  const tx = useTransaction(id);
  if (!tx) return null;
  return <DetailForm key={tx.id} tx={tx} />;
}

interface Draft {
  type: 'expense' | 'income';
  name: string;
  amount: string;
  categoryId: string | null;
  incomeKind: IncomeKind | null;
  note: string;
  occurredAt: number;
}

function fromTransaction(tx: Transaction): Draft {
  return {
    type: tx.type,
    name: tx.name,
    amount: formatFils(tx.amountFils).replace(/,/g, ''),
    categoryId: tx.categoryId,
    incomeKind: (tx.incomeKind as IncomeKind | null) ?? null,
    note: tx.note,
    occurredAt: tx.occurredAt,
  };
}

function isDirty(draft: Draft, tx: Transaction): boolean {
  const saved = fromTransaction(tx);
  return (Object.keys(saved) as (keyof Draft)[]).some((k) =>
    k === 'name' || k === 'note' ? draft[k].trim() !== saved[k].trim() : draft[k] !== saved[k],
  );
}

function DetailForm({ tx }: { tx: Transaction }) {
  const insets = useSafeAreaInsets();
  const maxHeight = useSheetMaxHeight();
  const today = useToday();
  const { pickable } = useCategories();
  const [draft, setDraft] = useState<Draft>(() => fromTransaction(tx));
  const [picking, setPicking] = useState(false);

  const edit = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const income = draft.type === 'income';
  const cash = tx.categoryId === CASH_CATEGORY_ID;
  const dirty = isDirty(draft, tx);

  const latest = useRef({ draft, dirty, done: false });
  useEffect(() => {
    latest.current = { ...latest.current, draft, dirty };
  });

  const persist = (d: Draft): boolean => {
    const amountFils = parseAmount(d.amount);
    if (!amountFils) {
      toast('المبلغ مش صحيح');
      return false;
    }
    if (!d.name.trim()) {
      toast('الاسم ما بصير يكون فاضي');
      return false;
    }
    try {
      editTransaction(tx.id, {
        type: d.type,
        name: d.name,
        amountFils,
        categoryId: d.categoryId,
        incomeKind: d.incomeKind,
        note: d.note,
        occurredAt: d.occurredAt,
      });
      return true;
    } catch (e) {
      if (e instanceof NotEnoughCashError) {
        showError(
          'الكاش ما بكفّي',
          `الزيادة أكبر من الكاش اللي بإيدك. المتوفر: ${formatFils(e.available)} د.أ. ما انحفظ التعديل.`,
        );
        return false;
      }
      console.error(e);
      toast('ما انحفظ، جرّب مرة ثانية');
      return false;
    }
  };

  useEffect(
    () => () => {
      const { draft: pending, dirty: unsaved, done } = latest.current;
      if (done || !unsaved) return;
      showDialog({
        title: 'في تعديلات ما انحفظت',
        message: 'بدك تحفظها؟',
        actions: [
          { label: 'حفظ', tone: 'primary', onPress: () => persist(pending) && toast('انحفظ') },
          { label: 'تجاهل', tone: 'secondary' },
        ],
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const save = () => {
    if (!persist(draft)) return;
    latest.current.done = true;
    router.back();
    toast('انحفظ');
  };

  const askDelete = () =>
    confirmDelete('حذف', `بدك تحذف "${tx.name}"؟`, () => {
      latest.current.done = true;
      deleteTransaction(tx.id);
      router.back();
      toast('انحذف');
    });

  const pickDay = (year: number, month: number, day: number) => {
    edit({ occurredAt: moveToDay(draft.occurredAt, year, month, day) });
    setPicking(false);
  };

  return (
    <ScrollView
      style={[styles.scroll, { maxHeight }]}
      contentContainerStyle={[styles.sheet, { paddingBottom: insets.bottom + space.xl }]}
      keyboardShouldPersistTaps="handled"
    >
      <SheetHeader title={income ? 'تفاصيل الدخل' : 'تفاصيل المصروف'} />
      <Pressable
        onPress={() => setPicking((p) => !p)}
        accessibilityRole="button"
        accessibilityLabel="غيّر التاريخ"
        style={styles.dateRow}
      >
        <Icon name="calendar" size={16} color={colors.brandInk} strokeWidth={2} />
        <AppText size={13} weight="600" color={colors.brandInk}>
          {dayLabel(startOfDay(draft.occurredAt), today)}
        </AppText>
        <AppText size={13} color={colors.muted} style={styles.shrink}>
          {' · '}
          {tx.source === 'sms'
            ? 'من رسالة بنك'
            : tx.source === 'split'
              ? 'من توزيع كاش'
              : 'إدخال يدوي'}
        </AppText>
      </Pressable>
      {picking ? <DatePicker value={draft.occurredAt} max={today} onPick={pickDay} /> : null}

      {cash ? null : (
        <Segmented
          options={TYPES}
          value={draft.type}
          onChange={(type) =>
            edit(
              type === 'income'
                ? { type, incomeKind: draft.incomeKind ?? 'other' }
                : { type, categoryId: draft.categoryId ?? OTHER_CATEGORY_ID },
            )
          }
        />
      )}

      <View style={styles.fieldsRow}>
        <View style={styles.nameField}>
          <TextField
            label="الاسم"
            value={draft.name}
            onChangeText={(name) => edit({ name })}
            maxLength={60}
          />
        </View>
        <View style={styles.amountField}>
          <AmountField
            label="المبلغ (د.أ)"
            value={draft.amount}
            onChangeText={(amount) => edit({ amount })}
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
                    selected={draft.incomeKind === k.id}
                    onPress={(incomeKind: IncomeKind) => edit({ incomeKind })}
                  />
                ))
              : pickable.map((c) => (
                  <Chip
                    key={c.id}
                    id={c.id}
                    label={c.label}
                    selected={draft.categoryId === c.id}
                    onPress={(categoryId) => edit({ categoryId })}
                  />
                ))}
          </View>
        </View>
      )}

      <TextField
        label="ملاحظة"
        value={draft.note}
        onChangeText={(note) => edit({ note })}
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
        <Button label="حذف" variant="danger" onPress={askDelete} style={styles.flex1} />
        <Button label="حفظ" onPress={save} disabled={!dirty} style={styles.flex1} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0 },
  sheet: { paddingHorizontal: space.xl, paddingTop: space.xl, gap: space.lg },
  shrink: { flexShrink: 1 },
  nameField: { flexGrow: 2, flexShrink: 1, flexBasis: 180 },
  amountField: { flexGrow: 1, flexShrink: 1, flexBasis: 110 },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    alignSelf: 'flex-start',
    minHeight: 44,
  },
  fieldsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  flex1: { flex: 1 },
  block: { gap: space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  merchant: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 56,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.bg,
  },
  raw: { fontFamily: monoFamily, writingDirection: 'ltr', textAlign: 'right' },
  actions: { flexDirection: 'row', gap: space.sm },
});
