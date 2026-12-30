import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback } from 'react';
import { I18nManager } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DatabaseProvider } from '@/db/DatabaseProvider';
import { AppServices } from '@/features/background/AppServices';
import { BudgetsProvider } from '@/features/budgets/queries';
import { CycleProvider } from '@/features/cycle/useCurrentCycle';
import '@/features/background/task';
import { colors, radius } from '@/ui/theme';
import { DialogHost } from '@/ui/dialog';
import { ToastHost } from '@/ui/toast';

const sheetOptions = {
  presentation: 'formSheet',
  sheetAllowedDetents: 'fitToContents',
  sheetCornerRadius: radius.sheet,
  sheetGrabberVisible: true,
  contentStyle: { backgroundColor: colors.surface },
} as const;

if (!I18nManager.isRTL) {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(true);
}

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const hideSplash = useCallback(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <DatabaseProvider onReady={hideSplash}>
          <CycleProvider>
            <BudgetsProvider>
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: colors.bg },
                }}
              >
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="sms" options={{ animation: 'slide_from_left' }} />
                <Stack.Screen name="settings" options={{ animation: 'slide_from_left' }} />
                <Stack.Screen name="search" options={{ animation: 'slide_from_left' }} />
                <Stack.Screen name="add" options={sheetOptions} />
                <Stack.Screen name="transaction/[id]" options={sheetOptions} />
                <Stack.Screen name="sms-paste" options={sheetOptions} />
                <Stack.Screen name="merchant" options={sheetOptions} />
                <Stack.Screen name="split/[id]" options={sheetOptions} />
                <Stack.Screen name="sms-import/[id]" options={sheetOptions} />
                <Stack.Screen name="budget/[category]" options={sheetOptions} />
                <Stack.Screen name="category/new" options={sheetOptions} />
                <Stack.Screen name="category/[id]" options={sheetOptions} />
                <Stack.Screen name="goal/new" options={sheetOptions} />
                <Stack.Screen name="goal/[id]" options={sheetOptions} />
                <Stack.Screen name="commitment/new" options={sheetOptions} />
                <Stack.Screen name="commitment/[id]" options={sheetOptions} />
              </Stack>
              <AppServices />
            </BudgetsProvider>
          </CycleProvider>
          <ToastHost />
          <DialogHost />
        </DatabaseProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
