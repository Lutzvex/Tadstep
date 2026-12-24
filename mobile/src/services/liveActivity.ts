import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

import type { MascotId } from '@/store/useCompanionStore';

export interface FocusLiveActivityStartParams {
  sessionId: string;
  taskTitle: string;
  activeStep?: string | null;
  mascotId: MascotId;
  mascotName: string;
  endsAtMs: number;
  plannedMinutes: number;
}

export interface FocusLiveActivityUpdateParams {
  endsAtMs: number | null;
  isPaused: boolean;
  remainingSeconds: number;
  statusMessage?: string;
}

export interface FocusLiveActivityEndParams {
  actualMinutes: number;
  acornsEarned: number;
  endedEarly: boolean;
}

export interface LiveActivityDriver {
  isSupported: () => boolean;
  start: (params: FocusLiveActivityStartParams) => Promise<string | null>;
  update: (activityId: string, params: FocusLiveActivityUpdateParams) => Promise<void>;
  end: (activityId: string, params: FocusLiveActivityEndParams) => Promise<void>;
}

const noopDriver: LiveActivityDriver = {
  isSupported: () => false,
  start: async () => null,
  update: async () => {},
  end: async () => {},
};

let activeDriver: LiveActivityDriver = noopDriver;
let activeActivityId: string | null = null;

function canRunNativeLiveActivity(): boolean {
  if (Platform.OS === 'web') return false;
  if (Constants.appOwnership === 'expo') return false;
  if (Platform.OS === 'ios' && !Device.isDevice) return false;
  return true;
}

// Register an iOS (expo-live-activity / expo-widgets) or Android foreground-timer driver in native builds.
export function registerLiveActivityDriver(driver: LiveActivityDriver): void {
  activeDriver = driver;
}

export function isLiveActivitySupported(): boolean {
  if (!canRunNativeLiveActivity()) {
    return false;
  }

  try {
    return activeDriver.isSupported();
  } catch {
    return false;
  }
}

export async function startFocusLiveActivity(
  params: FocusLiveActivityStartParams
): Promise<string | null> {
  if (!isLiveActivitySupported()) {
    activeActivityId = null;
    return null;
  }

  try {
    if (activeActivityId) {
      await activeDriver.end(activeActivityId, {
        actualMinutes: 0,
        acornsEarned: 0,
        endedEarly: true,
      });
      activeActivityId = null;
    }

    const id = await activeDriver.start(params);
    activeActivityId = id;
    return id;
  } catch {
    activeActivityId = null;
    return null;
  }
}

export async function updateFocusLiveActivity(
  params: FocusLiveActivityUpdateParams
): Promise<void> {
  if (!activeActivityId || !isLiveActivitySupported()) {
    return;
  }

  try {
    await activeDriver.update(activeActivityId, params);
  } catch {
    // Keep the foreground timer unaffected if the OS dismisses the Lock Screen widget.
  }
}

export async function endFocusLiveActivity(
  params: FocusLiveActivityEndParams
): Promise<void> {
  const idToEnd = activeActivityId;
  activeActivityId = null;

  if (!idToEnd || !isLiveActivitySupported()) {
    return;
  }

  try {
    await activeDriver.end(idToEnd, params);
  } catch {
    // Ignore teardown failures when the activity has already expired.
  }
}
