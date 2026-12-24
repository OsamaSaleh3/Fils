import { memo } from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius } from '../theme';
import { AppText } from './AppText';

type Variant = 'primary' | 'dark' | 'danger' | 'soft';

const VARIANTS: Record<Variant, { bg: string; ink: string }> = {
  primary: { bg: colors.brand, ink: colors.surface },
  dark: { bg: colors.ink, ink: colors.surface },
  danger: { bg: colors.dangerSoft, ink: colors.dangerInk },
  soft: { bg: colors.chip, ink: colors.ink },
};

interface Props {
  label: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const Button = memo(function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  style,
}: Props) {
  const v = VARIANTS[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: disabled ? colors.disabled : v.bg },
        pressed && styles.pressed,
        style,
      ]}
    >
      <AppText size={16} weight="600" color={disabled ? colors.surface : v.ink}>
        {label}
      </AppText>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  button: {
    height: 52,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.85 },
});
