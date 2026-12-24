import { Asset } from 'expo-asset';
import Constants from 'expo-constants';
import { Directory, File } from 'expo-file-system';
import { Platform } from 'react-native';

import { getTodayFocusSessionCount } from '@/db/schema';
import {
  DEFAULT_MASCOT_NAMES,
  getLocalDateKey,
  type MascotId,
  useCompanionStore,
} from '@/store/useCompanionStore';
import type {
  DeskBuddyWidgetHandle,
  DeskBuddyWidgetProps,
  DeskBuddyWidgetTimelineEntry,
  WidgetMascotMood,
} from '@/widgets/TadstepDeskBuddyWidget.types';

export type { WidgetMascotMood };

const WIDGET_NAME = 'TadstepDeskBuddyWidget';
export const WIDGET_SESSION_DEEP_LINK = 'tadstep://session?minutes=5';
const DEFAULT_WIDGET_MINUTES = 5;

const WIDGET_MOODS: readonly WidgetMascotMood[] = ['ready', 'celebrating', 'missed'];

const WIDGET_ASSET_MODULES: Record<MascotId, Record<WidgetMascotMood, number>> = {
  squirrel: {
    ready: require('../../assets/images/widgets/hazel-ready.png') as number,
    celebrating: require('../../assets/images/widgets/hazel-celebrating.png') as number,
    missed: require('../../assets/images/widgets/hazel-missed.png') as number,
  },
  capybara: {
    ready: require('../../assets/images/widgets/bara-ready.png') as number,
    celebrating: require('../../assets/images/widgets/bara-celebrating.png') as number,
    missed: require('../../assets/images/widgets/bara-missed.png') as number,
  },
};

export interface DeskBuddyWidgetCopy {
  headline: string;
  subcopy: string;
  ctaLabel: string;
}

interface LazyExpoWidgetsModule {
  widgetsDirectory?: string | null;
  addUserInteractionListener?: (
    listener: (event: { source?: string; target?: string }) => void
  ) => { remove: () => void };
}

let cachedExpoWidgets: LazyExpoWidgetsModule | null | undefined;
let cachedWidgetHandle: DeskBuddyWidgetHandle | null | undefined;

function isWidgetRuntimeUnsupported(): boolean {
  return (
    Platform.OS === 'web' || Constants.executionEnvironment === 'storeClient'
  );
}

function loadExpoWidgetsModule(): LazyExpoWidgetsModule | null {
  if (isWidgetRuntimeUnsupported()) {
    return null;
  }
  if (cachedExpoWidgets !== undefined) {
    return cachedExpoWidgets;
  }
  try {
    // Lazy-require avoids touching native ExpoWidgets in Expo Go.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const loaded = require('expo-widgets') as LazyExpoWidgetsModule;
    cachedExpoWidgets = loaded ?? null;
  } catch {
    cachedExpoWidgets = null;
  }
  return cachedExpoWidgets;
}

function loadDeskBuddyWidgetHandle(): DeskBuddyWidgetHandle | null {
  if (isWidgetRuntimeUnsupported()) {
    return null;
  }
  if (cachedWidgetHandle !== undefined) {
    return cachedWidgetHandle;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const loaded = require('../widgets/TadstepDeskBuddyWidget') as {
      default?: DeskBuddyWidgetHandle;
    };
    cachedWidgetHandle = loaded?.default ?? null;
  } catch {
    cachedWidgetHandle = null;
  }
  return cachedWidgetHandle;
}

function parseUtcDayMs(dateKey: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return null;
  const year = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10);
  const day = Number.parseInt(match[3], 10);
  return Date.UTC(year, month - 1, day);
}

function normalizeFileUri(rawPath: string): string {
  if (rawPath.startsWith('file://')) {
    return rawPath;
  }
  return `file://${rawPath}`;
}

export function resolveDeskBuddyWidgetCopy(
  mascotId: MascotId,
  mascotName: string,
  mood: WidgetMascotMood
): DeskBuddyWidgetCopy {
  const safeName = mascotName.trim() || DEFAULT_MASCOT_NAMES[mascotId];

  if (mood === 'celebrating') {
    return {
      headline: `Nice session with ${safeName}`,
      subcopy: 'You showed up today.',
      ctaLabel: 'Another 5 min',
    };
  }

  if (mood === 'missed') {
    return {
      headline: `${safeName} saved your spot`,
      subcopy: 'Zero pressure. Start with 5 minutes.',
      ctaLabel: 'Start 5 min',
    };
  }

  return {
    headline: `${safeName} is at your desk`,
    subcopy: 'Ready for 5 quiet minutes?',
    ctaLabel: 'Start 5 min',
  };
}

export async function resolveCurrentWidgetMood(): Promise<WidgetMascotMood> {
  try {
    const todaySessions = await getTodayFocusSessionCount();
    if (todaySessions >= 1) {
      return 'celebrating';
    }
  } catch {
    // Fall back to persisted visit metadata if SQLite is not ready yet.
  }

  const { welcomeBackDaysAway, lastActiveDate } = useCompanionStore.getState();
  if (welcomeBackDaysAway >= 3) {
    return 'missed';
  }

  if (lastActiveDate) {
    const todayMs = parseUtcDayMs(getLocalDateKey());
    const lastMs = parseUtcDayMs(lastActiveDate);
    if (todayMs !== null && lastMs !== null) {
      const daysElapsed = Math.max(0, Math.round((todayMs - lastMs) / 86_400_000));
      if (daysElapsed >= 3) {
        return 'missed';
      }
    }
  }

  return 'ready';
}

async function copyMascotMoodImagesToWidgetsDir(
  mascotId: MascotId,
  widgetsDirectory: string | null | undefined
): Promise<Record<WidgetMascotMood, string>> {
  const imagePaths: Record<WidgetMascotMood, string> = {
    ready: '',
    celebrating: '',
    missed: '',
  };

  if (typeof widgetsDirectory !== 'string' || widgetsDirectory.trim().length === 0) {
    return imagePaths;
  }

  const normalizedDir = normalizeFileUri(widgetsDirectory.trim());
  const baseDir = normalizedDir.endsWith('/') ? normalizedDir : `${normalizedDir}/`;

  try {
    const targetDir = new Directory(baseDir);
    if (!targetDir.exists) {
      targetDir.create({ intermediates: true, idempotent: true });
    }
  } catch {
    return imagePaths;
  }

  for (const mood of WIDGET_MOODS) {
    try {
      const asset = Asset.fromModule(WIDGET_ASSET_MODULES[mascotId][mood]);
      await asset.downloadAsync();
      if (!asset.localUri) {
        continue;
      }

      const destination = new File(`${baseDir}mascot-${mascotId}-${mood}.png`);
      if (destination.exists) {
        destination.delete();
      }

      const source = new File(normalizeFileUri(asset.localUri));
      await source.copy(destination);
      imagePaths[mood] = destination.uri;
    } catch {
      imagePaths[mood] = '';
    }
  }

  return imagePaths;
}

function buildPropsForMood(params: {
  mascotId: MascotId;
  mascotName: string;
  mood: WidgetMascotMood;
  imagePaths: Record<WidgetMascotMood, string>;
}): DeskBuddyWidgetProps {
  const safeName = params.mascotName.trim() || DEFAULT_MASCOT_NAMES[params.mascotId];
  const copy = resolveDeskBuddyWidgetCopy(params.mascotId, safeName, params.mood);

  return {
    mascotId: params.mascotId,
    mascotName: safeName,
    mood: params.mood,
    headline: copy.headline,
    subcopy: copy.subcopy,
    ctaLabel: copy.ctaLabel,
    imagePath: params.imagePaths[params.mood] ?? '',
    deepLinkUrl: WIDGET_SESSION_DEEP_LINK,
  };
}

function buildLocalDateOffset(now: Date, dayOffset: number, hour: number): Date {
  return new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + dayOffset,
    hour,
    0,
    0,
    0
  );
}

export async function syncDeskBuddyWidget(): Promise<void> {
  if (isWidgetRuntimeUnsupported()) {
    return;
  }

  try {
    const expoWidgets = loadExpoWidgetsModule();
    const widget = loadDeskBuddyWidgetHandle();
    if (!expoWidgets || !widget) {
      return;
    }

    const { mascotId, mascotName } = useCompanionStore.getState();
    const currentMood = await resolveCurrentWidgetMood();
    const imagePaths = await copyMascotMoodImagesToWidgetsDir(
      mascotId,
      expoWidgets.widgetsDirectory
    );

    const currentProps = buildPropsForMood({
      mascotId,
      mascotName,
      mood: currentMood,
      imagePaths,
    });

    if (Platform.OS === 'ios' && typeof widget.updateTimeline === 'function') {
      const now = new Date();
      const entries: DeskBuddyWidgetTimelineEntry[] = [
        { date: now, props: currentProps },
      ];

      if (currentMood === 'celebrating') {
        entries.push({
          date: buildLocalDateOffset(now, 1, 7),
          props: buildPropsForMood({
            mascotId,
            mascotName,
            mood: 'ready',
            imagePaths,
          }),
        });
      }

      entries.push({
        date: buildLocalDateOffset(now, 3, 9),
        props: buildPropsForMood({
          mascotId,
          mascotName,
          mood: 'missed',
          imagePaths,
        }),
      });

      widget.updateTimeline(entries);
      return;
    }

    widget.updateSnapshot(currentProps);
  } catch {
    // Widget sync is best-effort and must never block focus flows.
  }
}

export function subscribeWidgetInteractionDeepLinks(
  onOpenSession: (minutes: number) => void
): () => void {
  if (isWidgetRuntimeUnsupported()) {
    return () => {};
  }

  const expoWidgets = loadExpoWidgetsModule();
  if (!expoWidgets || typeof expoWidgets.addUserInteractionListener !== 'function') {
    return () => {};
  }

  try {
    const subscription = expoWidgets.addUserInteractionListener((event) => {
      if (event?.source === WIDGET_NAME) {
        onOpenSession(DEFAULT_WIDGET_MINUTES);
      }
    });

    let removed = false;
    return () => {
      if (removed) return;
      removed = true;
      try {
        subscription.remove();
      } catch {
        // Ignore duplicate native listener removal.
      }
    };
  } catch {
    return () => {};
  }
}
