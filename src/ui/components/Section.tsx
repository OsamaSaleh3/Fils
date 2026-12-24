import { memo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { space } from '../theme';
import { AppText } from './AppText';

interface Props {
  title: string;
  end?: ReactNode;
  children: ReactNode;
}

export const Section = memo(function Section({ title, end, children }: Props) {
  return (
    <View style={styles.section}>
      <View style={styles.row}>
        <AppText size={17} weight="600">
          {title}
        </AppText>
        {end}
      </View>
      {children}
    </View>
  );
});

const styles = StyleSheet.create({
  section: { gap: space.md },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
