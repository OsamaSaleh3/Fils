import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { startOfDay } from '@/domain/cycle';
import { dayLabel } from '@/domain/dates';
import { formatFils } from '@/domain/money';
import type { Allocation } from '@/domain/split';
import { useCashEntries } from '@/features/sms/queries';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { Money } from '@/ui/components/Money';
import { SheetHeader } from '@/ui/components/SheetHeader';
import { useSheetMaxHeight } from '@/ui/hooks/useSheetMaxHeight';
import { useToday } from '@/ui/hooks/useToday';
import { colors, space } from '@/ui/theme';
import { toast } from '@/ui/toast';

import { AllocationEditor } from './AllocationEditor';
import { splitCash } from './split';

export function CashSplitSheet({ id }: { id: number | 'all' }) {
  const insets = useSafeAreaInsets();
  const maxHeight = useSheetMaxHeight();
  const today = useToday();
  const all = useCashEntries();
  const entries = id === 'all' ? all : all.filter((e) => e.id === id);

  const [allocations, setAllocations] = useState<Allocation[]>([]);

  const first = entries[0];
  if (!first) return null;
  const total = entries.reduce((s, e) => s + e.amountFils, 0);
  const used = allocations.reduce((s, a) => s + a.amountFils, 0);
  const left = total - used;

  const save = () => {
    try {
      const remainder = splitCash(
        entries.map((e) => e.id),
        allocations,
      );
      toast(remainder > 0 ? `توزّع، وظل ${formatFils(remainder)} كاش مش مصنّف` : 'توزّع الكاش كامل');
      router.back();
    } catch (e) {
      console.error(e);
      toast('ما انحفظ التوزيع');
    }
  };

  return (
    <ScrollView
      style={[styles.scroll, { maxHeight }]}
      contentContainerStyle={[styles.sheet, { paddingBottom: insets.bottom + space.xl }]}
      keyboardShouldPersistTaps="handled"
    >
      <SheetHeader title="توزيع الكاش" />

      <View style={styles.summary}>
        {entries.length === 1 ? (
          <AppText size={13} color={colors.muted}>
            {first.name} · {dayLabel(startOfDay(first.occurredAt), today)}
          </AppText>
        ) : (
          entries.map((e) => (
            <View key={e.id} style={styles.entryRow}>
              <AppText size={13} color={colors.muted} style={styles.flex} numberOfLines={1}>
                {e.name} · {dayLabel(startOfDay(e.occurredAt), today)}
              </AppText>
              <Money fils={e.amountFils} size={13} color={colors.muted} />
            </View>
          ))
        )}
        <AppText size={15}>
          {'باقي للتوزيع '}
          <Money fils={left} size={22} weight="700" />
          <AppText size={15} color={colors.muted}>
            {' من '}
          </AppText>
          <Money fils={total} size={15} color={colors.muted} />
        </AppText>
      </View>

      <AllocationEditor total={total} allocations={allocations} onChange={setAllocations} />

      <Button
        label={left > 0 && allocations.length ? 'حفظ، والباقي يظل كاش' : 'حفظ التوزيع'}
        onPress={save}
        disabled={!allocations.length}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0 },
  sheet: { paddingHorizontal: space.xl, paddingTop: space.xl, gap: space.lg },
  summary: { gap: space.xs },
  entryRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  flex: { flex: 1 },
});
