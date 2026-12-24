import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/ui/components/AppText';
import { colors, space } from '@/ui/theme';

import { prepareDatabase } from './prepare';

interface Props {
  children: ReactNode;
  onReady: () => void;
}

type SetupState = { status: 'pending' } | { status: 'ready' } | { status: 'error'; error: Error };

export function DatabaseProvider({ children, onReady }: Props) {
  const [state, setState] = useState<SetupState>({ status: 'pending' });

  useEffect(() => {
    let active = true;
    prepareDatabase().then(
      () => active && setState({ status: 'ready' }),
      (e: unknown) =>
        active &&
        setState({ status: 'error', error: e instanceof Error ? e : new Error(String(e)) }),
    );
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (state.status !== 'pending') onReady();
  }, [state.status, onReady]);

  if (state.status === 'error') {
    return (
      <View style={styles.center}>
        <AppText size={17} weight="600">
          ما قدرنا نفتح قاعدة البيانات
        </AppText>
        <AppText size={13} color={colors.muted} style={styles.detail}>
          {state.error.message}
        </AppText>
      </View>
    );
  }
  if (state.status === 'pending') return null;
  return children;
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.xl,
    gap: space.sm,
    backgroundColor: colors.bg,
  },
  detail: { textAlign: 'center' },
});
