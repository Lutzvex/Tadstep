import Storage from 'expo-sqlite/kv-store';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';

import type { FocusArchetype, QuizAnswers } from '@/utils/focusBlueprint';
import {
  createFocusProfile,
  type FocusProfile,
  getFocusProfileInsights,
} from '@/utils/focusProfile';

export type { FocusArchetype, FocusProfile, QuizAnswers };

export type MascotId = 'squirrel' | 'capybara';

export type FrictionChoice = 'cant-start' | 'overwhelmed' | 'alone' | 'guilt';

export type EnergyLevel = 'low' | 'medium' | 'high';

export type DailyEnergyLevel = 'foggy' | 'steady' | 'wired';

export interface DailyEnergyEntry {
  date: string;
  level: DailyEnergyLevel;
}

export interface RoutineCustomization {
  disabledStepIds?: string[];
  stepDurationOverrides?: Record<string, number>;
}

export interface WarmUpRewardLog {
  date: string;
  count: number;
}

export type DailyGoalKey = 'checkedIn' | 'warmedUpOrRoutine' | 'focused';

export interface DailyGoalsProgress {
  date: string;
  checkedIn: boolean;
  warmedUpOrRoutine: boolean;
  focused: boolean;
  bonusClaimed: boolean;
}

export type SoundscapeId = 'none' | 'brown_noise' | 'soft_rain' | 'cozy_cafe';

export type OnboardingEntry = 'welcome' | 'quiz';

export type DefaultFocusMinutes = 5 | 15 | 25;

export type DailyReminderTime = '08:00' | '09:00' | '13:00' | '19:00';

export interface AuthUser {
  id: string;
  email: string;
  fullName?: string;
}

export const DEFAULT_MASCOT_NAMES: Record<MascotId, string> = {
  squirrel: 'Hazel',
  capybara: 'Bara',
};

const KNOWN_DEFAULT_NAMES = new Set(['Hazel', 'Jack', 'Bara', 'Pip', 'Mochi']);

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseUtcDayMs(dateKey: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return null;
  const year = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10);
  const day = Number.parseInt(match[3], 10);
  return Date.UTC(year, month - 1, day);
}

export function calculateSessionAcorns(actualMinutes: number): number {
  const safeMinutes = Math.max(0, Math.floor(actualMinutes));
  if (safeMinutes < 1) return 0;
  if (safeMinutes <= 9) return 1;
  if (safeMinutes <= 20) return 2;
  return 3;
}

export const STARTER_ROOM_ITEMS = ['warm-lamp', 'tea-mug'] as const;

export interface CompanionPersistedState {
  hasCompletedOnboarding: boolean;
  mascotId: MascotId;
  mascotName: string;
  primaryFriction: FrictionChoice | null;
  acorns: number;
  totalFocusedMinutes: number;
  unlockedRoomItems: string[];
  equippedRoomItems: string[];
  energyLevel: EnergyLevel;
  dailyGoal: number;
  selectedSoundscape: SoundscapeId;
  authUser: AuthUser | null;
  onboardingEntry: OnboardingEntry;
  defaultFocusMinutes: DefaultFocusMinutes;
  quizAnswers: QuizAnswers | null;
  focusArchetype: FocusArchetype | null;
  focusProfile: FocusProfile | null;
  firstWinTitle: string | null;
  dailyEnergy: DailyEnergyEntry | null;
  lastEnergyRewardDate: string | null;
  routineCustomizations: Record<string, RoutineCustomization>;
  completedRoutineCount: number;
  bondXp: number;
  warmUpRewardLog: WarmUpRewardLog | null;
  dailyGoalsProgress: DailyGoalsProgress | null;
  hasSeenHomeGuide: boolean;
  hapticsEnabled: boolean;
  reduceMotionOverride: boolean;
  dailyReminderEnabled: boolean;
  dailyReminderTime: DailyReminderTime;
  trialReminderEnabled: boolean;
  trialStartedAt: string | null;
  lastActiveDate: string | null;
  welcomeBackDaysAway: number;
  welcomeBackDismissedDate: string | null;
}

export interface CompanionStore extends CompanionPersistedState {
  hasHydrated: boolean;
  setHasHydrated: (hydrated: boolean) => void;
  completeOnboarding: () => void;
  reopenQuiz: () => void;
  setMascot: (mascotId: MascotId, mascotName?: string) => void;
  setMascotName: (mascotName: string) => void;
  setPrimaryFriction: (friction: FrictionChoice) => void;
  setEnergyLevel: (energyLevel: EnergyLevel) => void;
  setDailyGoal: (dailyGoal: number) => void;
  setSelectedSoundscape: (soundscape: SoundscapeId) => void;
  setAuthUser: (authUser: AuthUser | null) => void;
  setOnboardingEntry: (entry: OnboardingEntry) => void;
  setDefaultFocusMinutes: (minutes: DefaultFocusMinutes) => void;
  setHapticsEnabled: (enabled: boolean) => void;
  setReduceMotionOverride: (enabled: boolean) => void;
  setDailyReminderEnabled: (enabled: boolean) => void;
  setDailyReminderTime: (time: DailyReminderTime) => void;
  setTrialReminderEnabled: (enabled: boolean) => void;
  setTrialStartedAt: (iso: string | null) => void;
  markTrialStartedIfUnset: () => string;
  recordDailyVisit: () => void;
  dismissWelcomeBack: () => void;
  saveQuizBlueprint: (answers: QuizAnswers, archetype: FocusArchetype) => void;
  applyBlueprintDefaults: (archetype: FocusArchetype) => void;
  setFocusProfile: (profile: FocusProfile) => void;
  setFocusProfileCommittedAt: (committedAtIso: string) => void;
  setFirstWinTitle: (title: string | null) => void;
  setDailyEnergy: (level: DailyEnergyLevel) => {
    awardedAcorns: number;
    awardedBondXp: number;
    harmonyBonusAwarded: boolean;
  };
  updateRoutineStepCustomization: (
    routineId: string,
    customization: RoutineCustomization
  ) => void;
  recordRoutineCompletion: (params?: {
    focusedMinutes?: number;
    bonusAcorns?: number;
  }) => void;
  addBondXp: (amount: number) => void;
  recordWarmUpCompletion: () => {
    awardedAcorns: number;
    awardedBondXp: number;
    harmonyBonusAwarded: boolean;
    dailyCapReached: boolean;
  };
  markDailyGoal: (key: DailyGoalKey) => { harmonyBonusAwarded: boolean };
  setHasSeenHomeGuide: (seen: boolean) => void;
  recordFocusProgress: (focusedMinutes: number, bonusAcorns?: number) => number;
  addAcorns: (amount: number) => void;
  unlockRoomItem: (itemId: string, cost: number) => boolean;
  toggleEquipRoomItem: (itemId: string) => void;
  resetCompanionState: () => void;
  resetAllState: () => void;
}

const memoryFallback = new Map<string, string>();

const companionStorage: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    if (Platform.OS === 'web') {
      if (typeof globalThis.localStorage !== 'undefined') {
        return globalThis.localStorage.getItem(name);
      }
      return memoryFallback.get(name) ?? null;
    }
    return Storage.getItem(name);
  },
  setItem: async (name: string, value: string): Promise<void> => {
    if (Platform.OS === 'web') {
      if (typeof globalThis.localStorage !== 'undefined') {
        globalThis.localStorage.setItem(name, value);
        return;
      }
      memoryFallback.set(name, value);
      return;
    }
    await Storage.setItem(name, value);
  },
  removeItem: async (name: string): Promise<void> => {
    if (Platform.OS === 'web') {
      if (typeof globalThis.localStorage !== 'undefined') {
        globalThis.localStorage.removeItem(name);
        return;
      }
      memoryFallback.delete(name);
      return;
    }
    await Storage.removeItem(name);
  },
};

const initialPersistedState: CompanionPersistedState = {
  hasCompletedOnboarding: false,
  mascotId: 'squirrel',
  mascotName: DEFAULT_MASCOT_NAMES.squirrel,
  primaryFriction: null,
  acorns: 0,
  totalFocusedMinutes: 0,
  unlockedRoomItems: [...STARTER_ROOM_ITEMS],
  equippedRoomItems: [STARTER_ROOM_ITEMS[0]],
  energyLevel: 'medium',
  dailyGoal: 3,
  selectedSoundscape: 'none',
  authUser: null,
  onboardingEntry: 'welcome',
  defaultFocusMinutes: 5,
  quizAnswers: null,
  focusArchetype: null,
  focusProfile: null,
  firstWinTitle: null,
  dailyEnergy: null,
  lastEnergyRewardDate: null,
  routineCustomizations: {},
  completedRoutineCount: 0,
  bondXp: 0,
  warmUpRewardLog: null,
  dailyGoalsProgress: null,
  hasSeenHomeGuide: false,
  hapticsEnabled: true,
  reduceMotionOverride: false,
  dailyReminderEnabled: false,
  dailyReminderTime: '09:00',
  trialReminderEnabled: true,
  trialStartedAt: null,
  lastActiveDate: null,
  welcomeBackDaysAway: 0,
  welcomeBackDismissedDate: null,
};

export const useCompanionStore = create<CompanionStore>()(
  persist(
    (set, get) => ({
      ...initialPersistedState,
      hasHydrated: false,

      setHasHydrated: (hydrated) => set({ hasHydrated: hydrated }),

      completeOnboarding: () =>
        set({ hasCompletedOnboarding: true, onboardingEntry: 'welcome' }),

      reopenQuiz: () =>
        set({ hasCompletedOnboarding: false, onboardingEntry: 'quiz' }),

      setMascot: (mascotId, mascotName) =>
        set((state) => {
          const trimmedName = mascotName?.trim();
          const shouldUseDefault =
            state.mascotName.trim().length === 0 ||
            KNOWN_DEFAULT_NAMES.has(state.mascotName.trim());
          const nextName =
            trimmedName && trimmedName.length > 0
              ? trimmedName
              : shouldUseDefault
                ? DEFAULT_MASCOT_NAMES[mascotId]
                : state.mascotName;

          return {
            mascotId,
            mascotName: nextName,
          };
        }),

      setMascotName: (mascotName) =>
        set((state) => {
          const trimmed = mascotName.trim();
          return {
            mascotName: trimmed.length > 0 ? trimmed : DEFAULT_MASCOT_NAMES[state.mascotId],
          };
        }),

      setPrimaryFriction: (primaryFriction) => set({ primaryFriction }),

      setEnergyLevel: (energyLevel) => set({ energyLevel }),

      setDailyGoal: (dailyGoal) =>
        set({ dailyGoal: Math.max(1, Math.min(5, Math.round(dailyGoal))) }),

      setSelectedSoundscape: (selectedSoundscape) => set({ selectedSoundscape }),

      setAuthUser: (authUser) => set({ authUser }),

      setOnboardingEntry: (onboardingEntry) => set({ onboardingEntry }),

      setDefaultFocusMinutes: (defaultFocusMinutes) => set({ defaultFocusMinutes }),

      setHapticsEnabled: (hapticsEnabled) => set({ hapticsEnabled }),

      setReduceMotionOverride: (reduceMotionOverride) => set({ reduceMotionOverride }),

      setDailyReminderEnabled: (dailyReminderEnabled) => set({ dailyReminderEnabled }),

      setDailyReminderTime: (dailyReminderTime) => set({ dailyReminderTime }),

      setTrialReminderEnabled: (trialReminderEnabled) => set({ trialReminderEnabled }),

      setTrialStartedAt: (trialStartedAt) => set({ trialStartedAt }),

      markTrialStartedIfUnset: () => {
        const existing = get().trialStartedAt;
        if (existing) return existing;
        const nowIso = new Date().toISOString();
        set({ trialStartedAt: nowIso });
        return nowIso;
      },

      // Idempotent daily visit tracker: preserves welcomeBackDaysAway across same-day re-renders.
      recordDailyVisit: () => {
        const today = getLocalDateKey();
        const { lastActiveDate } = get();
        if (lastActiveDate === today) {
          return;
        }
        if (!lastActiveDate) {
          set({ lastActiveDate: today, welcomeBackDaysAway: 0 });
          return;
        }

        const todayMs = parseUtcDayMs(today);
        const lastMs = parseUtcDayMs(lastActiveDate);
        const daysElapsed =
          todayMs !== null && lastMs !== null
            ? Math.max(0, Math.round((todayMs - lastMs) / 86_400_000))
            : 0;

        set({
          lastActiveDate: today,
          welcomeBackDaysAway: daysElapsed >= 3 ? daysElapsed : 0,
        });
      },

      dismissWelcomeBack: () =>
        set({
          welcomeBackDismissedDate: getLocalDateKey(),
          welcomeBackDaysAway: 0,
        }),

      saveQuizBlueprint: (quizAnswers, focusArchetype) =>
        set({ quizAnswers, focusArchetype }),

      applyBlueprintDefaults: (archetype) =>
        set({
          defaultFocusMinutes: archetype.recommendedMinutes,
          energyLevel: archetype.recommendedEnergy,
          selectedSoundscape: archetype.recommendedSoundscape,
        }),

      setFocusProfile: (focusProfile) =>
        set((state) => {
          const insights = getFocusProfileInsights(focusProfile, state.mascotName);
          return {
            focusProfile,
            defaultFocusMinutes: insights.recommendedFocusWindow,
            energyLevel: insights.recommendedEnergy,
          };
        }),

      setFocusProfileCommittedAt: (committedAtIso) =>
        set((state) => {
          const baseProfile =
            state.focusProfile ??
            createFocusProfile({
              primaryFriction: 'starting',
              heavinessScore: 3,
              peakWindow: 'unpredictable',
              dailyGoalMinutes: 5,
            });
          return {
            focusProfile: {
              ...baseProfile,
              committedAt: committedAtIso,
            },
          };
        }),

      setFirstWinTitle: (firstWinTitle) =>
        set({ firstWinTitle: firstWinTitle ? firstWinTitle.trim() || null : null }),

      // Awards +2 Acorns and +10 Bond XP at most once per local calendar day, plus marks checkedIn goal.
      setDailyEnergy: (level) => {
        const todayKey = getLocalDateKey();
        const current = get();
        const alreadyRewardedToday = current.lastEnergyRewardDate === todayKey;
        const awardedAcorns = alreadyRewardedToday ? 0 : 2;
        const awardedBondXp = alreadyRewardedToday ? 0 : 10;
        const mappedEnergy: EnergyLevel =
          level === 'foggy' ? 'low' : level === 'wired' ? 'high' : 'medium';

        const baseGoals: DailyGoalsProgress =
          current.dailyGoalsProgress?.date === todayKey
            ? current.dailyGoalsProgress
            : {
                date: todayKey,
                checkedIn: false,
                warmedUpOrRoutine: false,
                focused: false,
                bonusClaimed: false,
              };
        const updatedGoals: DailyGoalsProgress = { ...baseGoals, checkedIn: true };
        const shouldGrantHarmony =
          !updatedGoals.bonusClaimed &&
          updatedGoals.checkedIn &&
          updatedGoals.warmedUpOrRoutine &&
          updatedGoals.focused;
        if (shouldGrantHarmony) {
          updatedGoals.bonusClaimed = true;
        }

        const harmonyAcorns = shouldGrantHarmony ? 10 : 0;
        const harmonyXp = shouldGrantHarmony ? 15 : 0;

        set((state) => ({
          dailyEnergy: { date: todayKey, level },
          energyLevel: mappedEnergy,
          lastEnergyRewardDate: alreadyRewardedToday
            ? state.lastEnergyRewardDate
            : todayKey,
          dailyGoalsProgress: updatedGoals,
          acorns: state.acorns + awardedAcorns + harmonyAcorns,
          bondXp: state.bondXp + awardedBondXp + harmonyXp,
        }));

        return {
          awardedAcorns,
          awardedBondXp,
          harmonyBonusAwarded: shouldGrantHarmony,
        };
      },

      updateRoutineStepCustomization: (routineId, customization) =>
        set((state) => ({
          routineCustomizations: {
            ...state.routineCustomizations,
            [routineId]: {
              ...state.routineCustomizations[routineId],
              ...customization,
            },
          },
        })),

      recordRoutineCompletion: (params) => {
        const safeMinutes = Math.max(0, Math.floor(params?.focusedMinutes ?? 0));
        const safeBonus = Math.max(0, Math.round(params?.bonusAcorns ?? 0));
        set((state) => ({
          completedRoutineCount: state.completedRoutineCount + 1,
          totalFocusedMinutes: state.totalFocusedMinutes + safeMinutes,
          acorns: state.acorns + safeBonus,
        }));
      },

      addBondXp: (amount) => {
        const safeAmount = Math.max(0, Math.round(amount));
        if (safeAmount === 0) return;
        set((state) => ({ bondXp: state.bondXp + safeAmount }));
      },

      // Caps Warm-Up rewards at 2 grants per local day (+5 Acorns & +10 Bond XP each) while still marking the daily goal.
      recordWarmUpCompletion: () => {
        const todayKey = getLocalDateKey();
        const current = get();
        const todayCount =
          current.warmUpRewardLog?.date === todayKey ? current.warmUpRewardLog.count : 0;
        const dailyCapReached = todayCount >= 2;
        const awardedAcorns = dailyCapReached ? 0 : 5;
        const awardedBondXp = dailyCapReached ? 0 : 10;

        const baseGoals: DailyGoalsProgress =
          current.dailyGoalsProgress?.date === todayKey
            ? current.dailyGoalsProgress
            : {
                date: todayKey,
                checkedIn: false,
                warmedUpOrRoutine: false,
                focused: false,
                bonusClaimed: false,
              };
        const updatedGoals: DailyGoalsProgress = {
          ...baseGoals,
          warmedUpOrRoutine: true,
        };
        const shouldGrantHarmony =
          !updatedGoals.bonusClaimed &&
          updatedGoals.checkedIn &&
          updatedGoals.warmedUpOrRoutine &&
          updatedGoals.focused;
        if (shouldGrantHarmony) {
          updatedGoals.bonusClaimed = true;
        }

        const harmonyAcorns = shouldGrantHarmony ? 10 : 0;
        const harmonyXp = shouldGrantHarmony ? 15 : 0;

        set((state) => ({
          warmUpRewardLog: dailyCapReached
            ? { date: todayKey, count: todayCount }
            : { date: todayKey, count: todayCount + 1 },
          dailyGoalsProgress: updatedGoals,
          acorns: state.acorns + awardedAcorns + harmonyAcorns,
          bondXp: state.bondXp + awardedBondXp + harmonyXp,
        }));

        return {
          awardedAcorns,
          awardedBondXp,
          harmonyBonusAwarded: shouldGrantHarmony,
          dailyCapReached,
        };
      },

      markDailyGoal: (key) => {
        const todayKey = getLocalDateKey();
        const current = get();
        const baseGoals: DailyGoalsProgress =
          current.dailyGoalsProgress?.date === todayKey
            ? current.dailyGoalsProgress
            : {
                date: todayKey,
                checkedIn: false,
                warmedUpOrRoutine: false,
                focused: false,
                bonusClaimed: false,
              };

        const updatedGoals: DailyGoalsProgress = {
          ...baseGoals,
          [key]: true,
        };

        const shouldGrantHarmony =
          !updatedGoals.bonusClaimed &&
          updatedGoals.checkedIn &&
          updatedGoals.warmedUpOrRoutine &&
          updatedGoals.focused;
        if (shouldGrantHarmony) {
          updatedGoals.bonusClaimed = true;
        }

        set((state) => ({
          dailyGoalsProgress: updatedGoals,
          acorns: state.acorns + (shouldGrantHarmony ? 10 : 0),
          bondXp: state.bondXp + (shouldGrantHarmony ? 15 : 0),
        }));

        return { harmonyBonusAwarded: shouldGrantHarmony };
      },

      setHasSeenHomeGuide: (hasSeenHomeGuide) => set({ hasSeenHomeGuide }),

      // Tiered focus rewards: 1 acorn for 1-9 min, 2 for 10-20 min, 3 for 21+ min.
      recordFocusProgress: (focusedMinutes, bonusAcorns = 0) => {
        const safeMinutes = Math.max(0, Math.floor(focusedMinutes));
        const safeBonus = Math.max(0, Math.round(bonusAcorns));
        const earnedAcorns = calculateSessionAcorns(safeMinutes) + safeBonus;

        if (safeMinutes === 0 && earnedAcorns === 0) {
          return 0;
        }

        set((state) => ({
          totalFocusedMinutes: state.totalFocusedMinutes + safeMinutes,
          acorns: state.acorns + earnedAcorns,
        }));

        return earnedAcorns;
      },

      addAcorns: (amount) => {
        const safeAmount = Math.max(0, Math.round(amount));
        if (safeAmount === 0) return;
        set((state) => ({ acorns: state.acorns + safeAmount }));
      },

      unlockRoomItem: (itemId, cost) => {
        const safeCost = Math.max(0, Math.round(cost));
        const { acorns, unlockedRoomItems } = get();
        if (unlockedRoomItems.includes(itemId)) {
          return true;
        }
        if (acorns < safeCost) {
          return false;
        }

        set((state) => ({
          acorns: state.acorns - safeCost,
          unlockedRoomItems: [...state.unlockedRoomItems, itemId],
          equippedRoomItems: state.equippedRoomItems.includes(itemId)
            ? state.equippedRoomItems
            : [...state.equippedRoomItems, itemId],
        }));
        return true;
      },

      toggleEquipRoomItem: (itemId) =>
        set((state) => {
          if (!state.unlockedRoomItems.includes(itemId)) {
            return state;
          }
          const isEquipped = state.equippedRoomItems.includes(itemId);
          return {
            equippedRoomItems: isEquipped
              ? state.equippedRoomItems.filter((id) => id !== itemId)
              : [...state.equippedRoomItems, itemId],
          };
        }),

      resetCompanionState: () =>
        set({
          ...initialPersistedState,
          hasHydrated: true,
        }),

      resetAllState: () =>
        set({
          ...initialPersistedState,
          unlockedRoomItems: [...STARTER_ROOM_ITEMS],
          equippedRoomItems: [STARTER_ROOM_ITEMS[0]],
          hasHydrated: true,
        }),
    }),
    {
      name: 'tadstep-companion-store',
      version: 10,
      storage: createJSONStorage(() => companionStorage),
      migrate: (persistedState): CompanionPersistedState => {
        const previous = (persistedState ?? {}) as Partial<CompanionPersistedState> & {
          authUser?: {
            id?: string;
            email?: string;
            fullName?: string;
            isGuest?: boolean;
          } | null;
        };
        const trimmedFullName =
          typeof previous.authUser?.fullName === 'string'
            ? previous.authUser.fullName.trim()
            : '';
        const normalizedAuthUser =
          previous.authUser &&
          !previous.authUser.isGuest &&
          typeof previous.authUser.id === 'string' &&
          previous.authUser.id !== 'local' &&
          typeof previous.authUser.email === 'string' &&
          previous.authUser.email.trim().length > 0
            ? {
                id: previous.authUser.id,
                email: previous.authUser.email.trim(),
                ...(trimmedFullName ? { fullName: trimmedFullName } : {}),
              }
            : null;
        const resolvedMascotId: MascotId = previous.mascotId ?? 'squirrel';
        const rawMascotName = previous.mascotName?.trim() ?? '';
        const migratedMascotName =
          resolvedMascotId === 'squirrel' && (rawMascotName === '' || rawMascotName === 'Jack')
            ? 'Hazel'
            : rawMascotName || DEFAULT_MASCOT_NAMES[resolvedMascotId];

        return {
          ...initialPersistedState,
          ...previous,
          mascotId: resolvedMascotId,
          mascotName: migratedMascotName,
          energyLevel: previous.energyLevel ?? 'medium',
          dailyGoal: previous.dailyGoal ?? 3,
          selectedSoundscape: previous.selectedSoundscape ?? 'none',
          authUser: normalizedAuthUser,
          onboardingEntry: previous.onboardingEntry ?? 'welcome',
          defaultFocusMinutes: previous.defaultFocusMinutes ?? 5,
          quizAnswers: previous.quizAnswers ?? null,
          focusArchetype: previous.focusArchetype ?? null,
          focusProfile: previous.focusProfile ?? null,
          firstWinTitle:
            typeof previous.firstWinTitle === 'string' &&
            previous.firstWinTitle.trim().length > 0
              ? previous.firstWinTitle.trim()
              : null,
          dailyEnergy:
            previous.dailyEnergy &&
            typeof previous.dailyEnergy.date === 'string' &&
            (previous.dailyEnergy.level === 'foggy' ||
              previous.dailyEnergy.level === 'steady' ||
              previous.dailyEnergy.level === 'wired')
              ? previous.dailyEnergy
              : null,
          lastEnergyRewardDate:
            typeof previous.lastEnergyRewardDate === 'string'
              ? previous.lastEnergyRewardDate
              : null,
          routineCustomizations:
            previous.routineCustomizations &&
            typeof previous.routineCustomizations === 'object'
              ? previous.routineCustomizations
              : {},
          completedRoutineCount:
            typeof previous.completedRoutineCount === 'number' &&
            Number.isFinite(previous.completedRoutineCount)
              ? Math.max(0, Math.floor(previous.completedRoutineCount))
              : 0,
          bondXp:
            typeof previous.bondXp === 'number' && Number.isFinite(previous.bondXp)
              ? Math.max(0, Math.floor(previous.bondXp))
              : 0,
          warmUpRewardLog:
            previous.warmUpRewardLog &&
            typeof previous.warmUpRewardLog.date === 'string' &&
            typeof previous.warmUpRewardLog.count === 'number'
              ? {
                  date: previous.warmUpRewardLog.date,
                  count: Math.max(0, Math.floor(previous.warmUpRewardLog.count)),
                }
              : null,
          dailyGoalsProgress:
            previous.dailyGoalsProgress &&
            typeof previous.dailyGoalsProgress.date === 'string'
              ? {
                  date: previous.dailyGoalsProgress.date,
                  checkedIn: Boolean(previous.dailyGoalsProgress.checkedIn),
                  warmedUpOrRoutine: Boolean(
                    previous.dailyGoalsProgress.warmedUpOrRoutine
                  ),
                  focused: Boolean(previous.dailyGoalsProgress.focused),
                  bonusClaimed: Boolean(previous.dailyGoalsProgress.bonusClaimed),
                }
              : null,
          hasSeenHomeGuide:
            typeof previous.hasSeenHomeGuide === 'boolean'
              ? previous.hasSeenHomeGuide
              : false,
          hapticsEnabled: previous.hapticsEnabled ?? true,
          reduceMotionOverride: previous.reduceMotionOverride ?? false,
          dailyReminderEnabled: previous.dailyReminderEnabled ?? false,
          dailyReminderTime: previous.dailyReminderTime ?? '09:00',
          trialReminderEnabled: previous.trialReminderEnabled ?? true,
          trialStartedAt: previous.trialStartedAt ?? null,
          lastActiveDate: previous.lastActiveDate ?? null,
          welcomeBackDaysAway:
            typeof previous.welcomeBackDaysAway === 'number'
              ? previous.welcomeBackDaysAway
              : 0,
          welcomeBackDismissedDate: previous.welcomeBackDismissedDate ?? null,
        };
      },
      partialize: (state): CompanionPersistedState => ({
        hasCompletedOnboarding: state.hasCompletedOnboarding,
        mascotId: state.mascotId,
        mascotName: state.mascotName,
        primaryFriction: state.primaryFriction,
        acorns: state.acorns,
        totalFocusedMinutes: state.totalFocusedMinutes,
        unlockedRoomItems: state.unlockedRoomItems,
        equippedRoomItems: state.equippedRoomItems,
        energyLevel: state.energyLevel,
        dailyGoal: state.dailyGoal,
        selectedSoundscape: state.selectedSoundscape,
        authUser: state.authUser,
        onboardingEntry: state.onboardingEntry,
        defaultFocusMinutes: state.defaultFocusMinutes,
        quizAnswers: state.quizAnswers,
        focusArchetype: state.focusArchetype,
        focusProfile: state.focusProfile,
        firstWinTitle: state.firstWinTitle,
        dailyEnergy: state.dailyEnergy,
        lastEnergyRewardDate: state.lastEnergyRewardDate,
        routineCustomizations: state.routineCustomizations,
        completedRoutineCount: state.completedRoutineCount,
        bondXp: state.bondXp,
        warmUpRewardLog: state.warmUpRewardLog,
        dailyGoalsProgress: state.dailyGoalsProgress,
        hasSeenHomeGuide: state.hasSeenHomeGuide,
        hapticsEnabled: state.hapticsEnabled,
        reduceMotionOverride: state.reduceMotionOverride,
        dailyReminderEnabled: state.dailyReminderEnabled,
        dailyReminderTime: state.dailyReminderTime,
        trialReminderEnabled: state.trialReminderEnabled,
        trialStartedAt: state.trialStartedAt,
        lastActiveDate: state.lastActiveDate,
        welcomeBackDaysAway: state.welcomeBackDaysAway,
        welcomeBackDismissedDate: state.welcomeBackDismissedDate,
      }),
      onRehydrateStorage: () => (rehydratedState, error) => {
        if (error) {
          console.warn('Failed to rehydrate companion store, continuing with defaults.', error);
        }
        if (rehydratedState) {
          rehydratedState.setHasHydrated(true);
          return;
        }
        queueMicrotask(() => {
          useCompanionStore.setState({ hasHydrated: true });
        });
      },
    }
  )
);
