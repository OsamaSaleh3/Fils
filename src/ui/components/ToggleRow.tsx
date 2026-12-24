import { memo, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, space } from '../theme';
import { AppText } from './AppText';

interface Props {
  title: string;
  subtitle: ReactNode;
  value: boolean;
  onChange: (value: boolean) => void;
  divider?: boolean;
}

export const ToggleRow = memo(function ToggleRow({
  title,
  subtitle,
  value,
  onChange,
  divider,
}: Props) {
  return (
    <Pressable
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      style={[styles.row, divider && styles.divider]}
    >
      <View style={styles.text}>
        <AppText size={14} weight="500">
          {title}
        </AppText>
        <AppText size={12} color={colors.muted}>
          {subtitle}
        </AppText>
      </View>
      <View style={[styles.track, { backgroundColor: value ? colors.brand : colors.switchOff }]}>
        <View style={[styles.thumb, value ? styles.thumbOn : styles.thumbOff]} />
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 14 },
  divider: { borderTopWidth: 1, borderTopColor: colors.hairline },
  text: { flex: 1, gap: 2 },
  track: { width: 44, height: 26, borderRadius: 13, justifyContent: 'center' },
  thumb: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.surface,
  },
  thumbOn: { end: 3 },
  thumbOff: { start: 3 },
});
