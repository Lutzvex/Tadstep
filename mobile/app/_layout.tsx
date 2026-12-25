import {
  Fraunces_500Medium,
  Fraunces_600SemiBold,
} from '@expo-google-fonts/fraunces';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { useFonts } from 'expo-font';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { initDatabase } from '@/db/schema';
import {
  subscribeWidgetInteractionDeepLinks,
  syncDeskBuddyWidget,
} from '@/services/widgetSync';
import { useCompanionStore } from '@/store/useCompanionStore';
import { colors } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const hasHydrated = useCompanionStore((state) => state.hasHydrated);
  const hasCompletedOnboarding = useCompanionStore((state) => state.hasCompletedOnboarding);

  const [fontsLoaded, fontError] = useFonts({
    Fraunces_500Medium,
    Fraunces_600SemiBold,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
  });

  const isReady = (fontsLoaded || Boolean(fontError)) && hasHydrated;

  useEffect(() => {
    initDatabase().catch((error) => {
      console.warn('SQLite initialization deferred:', error);
    });
  }, []);

  useEffect(() => {
    if (!isReady) return;
    SplashScreen.hideAsync().catch(() => {});
  }, [isReady]);

  // Keep newly pinned widgets synced with the active mascot and mood on launch and foreground return.
  useEffect(() => {
    if (!isReady) return;
    void syncDeskBuddyWidget();
    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void syncDeskBuddyWidget();
      }
    });
    return () => {
      appStateSub.remove();
    };
  }, [isReady]);

  useEffect(() => {
    if (!isReady) return;
    return subscribeWidgetInteractionDeepLinks((minutes) => {
      if (!useCompanionStore.getState().hasCompletedOnboarding) {
        return;
      }
      const safeMinutes = Math.max(1, Math.min(120, Math.round(minutes || 5)));
      router.push({
        pathname: '/session',
        params: { minutes: String(safeMinutes) },
      });
    });
  }, [isReady]);

  // Hold native splash screen until fonts and persisted onboarding status hydrate so returning users never flicker.
  if (!isReady) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.canvas },
        }}
      >
        <Stack.Protected guard={!hasCompletedOnboarding}>
          <Stack.Screen name="(onboarding)" options={{ headerShown: false }} />
        </Stack.Protected>

        <Stack.Protected guard={hasCompletedOnboarding}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="settings" options={{ headerShown: false }} />
          <Stack.Screen name="focus-checkin" options={{ headerShown: false }} />
          <Stack.Screen
            name="breakdown"
            options={{
              presentation: 'modal',
              contentStyle: { backgroundColor: colors.canvas },
            }}
          />
          <Stack.Screen
            name="session"
            options={{
              presentation: 'fullScreenModal',
              gestureEnabled: false,
              contentStyle: { backgroundColor: colors.canvas },
            }}
          />
          <Stack.Screen
            name="routine-runner"
            options={{
              headerShown: false,
              presentation: Platform.OS === 'ios' ? 'fullScreenModal' : 'card',
              animation: Platform.OS === 'android' ? 'slide_from_bottom' : undefined,
              gestureEnabled: false,
              contentStyle: { backgroundColor: colors.canvas },
            }}
          />
          <Stack.Screen
            name="warm-up"
            options={{
              headerShown: false,
              presentation: Platform.OS === 'ios' ? 'fullScreenModal' : 'card',
              animation: Platform.OS === 'android' ? 'slide_from_bottom' : undefined,
              gestureEnabled: false,
              contentStyle: { backgroundColor: colors.canvas },
            }}
          />
        </Stack.Protected>
      </Stack>
    </SafeAreaProvider>
  );
}
