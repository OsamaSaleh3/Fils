import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, radius, space } from '../theme';
import { AppText } from './AppText';

export const EmptyState = memo(function EmptyState({ text }: { text: string }) {
  return (
    <View style={styles.box}>
      <AppText size={14} color={colors.muted} style={styles.text}>
        {text}
      </AppText>
    </View>
  );
});

const styles = StyleSheet.create({
  box: {
    paddingVertical: space.xxxl,
    paddingHorizontal: space.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
  },
  text: { textAlign: 'center' },
});
