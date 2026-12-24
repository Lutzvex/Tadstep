import { Tabs } from 'expo-router';
import { Armchair, ListChecks, Timer } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fontFamilies, layout, spacing } from '@/theme/tokens';
import { triggerSelectionHaptic } from '@/utils/haptics';

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, spacing.sm);

  return (
    <Tabs
      screenListeners={{
        tabPress: () => {
          triggerSelectionHaptic();
        },
      }}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.canvas },
        tabBarActiveTintColor: colors.sageCta,
        tabBarInactiveTintColor: colors.textCocoa,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          backgroundColor: colors.canvas,
          borderTopColor: colors.borderLinen,
          borderTopWidth: 1,
          height: 60 + bottomInset,
          paddingTop: spacing.xs + 2,
          paddingBottom: bottomInset,
          elevation: 0,
        },
        tabBarItemStyle: {
          minHeight: layout.minTouchTarget,
        },
        tabBarLabelStyle: {
          fontFamily: fontFamilies.bodySemiBold,
          fontSize: 12,
          lineHeight: 16,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Focus',
          tabBarAccessibilityLabel: 'Focus tab',
          tabBarIcon: ({ color, size }) => (
            <Timer size={size - 2} color={color} strokeWidth={1.9} />
          ),
        }}
      />
      <Tabs.Screen
        name="tasks"
        options={{
          title: 'Tasks',
          tabBarAccessibilityLabel: 'Tasks tab',
          tabBarIcon: ({ color, size }) => (
            <ListChecks size={size - 2} color={color} strokeWidth={1.9} />
          ),
        }}
      />
      <Tabs.Screen
        name="room"
        options={{
          title: 'Room',
          tabBarAccessibilityLabel: 'Room tab',
          tabBarIcon: ({ color, size }) => (
            <Armchair size={size - 2} color={color} strokeWidth={1.9} />
          ),
        }}
      />
    </Tabs>
  );
}
