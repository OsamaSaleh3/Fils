import { router } from 'expo-router';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors } from '../theme';
import { AppText } from './AppText';
import { Icon } from './Icon';

export const SheetHeader = memo(function SheetHeader({ title }: { title: string }) {
  return (
    <View style={styles.row}>
      <AppText size={18} weight="600">
        {title}
      </AppText>
      <Pressable
        onPress={() => router.back()}
        accessibilityRole="button"
        accessibilityLabel="إغلاق"
        hitSlop={8}
        style={styles.close}
      >
        <Icon name="close" size={14} strokeWidth={2.4} />
      </Pressable>
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  close: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.chip,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
