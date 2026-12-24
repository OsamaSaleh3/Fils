import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { KeypadKey } from '@/domain/keypad';

import { colors, radius } from '../theme';
import { AppText } from './AppText';

const ROWS: readonly KeypadKey[][] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['.', '0', 'del'],
];

const LABELS: Partial<Record<KeypadKey, { text: string; a11y: string }>> = {
  '.': { text: '.', a11y: 'فاصلة عشرية' },
  del: { text: '⌫', a11y: 'حذف' },
};

export const Keypad = memo(function Keypad({ onPress }: { onPress: (key: KeypadKey) => void }) {
  return (
    <View style={styles.grid}>
      {ROWS.map((row) => (
        <View key={row.join('')} style={styles.row}>
          {row.map((k) => (
            <Pressable
              key={k}
              onPress={() => onPress(k)}
              accessibilityRole="button"
              accessibilityLabel={LABELS[k]?.a11y ?? k}
              style={({ pressed }) => [styles.key, pressed && styles.pressed]}
            >
              <AppText size={24} weight="500">
                {LABELS[k]?.text ?? k}
              </AppText>
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  grid: { direction: 'ltr', gap: 4 },
  row: { flexDirection: 'row', gap: 4 },
  key: {
    flex: 1,
    height: 50,
    borderRadius: radius.md - 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { backgroundColor: colors.chip },
});
