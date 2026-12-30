import { eq } from 'drizzle-orm';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { db } from '@/db/client';
import { useLiveQuery } from '@/db/live';
import { smsMessages, type SmsMessage } from '@/db/schema';
import { INCOME_KINDS, type IncomeKind } from '@/domain/categories';
import { startOfDay } from '@/domain/cycle';
import { dayLabel } from '@/domain/dates';
import { formatFils } from '@/domain/money';
import type { Allocation } from '@/domain/split';
import { AllocationEditor } from '@/features/transactions/AllocationEditor';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { Chip } from '@/ui/components/Chip';
import { Money } from '@/ui/components/Money';
import { Segmented } from '@/ui/components/Segmented';
import { SheetHeader } from '@/ui/components/SheetHeader';
import { TextField } from '@/ui/components/TextField';
import { useSheetMaxHeight } from '@/ui/hooks/useSheetMaxHeight';
import { useToday } from '@/ui/hooks/useToday';
import { colors, radius, space } from '@/ui/theme';
import { toast } from '@/ui/toast';

import { importSmsWithPlan } from './repository';

const TYPES = [
  { id: 'expense', label: 'مصروف كاش' },
  { id: 'income', label: 'دخل' },
] as const;

export interface SmsImportStart {
  smsId: number;
  type: 'expense' | 'income';
  name: string;
  kind: IncomeKind | null;
}

export function SmsImportSheet(start: SmsImportStart) {
  const { data, ready } = useLiveQuery(
    db.select().from(smsMessages).where(eq(smsMessages.id, start.smsId)),
    [start.smsId],
  );
  const sms = data[0];
  if (!ready) return null;
  if (!sms || sms.status !== 'pending') {
    return (
      <View style={styles.sheet}>
        <SheetHeader title="الرسالة" />
        <AppText size={14} color={colors.muted}>
          هاي الرسالة انسجلت أو انحذفت.
        </AppText>
      </View>
    );
  }
  return <ImportForm sms={sms} start={start} />;
}

function ImportForm({ sms, start }: { sms: SmsMessage; start: SmsImportStart }) {
  const insets = useSafeAreaInsets();
  const maxHeight = useSheetMaxHeight();
  const today = useToday();
  const [type, setType] = useState(start.type);
  const [name, setName] = useState(start.name);
  const [kind, setKind] = useState<IncomeKind>(start.kind ?? 'transfer');
  const [allocations, setAllocations] = useState<Allocation[]>([]);

  const total = sms.amountFils ?? 0;
  const left = total - allocations.reduce((s, a) => s + a.amountFils, 0);

  const done = () => {
    if (!name.trim()) {
      toast('الاسم ما بصير يكون فاضي');
      return;
    }
    try {
      const result = importSmsWithPlan(
        sms.id,
        type === 'income' ? { type, name, kind } : { type, name, allocations },
      );
      router.back();
      if (type === 'income') {
        toast(
          kind === 'salary'
            ? 'انسجل الراتب، والشهر الجديد بلّش' +
                (result.savedToGoalsFils
                  ? `، وانحط ${formatFils(result.savedToGoalsFils)} بأهدافك`
                  : '')
            : 'انسجل الدخل',
        );
      } else {
        toast(
          result.remainderFils > 0
            ? allocations.length
              ? `توزّع، وظل ${formatFils(result.remainderFils)} كاش مش مصنّف`
              : 'انسجل كاش، وزّعه بعدين'
            : 'توزّع الكاش كامل',
        );
      }
    } catch (e) {
      console.error(e);
      toast('ما انحفظ، جرّب مرة ثانية');
    }
  };

  return (
    <ScrollView
      style={[styles.scroll, { maxHeight }]}
      contentContainerStyle={[styles.sheet, { paddingBottom: insets.bottom + space.xl }]}
      keyboardShouldPersistTaps="handled"
    >
      <SheetHeader title="سجّل الرسالة" />

      <View style={styles.summary}>
        <AppText size={13} color={colors.muted} numberOfLines={2}>
          {sms.merchantRaw ?? sms.sender} · {dayLabel(startOfDay(sms.receivedAt), today)}
        </AppText>
        <Money fils={total} size={26} weight="700" />
      </View>

      <Segmented options={TYPES} value={type} onChange={setType} />

      <TextField label="الاسم" value={name} onChangeText={setName} maxLength={60} />

      {type === 'income' ? (
        <View style={styles.block}>
          <AppText size={13} color={colors.muted}>
            النوع
          </AppText>
          <View style={styles.chips}>
            {INCOME_KINDS.map((k) => (
              <Chip
                key={k.id}
                id={k.id}
                label={k.label}
                selected={kind === k.id}
                onPress={setKind}
              />
            ))}
          </View>
        </View>
      ) : (
        <>
          <View style={styles.leftBox}>
            <AppText size={14} style={styles.flex}>
              باقي للتوزيع
            </AppText>
            <Money fils={left} size={18} weight="700" />
          </View>
          <AllocationEditor total={total} allocations={allocations} onChange={setAllocations} />
          <AppText size={12} color={colors.muted}>
            اللي ما بتوزّعه بيظل كاش بإيدك، وما بينحسب من المصاريف لحد ما توزّعه.
          </AppText>
        </>
      )}

      <Button label="تم" onPress={done} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0 },
  sheet: { paddingHorizontal: space.xl, paddingTop: space.xl, gap: space.lg },
  summary: { gap: space.xs },
  block: { gap: space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  leftBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 48,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderRadius: radius.lg,
    backgroundColor: colors.bg,
  },
  flex: { flex: 1 },
});
