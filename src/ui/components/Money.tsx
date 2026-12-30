import { memo } from 'react';
import { StyleSheet } from 'react-native';

import { formatFils, formatSignedFils, type Fils } from '@/domain/money';

import { AppText, type AppTextProps } from './AppText';

const LRI = '\u2066';
const PDI = '\u2069';

interface Props extends Omit<AppTextProps, 'children'> {
  fils: Fils;
  signed?: boolean;
}

export const Money = memo(function Money({ fils, signed = false, style, ...rest }: Props) {
  const text = signed ? formatSignedFils(fils) : formatFils(fils);
  return (
    <AppText
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.5}
      {...rest}
      style={[styles.num, style]}
    >
      {`${LRI}${text}${PDI}`}
    </AppText>
  );
});

const styles = StyleSheet.create({
  num: { fontVariant: ['tabular-nums'] },
});
