import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, layout, space } from '../theme';
import { AppText } from './AppText';

interface ScreenProps {
  children: ReactNode;
  title?: string;
  headerEnd?: ReactNode;
  header?: ReactNode;
  scroll?: boolean;
}

export function Screen({ children, title, headerEnd, header, scroll = true }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const headerRow = header ?? (
    <View style={styles.header}>
      {title ? (
        <AppText size={22} weight="600">
          {title}
        </AppText>
      ) : null}
      {headerEnd}
    </View>
  );

  if (!scroll) {
    return (
      <View style={[styles.root, { paddingTop: insets.top + space.md }]}>
        <View style={styles.padded}>{headerRow}</View>
        {children}
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + space.md }]}
      showsVerticalScrollIndicator={false}
    >
      {headerRow}
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  padded: { paddingHorizontal: layout.screenPadding },
  content: {
    paddingHorizontal: layout.screenPadding,
    paddingBottom: space.xxxl,
    gap: space.xxl,
  },
  header: {
    height: layout.headerHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
