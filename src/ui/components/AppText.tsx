import { memo } from 'react';
import { Text, type TextProps } from 'react-native';

import { colors, fontFamily, monoFamily, type FontWeight } from '../theme';

export interface AppTextProps extends TextProps {
  size?: number;
  weight?: FontWeight;
  color?: string;
  mono?: boolean;
}

export const AppText = memo(function AppText({
  size = 15,
  weight = '400',
  color = colors.ink,
  mono = false,
  style,
  ...rest
}: AppTextProps) {
  return (
    <Text
      {...rest}
      style={[
        {
          fontFamily: mono ? monoFamily : fontFamily[weight],
          fontSize: size,
          lineHeight: Math.round(size * 1.45),
          color,
        },
        style,
      ]}
    />
  );
});
