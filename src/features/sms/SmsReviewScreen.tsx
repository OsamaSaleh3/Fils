import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatFils } from '@/domain/money';
import { startOfDay } from '@/domain/cycle';
import { dayLabel, whenLabel } from '@/domain/dates';
import { useCategories } from '@/features/categories/useCategories';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { EmptyState } from '@/ui/components/EmptyState';
import { Icon } from '@/ui/components/Icon';
import { useToday } from '@/ui/hooks/useToday';
import { colors, layout, space } from '@/ui/theme';
import { toast } from '@/ui/toast';

import { useMatchableExpenses, useMerchantRules, usePendingSms } from './queries';
import {
  applySmsRefund,
  ignoreSms,
  importSmsAsCash,
  importSmsAsExpense,
  importSmsAsIncome,
  importSmsExpenses,
  queueSms,
} from './repository';
import { ReviewCard } from './ReviewCard';
import { buildReviewItems, type ReviewAction, type ReviewItem } from './reviewModel';
import { SAMPLE_SMS } from './samples';

export function SmsReviewScreen() {
  const insets = useSafeAreaInsets();
  const today = useToday();
  const pending = usePendingSms();
  const rules = useMerchantRules();
  const expenses = useMatchableExpenses(today);
  const { byId } = useCategories();

  const items = useMemo(
    () => buildReviewItems(pending, rules, expenses, byId, (ms) => dayLabel(startOfDay(ms), today)),
    [pending, rules, expenses, byId, today],
  );
  const ready = useMemo(() => items.filter((i) => i.ready), [items]);
  const undecided = items.length - ready.length;

  const openMerchant = useCallback((item: ReviewItem) => {
    router.push({
      pathname: '/merchant',
      params: { raw: item.sms.merchantRaw ?? '', smsId: String(item.sms.id) },
    });
  }, []);

  const onAction = useCallback(
    (item: ReviewItem, action: ReviewAction) => {
      const id = item.sms.id;
      try {
        switch (action.type) {
          case 'ignore':
            ignoreSms(id);
            toast(action.toast);
            break;
          case 'import':
            importSmsAsExpense(id, action);
            toast(`${action.name} انضاف لـ ${byId.get(action.categoryId)?.label ?? ''}`);
            break;
          case 'defineMerchant':
            openMerchant(item);
            break;
          case 'refund':
            applySmsRefund(id, action.expenseId);
            toast(`انشال ${action.name} من مصاريفك`);
            break;
          case 'income': {
            const { savedToGoalsFils } = importSmsAsIncome(id, {
              name: action.name,
              kind: action.kind,
            });
            toast(
              action.kind === 'salary'
                ? 'انسجل الراتب، والشهر الجديد بلّش' +
                    (savedToGoalsFils ? `، وانحط ${formatFils(savedToGoalsFils)} بأهدافك` : '')
                : 'انسجل الدخل',
            );
            break;
          }
          case 'cash': {
            const txId = importSmsAsCash(id, action.name);
            router.push({ pathname: '/split/[id]', params: { id: String(txId) } });
            break;
          }
        }
      } catch (e) {
        console.error(e);
        toast('صار خطأ، جرّب مرة ثانية');
      }
    },
    [byId, openMerchant],
  );

  const importAll = () => {
    const n = importSmsExpenses(
      ready.map((i) => ({ smsId: i.sms.id, name: i.ready!.name, categoryId: i.ready!.categoryId })),
    );
    toast(`تم استيراد ${n} مصاريف`);
  };

  const addSample = () => {
    const body = SAMPLE_SMS[Math.floor(Math.random() * SAMPLE_SMS.length)]!;
    queueSms({ body, sender: 'تجربة', receivedAt: Date.now() });
  };

  const subtitle = items.length
    ? `${items.length} بانتظار المراجعة${undecided ? `، منها ${undecided} بدها قرار منك` : ''}`
    : 'الرسائل الجديدة من البنك بتظهر هون';

  return (
    <View style={[styles.root, { paddingTop: insets.top + space.md }]}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="رجوع"
            style={styles.back}
          >
            <Icon name="chevronBack" size={22} strokeWidth={2} />
          </Pressable>
          <AppText size={22} weight="600">
            رسائل البنك
          </AppText>
        </View>
        <AppText size={14} color={colors.muted}>
          {subtitle}
        </AppText>
        <View style={styles.tools}>
          <ToolButton label="الصق رسالة" onPress={() => router.push('/sms-paste')} />
          {__DEV__ ? <ToolButton label="رسالة تجريبية" onPress={addSample} /> : null}
        </View>
      </View>

      <FlashList
        data={items}
        keyExtractor={(i) => String(i.sms.id)}
        renderItem={({ item }) => (
          <ReviewCard
            item={item}
            when={`${item.sms.sender ? `${item.sms.sender} · ` : ''}${whenLabel(item.sms.receivedAt, today)}`}
            onAction={onAction}
            onEdit={openMerchant}
          />
        )}
        ListEmptyComponent={<EmptyState text="كل الرسائل انراجعت." />}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      />

      <View style={[styles.footer, { paddingBottom: insets.bottom + space.lg }]}>
        <Button
          label={
            ready.length ? `استيراد المشتريات الجاهزة (${ready.length})` : 'ما في مشتريات جاهزة'
          }
          onPress={importAll}
          disabled={!ready.length}
        />
      </View>
    </View>
  );
}

function ToolButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.tool} accessibilityRole="button">
      <AppText size={14} weight="500">
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: layout.screenPadding, gap: space.xs, paddingBottom: space.lg },
  titleRow: { height: layout.headerHeight, flexDirection: 'row', alignItems: 'center' },
  back: {
    width: layout.minTouch,
    height: layout.minTouch,
    marginStart: -12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tools: { flexDirection: 'row', gap: space.sm, marginTop: space.lg },
  tool: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: { paddingHorizontal: layout.screenPadding, paddingBottom: space.lg },
  footer: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: space.md,
    backgroundColor: colors.bg,
  },
});
