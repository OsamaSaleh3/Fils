import { memo } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import type { AppIconName } from '../icons';
import { colors, radius, space } from '../theme';
import { AppText } from './AppText';
import { Icon } from './Icon';

interface Props<T extends string> {
  id: T;
  label: string;
  selected: boolean;
  onPress: (id: T) => void;
  icon?: AppIconName;
  variant?: 'solid' | 'outline';
  size?: 'md' | 'lg';
}

function ChipInner<T extends string>({
  id,
  label,
  selected,
  onPress,
  icon,
  variant = 'solid',
  size = 'md',
}: Props<T>) {
  const solid = variant === 'solid';
  const bg = solid
    ? selected
      ? colors.ink
      : colors.chip
    : selected
      ? colors.brandSoft
      : colors.surface;
  const ink = solid && selected ? colors.surface : colors.ink;
  return (
    <Pressable
      onPress={() => onPress(id)}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[
        styles.chip,
        size === 'lg' ? styles.lg : styles.md,
        { backgroundColor: bg },
        !solid && { borderWidth: 1, borderColor: selected ? colors.brand : colors.track },
      ]}
    >
      {icon ? <Icon name={icon} size={16} color={ink} /> : null}
      <AppText size={size === 'lg' ? 14 : 13} weight={solid ? '500' : '400'} color={ink}>
        {label}
      </AppText>
    </Pressable>
  );
}

export const Chip = memo(ChipInner) as typeof ChipInner;

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: radius.pill,
    paddingHorizontal: space.md + 2,
  },
  md: { height: 36 },
  lg: { height: 40, paddingHorizontal: space.lg },
});
