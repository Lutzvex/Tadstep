import * as Haptics from 'expo-haptics';

import { useCompanionStore } from '@/store/useCompanionStore';

function isHapticsActive(): boolean {
  return useCompanionStore.getState().hapticsEnabled;
}

export function triggerSelectionHaptic(): void {
  if (!isHapticsActive()) return;
  Haptics.selectionAsync().catch(() => {});
}

export function triggerLightHaptic(): void {
  if (!isHapticsActive()) return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export function triggerMediumHaptic(): void {
  if (!isHapticsActive()) return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
}

export function triggerSuccessHaptic(): void {
  if (!isHapticsActive()) return;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}

export function triggerWarningHaptic(): void {
  if (!isHapticsActive()) return;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
}
