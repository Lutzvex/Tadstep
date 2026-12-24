import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { DailyReminderTime } from '@/store/useCompanionStore';

export const GENTLE_REMINDERS_CHANNEL_ID = 'tadstep-gentle-reminders';

export type NotificationPermissionState = 'granted' | 'denied' | 'undetermined';

export interface SyncRemindersParams {
  dailyEnabled: boolean;
  dailyTime: DailyReminderTime;
  trialEnabled: boolean;
  companionName: string;
  trialStartedAt: string | null;
}

export interface SyncRemindersResult {
  scheduledCount: number;
  permission: NotificationPermissionState;
}

const TWELVE_DAYS_MS = 12 * 24 * 60 * 60 * 1000;

if (Platform.OS !== 'web') {
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: false,
        shouldSetBadge: false,
      }),
    });
  } catch {
    // Ignore foreground handler setup errors on unsupported runtimes.
  }
}

function parseDailyTime(time: DailyReminderTime): { hour: number; minute: number } {
  const [hourRaw, minuteRaw] = time.split(':');
  const hour = Number.parseInt(hourRaw ?? '9', 10);
  const minute = Number.parseInt(minuteRaw ?? '0', 10);
  return {
    hour: Number.isFinite(hour) && hour >= 0 && hour <= 23 ? hour : 9,
    minute: Number.isFinite(minute) && minute >= 0 && minute <= 59 ? minute : 0,
  };
}

export async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync(GENTLE_REMINDERS_CHANNEL_ID, {
      name: 'Gentle Reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0, 150],
      lightColor: '#4B6E56',
    });
  } catch {
    // Ignore Android channel errors outside native environments.
  }
}

export async function getNotificationPermissionStatus(): Promise<NotificationPermissionState> {
  if (Platform.OS === 'web') return 'denied';
  try {
    const settings = await Notifications.getPermissionsAsync();
    if (settings.status === 'granted') return 'granted';
    if (settings.status === 'denied') return 'denied';
    return 'undetermined';
  } catch {
    return 'undetermined';
  }
}

export async function requestGentleNotificationPermission(): Promise<'granted' | 'denied'> {
  if (Platform.OS === 'web') return 'denied';
  try {
    const response = await Notifications.requestPermissionsAsync();
    if (response.status === 'granted') {
      await ensureAndroidChannel();
      return 'granted';
    }
    return 'denied';
  } catch {
    return 'denied';
  }
}

// Schedule strictly local reminders (no remote push tokens).
export async function syncScheduledReminders(
  params: SyncRemindersParams
): Promise<SyncRemindersResult> {
  if (Platform.OS === 'web') {
    return { scheduledCount: 0, permission: 'denied' };
  }

  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    // Continue even if no prior notifications exist.
  }

  const permission = await getNotificationPermissionStatus();
  if (permission !== 'granted') {
    return { scheduledCount: 0, permission };
  }

  await ensureAndroidChannel();

  const safeName = params.companionName.trim() || 'Hazel';
  let scheduledCount = 0;

  if (params.dailyEnabled) {
    const { hour, minute } = parseDailyTime(params.dailyTime);
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: `${safeName} is at the desk`,
          body: `${safeName} is at the desk whenever you want a tiny 5-minute start.`,
          sound: false,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour,
          minute,
          ...(Platform.OS === 'android'
            ? { channelId: GENTLE_REMINDERS_CHANNEL_ID }
            : {}),
        },
      });
      scheduledCount += 1;
    } catch {
      // Keep app responsive if scheduling fails in simulator or restricted runtime.
    }
  }

  if (params.trialEnabled && params.trialStartedAt) {
    const startedMs = new Date(params.trialStartedAt).getTime();
    const reminderMs = startedMs + TWELVE_DAYS_MS;
    if (Number.isFinite(reminderMs) && reminderMs > Date.now() + 60_000) {
      try {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: 'Two days left in your Tadstep Pro trial',
            body: 'Friendly heads-up before Day 14. Keep Tadstep Pro or cancel anytime in your store settings.',
            sound: false,
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: new Date(reminderMs),
            ...(Platform.OS === 'android'
              ? { channelId: GENTLE_REMINDERS_CHANNEL_ID }
              : {}),
          },
        });
        scheduledCount += 1;
      } catch {
        // Ignore scheduling errors for non-fatal trial heads-up.
      }
    }
  }

  return { scheduledCount, permission };
}
