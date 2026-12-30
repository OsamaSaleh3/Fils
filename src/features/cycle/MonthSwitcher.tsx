import { useState } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { cycleLabel, cycleLabelShort } from '@/domain/dates';
import { AppText } from '@/ui/components/AppText';
import { Icon } from '@/ui/components/Icon';
import { colors, layout } from '@/ui/theme';

import { useViewedCycle, useViewedMonth } from './useCurrentCycle';

export function MonthSwitcher({ style }: { style?: StyleProp<ViewStyle> }) {
  const { cycle, back, current, hasOlder } = useViewedCycle();
  const setBack = useViewedMonth((s) => s.setBack);
  const full = cycleLabel(cycle);
  const [shortFor, setShortFor] = useState<string | null>(null);
  const short = shortFor === full;

  return (
    <View style={[styles.row, style]}>
      <Pressable
        onPress={() => setBack(back + 1)}
        disabled={!hasOlder}
        accessibilityRole="button"
        accessibilityLabel="الشهر السابق"
        style={styles.arrow}
      >
        <Icon
          name="chevronBack"
          size={18}
          color={hasOlder ? colors.inkSoft : colors.disabled}
          strokeWidth={2.2}
        />
      </Pressable>
      <Pressable
        onPress={() => setBack(0)}
        disabled={current}
        accessibilityRole="button"
        accessibilityLabel={current ? full : `${full}، رجوع للشهر الحالي`}
        style={styles.label}
      >
        <AppText
          key={short ? 'short' : 'full'}
          size={15}
          weight="500"
          color={current ? colors.inkSoft : colors.brandInk}
          numberOfLines={short ? 1 : undefined}
          adjustsFontSizeToFit={short}
          minimumFontScale={0.75}
          onTextLayout={
            short ? undefined : (e) => e.nativeEvent.lines.length > 1 && setShortFor(full)
          }
        >
          {short ? cycleLabelShort(cycle) : full}
        </AppText>
      </Pressable>
      <Pressable
        onPress={() => setBack(back - 1)}
        disabled={current}
        accessibilityRole="button"
        accessibilityLabel="الشهر التالي"
        style={styles.arrow}
      >
        <Icon
          name="chevronForward"
          size={18}
          color={current ? colors.disabled : colors.inkSoft}
          strokeWidth={2.2}
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    maxWidth: '100%',
    marginStart: -8,
  },
  arrow: { width: 32, height: layout.minTouch, alignItems: 'center', justifyContent: 'center' },
  label: { flexShrink: 1, minHeight: layout.minTouch, justifyContent: 'center' },
});
