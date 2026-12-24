import type { RoutineCustomization } from '@/store/useCompanionStore';

export interface RoutineStep {
  id: string;
  title: string;
  defaultMinutes: number;
}

export interface RoutinePlaylist {
  id: string;
  title: string;
  subtitle: string;
  isPro: boolean;
  steps: readonly RoutineStep[];
}

export interface ResolvedRoutineStep {
  id: string;
  title: string;
  minutes: number;
  enabled: boolean;
}

export const ROUTINE_PLAYLISTS: readonly RoutinePlaylist[] = [
  {
    id: 'morning-launch',
    title: 'Morning Launch',
    subtitle: 'A soft landing from bed to your first tiny win.',
    isPro: false,
    steps: [
      { id: 'ml-1', title: 'Drink a glass of water', defaultMinutes: 2 },
      { id: 'ml-2', title: 'Open curtains and stretch', defaultMinutes: 3 },
      { id: 'ml-3', title: 'Wash face and brush teeth', defaultMinutes: 4 },
      { id: 'ml-4', title: 'Pick 1 tiny goal for today', defaultMinutes: 3 },
    ],
  },
  {
    id: 'study-warmup',
    title: 'Study & Focus Warm-Up',
    subtitle: 'Shrink resistance before opening notes or work.',
    isPro: false,
    steps: [
      { id: 'sw-1', title: 'Clear desk clutter', defaultMinutes: 2 },
      { id: 'sw-2', title: 'Put phone on silent', defaultMinutes: 1 },
      { id: 'sw-3', title: 'Open only 1 doc or tab', defaultMinutes: 2 },
      { id: 'sw-4', title: 'Read first paragraph or outline', defaultMinutes: 5 },
    ],
  },
  {
    id: 'desk-reset',
    title: 'Desk & Room Reset',
    subtitle: 'A fast 12-minute tidy without perfectionism.',
    isPro: true,
    steps: [
      { id: 'dr-1', title: 'Gather cups and trash', defaultMinutes: 3 },
      { id: 'dr-2', title: 'Stack papers and books', defaultMinutes: 3 },
      { id: 'dr-3', title: 'Wipe desk surface', defaultMinutes: 2 },
      { id: 'dr-4', title: 'Reset chargers and chair', defaultMinutes: 4 },
    ],
  },
  {
    id: 'evening-winddown',
    title: 'Evening Wind-Down',
    subtitle: 'Unplug gently so tomorrow feels lighter.',
    isPro: true,
    steps: [
      { id: 'ew-1', title: 'Plug phone away from bed', defaultMinutes: 1 },
      { id: 'ew-2', title: "Brain dump tomorrow's top task", defaultMinutes: 3 },
      { id: 'ew-3', title: 'Prep clothes or bag', defaultMinutes: 4 },
      { id: 'ew-4', title: 'Dim lights and breathe', defaultMinutes: 7 },
    ],
  },
];

export function clampStepMinutes(minutes: number): number {
  if (!Number.isFinite(minutes)) return 1;
  return Math.max(1, Math.min(30, Math.round(minutes)));
}

export function getRoutineById(routineId: string | null | undefined): RoutinePlaylist | null {
  if (!routineId) return null;
  return ROUTINE_PLAYLISTS.find((item) => item.id === routineId) ?? null;
}

export function resolveRoutineSteps(
  routine: RoutinePlaylist,
  customization?: RoutineCustomization
): ResolvedRoutineStep[] {
  const disabledSet = new Set(customization?.disabledStepIds ?? []);
  const overrides = customization?.stepDurationOverrides ?? {};

  const resolved: ResolvedRoutineStep[] = routine.steps.map((step) => {
    const customMinutes = overrides[step.id];
    const minutes =
      typeof customMinutes === 'number'
        ? clampStepMinutes(customMinutes)
        : step.defaultMinutes;

    return {
      id: step.id,
      title: step.title,
      minutes,
      enabled: !disabledSet.has(step.id),
    };
  });

  // Guarantee at least one step remains enabled even if persisted customizations disabled all.
  if (resolved.length > 0 && resolved.every((step) => !step.enabled)) {
    resolved[0] = { ...resolved[0], enabled: true };
  }

  return resolved;
}

export function getRoutineSummary(
  routine: RoutinePlaylist,
  customization?: RoutineCustomization
): { stepCount: number; totalMinutes: number } {
  const enabledSteps = resolveRoutineSteps(routine, customization).filter(
    (step) => step.enabled
  );
  const totalMinutes = enabledSteps.reduce((sum, step) => sum + step.minutes, 0);
  return {
    stepCount: enabledSteps.length,
    totalMinutes,
  };
}

// Formats local device wall-clock time (HH:MM) to avoid UTC drift for non-UTC timezones.
export function formatProjectedFinishTime(
  remainingMs: number,
  nowMs = Date.now()
): string {
  const target = new Date(nowMs + Math.max(0, remainingMs));
  const hours = String(target.getHours()).padStart(2, '0');
  const minutes = String(target.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}
