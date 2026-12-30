import { StyleSheet, type TextStyle } from 'react-native';

const styles = StyleSheet.create({
  ltr: { direction: 'ltr', textAlign: 'left', fontVariant: ['tabular-nums'] },
});

export const numberInputStyle: TextStyle = styles.ltr;

export function isNumberText(text: string): boolean {
  return /^[\d٠-٩.,٫\s]+$/.test(text);
}
