import { memo } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { colors, fontFamily, radius, space } from '../theme';
import { AppText } from './AppText';
import { numberInputStyle } from './numberInput';

interface Props extends TextInputProps {
  label: string;
  numeric?: boolean;
}

export const TextField = memo(function TextField({ label, numeric, style, ...rest }: Props) {
  return (
    <View style={styles.wrap}>
      <AppText size={13} color={colors.muted}>
        {label}
      </AppText>
      <TextInput
        placeholderTextColor={colors.disabled}
        keyboardType={numeric ? 'decimal-pad' : undefined}
        {...rest}
        style={[styles.input, numeric && numberInputStyle, style]}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  input: {
    height: 48,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    backgroundColor: colors.bg,
    fontFamily: fontFamily['400'],
    fontSize: 15,
    color: colors.ink,
    textAlign: 'right',
  },
});
