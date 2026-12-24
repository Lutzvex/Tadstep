export type FocusProfileFriction =
  | 'starting'
  | 'time_blindness'
  | 'overwhelm'
  | 'burnout';

export type FocusPeakWindow =
  | 'morning'
  | 'afternoon'
  | 'evening'
  | 'unpredictable';

export type FocusDailyGoalMinutes = 5 | 10 | 15 | 25;

export interface FocusProfile {
  primaryFriction: FocusProfileFriction;
  heavinessScore: number;
  peakWindow: FocusPeakWindow;
  dailyGoalMinutes: FocusDailyGoalMinutes;
  archetypeId: string;
  archetypeTitle: string;
  committedAt: string | null;
}

export interface FocusProfileInput {
  primaryFriction: FocusProfileFriction;
  heavinessScore: number;
  peakWindow: FocusPeakWindow;
  dailyGoalMinutes: FocusDailyGoalMinutes;
  committedAt?: string | null;
}

export interface FocusMeterScores {
  startFriction: number;
  timeAwareness: number;
  mentalClutter: number;
}

export interface FocusProfileInsights {
  archetypeId: string;
  archetypeTitle: string;
  summary: string;
  companionTip: string;
  meters: FocusMeterScores;
  recommendedFocusWindow: 5 | 15 | 25;
  recommendedEnergy: 'low' | 'medium' | 'high';
}

interface ArchetypeDefinition {
  id: string;
  title: string;
  summary: (mascotName: string) => string;
  tip: (mascotName: string, dailyGoalMinutes: FocusDailyGoalMinutes) => string;
  baseMeters: FocusMeterScores;
}

const ARCHETYPES: Record<FocusProfileFriction, ArchetypeDefinition> = {
  starting: {
    id: 'gentle_igniter',
    title: 'The Gentle Igniter',
    summary: (name) =>
      `Once the first 2 minutes happen, your focus wakes right up. ${name} shrinks the starting wall so beginning takes almost zero willpower.`,
    tip: (name, mins) =>
      `Start with one ${mins}-minute check-in beside ${name} and give yourself full permission to stop after Step 1.`,
    baseMeters: {
      startFriction: 78,
      timeAwareness: 56,
      mentalClutter: 62,
    },
  },
  time_blindness: {
    id: 'time_blind_sprinter',
    title: 'The Time-Blind Sprinter',
    summary: (name) =>
      `Minutes either vanish or stretch out forever. ${name} keeps a calm visible timer beside you so time feels concrete without anxious ticking.`,
    tip: (name, mins) =>
      `Anchor one ${mins}-minute visual ring beside ${name} so you can feel time passing gently without checking the clock.`,
    baseMeters: {
      startFriction: 58,
      timeAwareness: 82,
      mentalClutter: 60,
    },
  },
  overwhelm: {
    id: 'crowded_mind',
    title: 'The Crowded Mind',
    summary: (name) =>
      `Holding ten open tabs in your head drains energy before you begin. ${name} parks stray thoughts in Brain Dump and shows only one tiny step.`,
    tip: (name, mins) =>
      `Empty loose thoughts into Brain Dump first, then spend ${mins} quiet minutes on a single step with ${name}.`,
    baseMeters: {
      startFriction: 66,
      timeAwareness: 58,
      mentalClutter: 84,
    },
  },
  burnout: {
    id: 'steady_builder',
    title: 'The Steady Builder',
    summary: (name) =>
      `All-or-nothing sprints leave your battery empty. ${name} protects a sustainable rhythm where showing up for even a few minutes always counts.`,
    tip: (name, mins) =>
      `Keep your ${mins}-minute rhythm light beside ${name}, and wrap up early anytime your battery asks for a rest.`,
    baseMeters: {
      startFriction: 64,
      timeAwareness: 60,
      mentalClutter: 68,
    },
  },
};

function clampScore(value: number): number {
  return Math.max(20, Math.min(96, Math.round(value)));
}

export function clampHeavinessScore(value: number): number {
  if (!Number.isFinite(value)) return 3;
  return Math.max(1, Math.min(5, Math.round(value)));
}

export function mapGoalMinutesToDefaultWindow(
  goalMinutes: FocusDailyGoalMinutes
): 5 | 15 | 25 {
  if (goalMinutes === 5) return 5;
  if (goalMinutes === 25) return 25;
  return 15;
}

export function createFocusProfile(input: FocusProfileInput): FocusProfile {
  const archetype = ARCHETYPES[input.primaryFriction];
  return {
    primaryFriction: input.primaryFriction,
    heavinessScore: clampHeavinessScore(input.heavinessScore),
    peakWindow: input.peakWindow,
    dailyGoalMinutes: input.dailyGoalMinutes,
    archetypeId: archetype.id,
    archetypeTitle: archetype.title,
    committedAt: input.committedAt ?? null,
  };
}

export function getFocusProfileInsights(
  profile: FocusProfile,
  mascotName: string
): FocusProfileInsights {
  const safeName = mascotName.trim() || 'Hazel';
  const archetype = ARCHETYPES[profile.primaryFriction] ?? ARCHETYPES.starting;
  const heavinessDelta = (clampHeavinessScore(profile.heavinessScore) - 3) * 7;

  const peakClutterBoost =
    profile.peakWindow === 'unpredictable'
      ? 6
      : profile.peakWindow === 'evening'
        ? 3
        : 0;
  const peakTimeBoost =
    profile.peakWindow === 'unpredictable' || profile.peakWindow === 'evening'
      ? 5
      : 0;

  const meters: FocusMeterScores = {
    startFriction: clampScore(archetype.baseMeters.startFriction + heavinessDelta),
    timeAwareness: clampScore(
      archetype.baseMeters.timeAwareness + Math.round(heavinessDelta * 0.5) + peakTimeBoost
    ),
    mentalClutter: clampScore(
      archetype.baseMeters.mentalClutter + Math.round(heavinessDelta * 0.7) + peakClutterBoost
    ),
  };

  const recommendedEnergy: 'low' | 'medium' | 'high' =
    profile.heavinessScore >= 4 ||
    profile.primaryFriction === 'burnout' ||
    profile.peakWindow === 'unpredictable'
      ? 'low'
      : profile.dailyGoalMinutes === 25 && profile.heavinessScore <= 2
        ? 'high'
        : 'medium';

  return {
    archetypeId: archetype.id,
    archetypeTitle: archetype.title,
    summary: archetype.summary(safeName),
    companionTip: archetype.tip(safeName, profile.dailyGoalMinutes),
    meters,
    recommendedFocusWindow: mapGoalMinutesToDefaultWindow(profile.dailyGoalMinutes),
    recommendedEnergy,
  };
}
