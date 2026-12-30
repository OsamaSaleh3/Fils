import { memo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/ui/components/AppText';
import { Icon } from '@/ui/components/Icon';
import { Money } from '@/ui/components/Money';
import { colors, monoFamily, radius, space } from '@/ui/theme';

import type { ReviewAction, ReviewItem, Tone } from './reviewModel';

const TONES: Record<Tone, { bg: string; ink: string }> = {
  neutral: { bg: colors.chip, ink: colors.inkSoft },
  income: { bg: colors.brandSoft, ink: colors.brandInk },
  info: { bg: colors.infoSoft, ink: colors.info },
  warn: { bg: colors.warnSoft, ink: colors.warnDeep },
  danger: { bg: colors.dangerSoft, ink: colors.dangerInk },
};

const ICON_TONES: Record<Tone, { bg: string; ink: string }> = {
  ...TONES,
  neutral: { bg: colors.chip, ink: colors.ink },
  warn: { bg: colors.warnSoft, ink: colors.warnInk },
};

const SUBTITLE_INK = {
  muted: colors.muted,
  warn: colors.warnInk,
  danger: colors.dangerInk,
} as const;

const PRIMARY = {
  soft: { bg: colors.brandSoft, ink: colors.brandInk },
  dark: { bg: colors.ink, ink: colors.surface },
  brand: { bg: colors.brand, ink: colors.surface },
} as const;

interface Props {
  item: ReviewItem;
  when: string;
  onAction: (item: ReviewItem, action: ReviewAction) => void;
  onEdit: (item: ReviewItem) => void;
}

export const ReviewCard = memo(function ReviewCard({ item, when, onAction, onEdit }: Props) {
  const [showRaw, setShowRaw] = useState(false);
  const tag = TONES[item.tag.tone];
  const icon = ICON_TONES[item.iconTone];
  const primary = PRIMARY[item.primary.style];

  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={[styles.tag, { backgroundColor: tag.bg }]}>
          <AppText size={12} weight="500" color={tag.ink}>
            {item.tag.label}
          </AppText>
        </View>
        <AppText size={12} color={colors.muted}>
          {when}
        </AppText>
      </View>

      <Pressable
        onPress={() => onEdit(item)}
        disabled={!item.editable}
        accessibilityRole="button"
        style={styles.main}
      >
        <View style={[styles.icon, { backgroundColor: icon.bg }]}>
          <Icon name={item.icon} size={18} color={icon.ink} />
        </View>
        <View style={styles.text}>
          <AppText size={15} weight="600" numberOfLines={1}>
            {item.title}
          </AppText>
          <AppText size={12} color={SUBTITLE_INK[item.subtitleTone]} numberOfLines={2}>
            {item.subtitle}
          </AppText>
        </View>
        {item.sms.amountFils !== null ? (
          <Money fils={item.sms.amountFils} size={16} weight="700" />
        ) : null}
      </Pressable>

      {showRaw ? (
        <AppText size={12} color={colors.inkSoft} style={styles.raw} selectable>
          {item.sms.body}
        </AppText>
      ) : null}

      <View style={styles.actions}>
        <Pressable onPress={() => setShowRaw((v) => !v)} hitSlop={6}>
          <AppText size={13} color={colors.muted}>
            {showRaw ? 'إخفاء الرسالة' : 'نص الرسالة'}
          </AppText>
        </Pressable>
        <View style={styles.buttons}>
          {item.secondary.label ? (
            <Pressable
              onPress={() => onAction(item, item.secondary.action)}
              style={styles.secondary}
              accessibilityRole="button"
            >
              <AppText size={13} color={colors.muted}>
                {item.secondary.label}
              </AppText>
            </Pressable>
          ) : null}
          <Pressable
            onPress={() => onAction(item, item.primary.action)}
            style={[styles.primary, { backgroundColor: primary.bg }]}
            accessibilityRole="button"
          >
            <AppText size={13} weight="600" color={primary.ink}>
              {item.primary.label}
            </AppText>
          </Pressable>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: space.lg,
    gap: space.md,
    marginBottom: space.md,
  },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tag: { paddingHorizontal: 10, paddingVertical: 2, borderRadius: radius.sm },
  main: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, minWidth: 0, gap: 2 },
  raw: {
    padding: space.md,
    borderRadius: radius.md - 2,
    backgroundColor: colors.bg,
    fontFamily: monoFamily,
    lineHeight: 20,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: space.sm,
    rowGap: space.xs,
    minHeight: 36,
  },
  buttons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    marginStart: 'auto',
    flexShrink: 1,
  },
  secondary: { minHeight: 36, paddingHorizontal: space.md, justifyContent: 'center' },
  primary: {
    minHeight: 36,
    flexShrink: 1,
    paddingVertical: space.xs,
    paddingHorizontal: space.lg,
    borderRadius: 18,
    justifyContent: 'center',
  },
});
