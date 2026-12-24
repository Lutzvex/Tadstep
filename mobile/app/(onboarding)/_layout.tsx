import { Stack } from 'expo-router';

import { colors } from '@/theme/tokens';

export default function OnboardingLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.canvas },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="login" />
      <Stack.Screen name="companion" />
      <Stack.Screen name="quiz" />
      <Stack.Screen name="analysis" />
      <Stack.Screen name="aha" />
      <Stack.Screen name="commitment" />
      <Stack.Screen name="signup" />
      <Stack.Screen name="paywall" />
      <Stack.Screen name="setup-permissions" />
    </Stack>
  );
}
