import { Tabs } from 'expo-router/js-tabs';

import { TabBar } from '@/ui/navigation/TabBar';
import { colors } from '@/ui/theme';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="analytics" />
      <Tabs.Screen name="budgets" />
      <Tabs.Screen name="recurring" />
    </Tabs>
  );
}
