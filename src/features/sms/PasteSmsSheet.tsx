import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatFils } from '@/domain/money';
import { resolveMerchant } from '@/domain/sms/merchants';
import { parseSms, type SmsKind } from '@/domain/sms/parser';
import { useCategories } from '@/features/categories/useCategories';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { SheetHeader } from '@/ui/components/SheetHeader';
import { colors, monoFamily, radius, space } from '@/ui/theme';
import { toast } from '@/ui/toast';

import { useMerchantRules } from './queries';
import { queueSms } from './repository';

const KIND_LABEL: Record<SmsKind, string> = {
  purchase: 'شراء',
  refund: 'استرجاع',
  atm: 'سحب نقدي',
  transfer: 'تحويل',
  info: 'مش حركة مالية',
  salary: 'راتب',
  deposit: 'إيداع',
};

const NON_PURCHASE: Partial<Record<SmsKind, string>> = {
  salary: 'دخل: راتب',
  deposit: 'دخل: تحويل وارد',
  refund: 'استرجاع لمصروف سابق',
  atm: 'كاش، بتوزّعه بعدين',
  transfer: 'تحويل لشخص، بتوزّعه على فئة',
};

export function PasteSmsSheet() {
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const rules = useMerchantRules();
  const { byId } = useCategories();

  const parsed = useMemo(() => parseSms(text), [text]);
  const has = text.trim().length > 0;
  const ok =
    parsed.kind !== 'info' &&
    parsed.amountFils !== null &&
    (parsed.kind !== 'purchase' || !!parsed.merchantRaw);

  let category = '—';
  let categoryInk: string = colors.ink;
  if (has) {
    if (parsed.kind === 'info') {
      category = 'هاي الرسالة مش حركة مالية';
      categoryInk = colors.muted;
    } else if (parsed.kind !== 'purchase') category = NON_PURCHASE[parsed.kind] ?? '—';
    else if (parsed.merchantRaw) {
      const r = resolveMerchant(parsed.merchantRaw, rules);
      if (r.how === 'none') {
        category = 'تاجر جديد، بتحدده بعدين';
        categoryInk = colors.warnInk;
      } else {
        category = `${byId.get(r.categoryId)?.label ?? ''} (${r.how === 'rule' ? 'قاعدتك' : 'تخمين'})`;
      }
    }
  }

  const save = () => {
    if (!ok) return;
    const added = queueSms({ body: text, sender: null, receivedAt: Date.now() });
    toast(added ? 'انضافت للمراجعة' : 'هاي الرسالة موجودة من قبل');
    router.back();
  };

  return (
    <View style={[styles.sheet, { paddingBottom: insets.bottom + space.xl }]}>
      <SheetHeader title="لصق رسالة بنك" />
      <View style={styles.block}>
        <AppText size={13} color={colors.muted}>
          الصق نص رسالة البنك
        </AppText>
        <TextInput
          value={text}
          onChangeText={setText}
          multiline
          numberOfLines={5}
          placeholder="تم خصم مبلغ 12.500 دينار من بطاقتك لدى ..."
          placeholderTextColor={colors.disabled}
          textAlignVertical="top"
          style={styles.input}
          autoFocus
        />
      </View>

      <View style={styles.result}>
        <AppText size={12} color={colors.muted}>
          اللي فهمه التطبيق من الرسالة
        </AppText>
        <Row
          label="المبلغ"
          value={
            parsed.amountFils !== null
              ? `${formatFils(parsed.amountFils)} د.أ`
              : (parsed.foreignAmount ?? '—')
          }
        />
        <Row
          label="التاجر"
          value={`${has ? `${KIND_LABEL[parsed.kind]} · ` : ''}${parsed.merchantRaw ?? '—'}`}
          mono
        />
        <Row label="الفئة" value={category} ink={categoryInk} />
      </View>

      <Button label="أضفها للمراجعة" onPress={save} disabled={!ok} />
    </View>
  );
}

function Row({
  label,
  value,
  ink,
  mono,
}: {
  label: string;
  value: string;
  ink?: string;
  mono?: boolean;
}) {
  return (
    <View style={styles.row}>
      <AppText size={14}>{label}</AppText>
      <AppText
        size={mono ? 13 : 14}
        weight="600"
        color={ink}
        mono={mono}
        style={styles.value}
        numberOfLines={2}
      >
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { paddingHorizontal: space.xl, paddingTop: space.xl, gap: space.xl },
  block: { gap: space.sm },
  input: {
    minHeight: 120,
    padding: space.md,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    backgroundColor: colors.bg,
    fontFamily: monoFamily,
    fontSize: 13,
    lineHeight: 22,
    color: colors.ink,
  },
  result: {
    gap: space.sm,
    padding: space.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: space.lg },
  value: { flexShrink: 1, textAlign: 'left' },
});
