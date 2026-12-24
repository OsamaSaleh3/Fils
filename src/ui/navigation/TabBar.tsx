import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '../components/AppText';
import { Icon } from '../components/Icon';
import type { AppIconName } from '../icons';
import { colors, layout } from '../theme';

const TABS: Record<string, { label: string; icon: AppIconName }> = {
  index: { label: 'الرئيسية', icon: 'tabHome' },
  analytics: { label: 'التحليلات', icon: 'tabAnalytics' },
  budgets: { label: 'الميزانية', icon: 'tabBudgets' },
  recurring: { label: 'الالتزامات', icon: 'tabRecurring' },
};

const ADD_SLOT = 2;

export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const items = state.routes.map((route, index) => {
    const tab = TABS[route.name];
    if (!tab) return null;
    const focused = state.index === index;
    const onPress = () => {
      const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
      if (!focused && !event.defaultPrevented) navigateToTab(route.key);
    };
    return <TabButton key={route.key} {...tab} focused={focused} onPress={onPress} />;
  });
  items.splice(ADD_SLOT, 0, <AddButton key="add" />);

  return (
    <View
      style={[
        styles.bar,
        { paddingBottom: insets.bottom, height: layout.tabBarHeight + insets.bottom },
      ]}
    >
      {items}
    </View>
  );
}

const TabButton = memo(function TabButton({
  label,
  icon,
  focused,
  onPress,
}: {
  label: string;
  icon: AppIconName;
  focused: boolean;
  onPress: () => void;
}) {
  const color = focused ? colors.ink : colors.faint;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
      style={styles.tab}
    >
      <Icon name={icon} size={22} color={color} />
      <AppText size={11} weight={focused ? '600' : '500'} color={color}>
        {label}
      </AppText>
    </Pressable>
  );
});

const AddButton = memo(function AddButton() {
  return (
    <View style={styles.tab}>
      <Pressable
        onPress={() => router.push('/add')}
        accessibilityRole="button"
        accessibilityLabel="إضافة مصروف"
        style={({ pressed }) => [styles.add, pressed && styles.addPressed]}
      >
        <Icon name="plus" size={24} color={colors.surface} strokeWidth={2.2} />
      </Pressable>
    </View>
  );
});

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.navBorder,
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  add: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPressed: { opacity: 0.85 },
});
