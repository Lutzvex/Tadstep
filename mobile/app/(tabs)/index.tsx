import { useFocusEffect, useIsFocused, useRouter } from 'expo-router';
import {
  Check,
  ChevronRight,
  Heart,
  ListTree,
  Lock,
  Play,
  Shuffle,
  Sparkles,
  X,
} from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AcornIcon } from '@/components/AcornIcon';
import { HomeCoachMarks } from '@/components/HomeCoachMarks';
import { MascotStage, type MascotMood } from '@/components/MascotStage';
import { TadstepLogo } from '@/components/TadstepLogo';
import { TactileLottie } from '../../components/TactileLottie';
import {
  getRoutineSummary,
  ROUTINE_PLAYLISTS,
  type RoutinePlaylist,
} from '@/constants/routines';
import {
  getWeeklyFocusSummary,
  initDatabase,
  type WeeklyFocusSummary,
} from '@/db/schema';
import { listTasks, type TaskRecord } from '@/db/tasks';
import {
  PRO_PAYWALL_UNAVAILABLE_MESSAGE,
  presentProPaywall,
  useProStatus,
} from '@/services/purchases';
import { syncDeskBuddyWidget } from '@/services/widgetSync';
import {
  type DailyEnergyLevel,
  type EnergyLevel,
  getLocalDateKey,
  useCompanionStore,
} from '@/store/useCompanionStore';
import { colors, layout, radii, shadows, spacing, typography } from '@/theme/tokens';
import { getBondProgress } from '@/utils/companionBond';
import {
  triggerLightHaptic,
  triggerSelectionHaptic,
  triggerSuccessHaptic,
} from '@/utils/haptics';
import { useEffectiveReducedMotion } from '@/utils/motion';

type FocusDuration = 2 | 5 | 15 | 25;

const DURATION_OPTIONS: readonly FocusDuration[] = [2, 5, 15, 25];

const DAILY_ENERGY_OPTIONS: readonly {
  id: DailyEnergyLevel;
  label: string;
  suggestedMinutes: FocusDuration;
  companionLine: string;
}[] = [
  {
    id: 'foggy',
    label: 'Foggy',
    suggestedMinutes: 2,
    companionLine: "Totally okay. Let's try a gentle 2-minute tiny start.",
  },
  {
    id: 'steady',
    label: 'Steady',
    suggestedMinutes: 15,
    companionLine: 'Nice rhythm. A 15-minute focus block or quick routine fits well.',
  },
  {
    id: 'wired',
    label: 'Wired',
    suggestedMinutes: 25,
    companionLine: 'Great spark. Channel it into a 25-minute deep dive before it scatters.',
  },
];

const QUICK_WIN_BY_ENERGY: Record<EnergyLevel, string> = {
  low: 'Drink a glass of water',
  medium: 'Clear 3 things off desk',
  high: 'Open the doc only',
};

const QUICK_WIN_FALLBACKS: readonly string[] = [
  'Drink a glass of water',
  'Clear 3 things off desk',
  'Open the doc only',
  'Stretch shoulders for 30s',
  'Put 2 cups in the sink',
];

const PETTING_LINES: readonly string[] = [
  'No rush at all. Sitting down together is already a win.',
  'You do not have to finish it. Just start for two minutes.',
  'Small steps count the same as big ones.',
  'Starting is the loudest part. I will sit right here with you.',
  'Half a task done beats waiting for the perfect mood.',
  'One tiny step right now is plenty for today.',
];

export default function FocusTabScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isFocused = useIsFocused();
  const reducedMotion = useEffectiveReducedMotion();
  const { isPro: isProEntitlement, refresh: refreshProStatus } = useProStatus();

  const hasCompletedOnboarding = useCompanionStore((state) => state.hasCompletedOnboarding);
  const mascotId = useCompanionStore((state) => state.mascotId);
  const mascotName = useCompanionStore((state) => state.mascotName);
  const acorns = useCompanionStore((state) => state.acorns);
  const bondXp = useCompanionStore((state) => state.bondXp);
  const totalFocusedMinutes = useCompanionStore((state) => state.totalFocusedMinutes);
  const energyLevel = useCompanionStore((state) => state.energyLevel);
  const dailyEnergy = useCompanionStore((state) => state.dailyEnergy);
  const dailyGoalsProgress = useCompanionStore((state) => state.dailyGoalsProgress);
  const hasSeenHomeGuide = useCompanionStore((state) => state.hasSeenHomeGuide);
  const routineCustomizations = useCompanionStore((state) => state.routineCustomizations);
  const defaultFocusMinutes = useCompanionStore((state) => state.defaultFocusMinutes);
  const welcomeBackDaysAway = useCompanionStore((state) => state.welcomeBackDaysAway);
  const welcomeBackDismissedDate = useCompanionStore(
    (state) => state.welcomeBackDismissedDate
  );
  const setDailyEnergy = useCompanionStore((state) => state.setDailyEnergy);
  const setHasSeenHomeGuide = useCompanionStore((state) => state.setHasSeenHomeGuide);
  const recordDailyVisit = useCompanionStore((state) => state.recordDailyVisit);
  const dismissWelcomeBack = useCompanionStore((state) => state.dismissWelcomeBack);

  const todayKey = getLocalDateKey();
  const checkedEnergyToday =
    dailyEnergy && dailyEnergy.date === todayKey ? dailyEnergy.level : null;
  const activeEnergyConfig = checkedEnergyToday
    ? DAILY_ENERGY_OPTIONS.find((item) => item.id === checkedEnergyToday) ?? null
    : null;

  const [taskInput, setTaskInput] = useState('');
  const [inputFocused, setInputFocused] = useState(false);
  const [selectedDuration, setSelectedDuration] = useState<FocusDuration>(
    () => activeEnergyConfig?.suggestedMinutes ?? defaultFocusMinutes
  );
  const [energyExpanded, setEnergyExpanded] = useState(false);
  const [energyRewardNotice, setEnergyRewardNotice] = useState<string | null>(null);
  const [routineNotice, setRoutineNotice] = useState<string | null>(null);
  const [routineBusy, setRoutineBusy] = useState(false);
  const [unlockedProLocally, setUnlockedProLocally] = useState(false);
  const [transientMood, setTransientMood] = useState<'petted' | null>(null);
  const [petBubbleText, setPetBubbleText] = useState<string | null>(null);
  const [weeklySummary, setWeeklySummary] = useState<WeeklyFocusSummary | null>(null);
  const [pendingTasks, setPendingTasks] = useState<TaskRecord[]>([]);
  const [pickerNotice, setPickerNotice] = useState<string | null>(null);
  const [emptyNudge, setEmptyNudge] = useState<string | null>(null);
  const [coachMarksReady, setCoachMarksReady] = useState(false);
  const [acornCelebrateKey, setAcornCelebrateKey] = useState<number | null>(null);

  const petLineIndexRef = useRef(0);
  const quickWinIndexRef = useRef(0);
  const bubbleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rewardTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevCompletedGoalsRef = useRef<number | null>(null);

  const isPro = isProEntitlement || unlockedProLocally;
  const horizontalPadding =
    width >= layout.tabletBreakpoint ? layout.tabletGutter : layout.screenGutter;
  const mascotSize = width >= layout.tabletBreakpoint ? 'lg' : 'md';
  const showWordmark = width >= 410;
  const suggestedQuickWin = QUICK_WIN_BY_ENERGY[energyLevel];

  const baseMood: MascotMood =
    checkedEnergyToday === 'foggy' || energyLevel === 'low' ? 'low_energy' : 'idle';
  const mascotMood: MascotMood = transientMood ?? baseMood;

  const refreshHomeStats = useCallback(async () => {
    try {
      await initDatabase();
      const [summary, taskResult] = await Promise.all([
        getWeeklyFocusSummary(),
        listTasks({ runRollover: true }),
      ]);
      setWeeklySummary(summary);
      setPendingTasks(taskResult.tasks.filter((item) => item.status === 'pending'));
      void syncDeskBuddyWidget();
    } catch {
      // Keep current counts if SQLite is briefly unavailable.
    }
  }, []);

  useEffect(() => {
    recordDailyVisit();
  }, [recordDailyVisit]);

  useEffect(() => {
    return () => {
      if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
      if (rewardTimerRef.current) clearTimeout(rewardTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!checkedEnergyToday) {
      setSelectedDuration(defaultFocusMinutes);
    }
  }, [checkedEnergyToday, defaultFocusMinutes]);

  // Re-sync daily goal count on mount and after focus progress so SQLite totals stay current.
  useEffect(() => {
    if (!hasCompletedOnboarding) return;
    refreshHomeStats();
  }, [hasCompletedOnboarding, refreshHomeStats, totalFocusedMinutes]);

  useFocusEffect(
    useCallback(() => {
      refreshHomeStats();
    }, [refreshHomeStats])
  );

  // Return to base mood automatically when Reduced Motion prevents onAnimationFinish from firing.
  useEffect(() => {
    if (!transientMood || !reducedMotion) return;
    const timeout = setTimeout(() => setTransientMood(null), 1400);
    return () => clearTimeout(timeout);
  }, [reducedMotion, transientMood]);

  const triggerAcornCelebrate = useCallback(() => {
    setAcornCelebrateKey(Date.now());
  }, []);

  useEffect(() => {
    if (acornCelebrateKey === null) return;
    const timeout = setTimeout(() => {
      setAcornCelebrateKey((current) =>
        current === acornCelebrateKey ? null : current
      );
    }, 1600);
    return () => clearTimeout(timeout);
  }, [acornCelebrateKey]);

  const handleSelectDailyEnergy = (level: DailyEnergyLevel) => {
    triggerLightHaptic();
    const { awardedAcorns, awardedBondXp, harmonyBonusAwarded } = setDailyEnergy(level);
    const chosen = DAILY_ENERGY_OPTIONS.find((item) => item.id === level);

    if (chosen) {
      setSelectedDuration(chosen.suggestedMinutes);
    }

    setEnergyExpanded(false);
    setTransientMood(level === 'foggy' ? null : 'petted');
    setPickerNotice(null);
    setEmptyNudge(null);

    if (harmonyBonusAwarded) {
      prevCompletedGoalsRef.current = 3;
      triggerAcornCelebrate();
      setEnergyRewardNotice(
        '3/3 Tiny Goals complete! Daily Harmony Bonus: +10 Acorns · +15 Bond XP.'
      );
      if (rewardTimerRef.current) clearTimeout(rewardTimerRef.current);
      rewardTimerRef.current = setTimeout(() => {
        setEnergyRewardNotice(null);
      }, 4200);
      return;
    }

    if (awardedAcorns > 0) {
      triggerAcornCelebrate();
      setEnergyRewardNotice(
        `+${awardedAcorns} Acorns · +${awardedBondXp} Bond XP for checking in today.`
      );
      if (rewardTimerRef.current) clearTimeout(rewardTimerRef.current);
      rewardTimerRef.current = setTimeout(() => {
        setEnergyRewardNotice(null);
      }, 3600);
    }
  };

  const handleOpenWarmUp = () => {
    Keyboard.dismiss();
    triggerSelectionHaptic();
    router.push('/warm-up');
  };

  const handleOpenRoutine = async (routine: RoutinePlaylist) => {
    if (routineBusy) return;
    Keyboard.dismiss();
    setRoutineNotice(null);

    if (routine.isPro && !isPro) {
      triggerSelectionHaptic();
      setRoutineBusy(true);
      const outcome = await presentProPaywall();
      setRoutineBusy(false);

      if (outcome !== 'purchased' && outcome !== 'restored') {
        setRoutineNotice(
          outcome === 'cancelled'
            ? 'No rush. Morning Launch and Study Warm-Up are always free.'
            : PRO_PAYWALL_UNAVAILABLE_MESSAGE
        );
        return;
      }

      triggerSuccessHaptic();
      setUnlockedProLocally(true);
      refreshProStatus().catch(() => {});
    } else {
      triggerSelectionHaptic();
    }

    router.push({
      pathname: '/routine-runner',
      params: { routineId: routine.id },
    });
  };

  const handlePetMascot = () => {
    triggerLightHaptic();
    const line = PETTING_LINES[petLineIndexRef.current % PETTING_LINES.length];
    petLineIndexRef.current += 1;

    setTransientMood('petted');
    setPetBubbleText(line);

    if (bubbleTimerRef.current) {
      clearTimeout(bubbleTimerRef.current);
    }
    bubbleTimerRef.current = setTimeout(() => {
      setPetBubbleText(null);
    }, 4500);
  };

  const handleSelectDuration = (minutes: FocusDuration) => {
    triggerSelectionHaptic();
    setSelectedDuration(minutes);
    setTransientMood('petted');
    setEmptyNudge(null);
  };

  const handlePickQuickWin = (idea: string) => {
    triggerSelectionHaptic();
    setTaskInput(idea);
    setSelectedDuration(5);
    setEmptyNudge(null);
    setPickerNotice('2-minute quick win ready.');
    setTransientMood('petted');
  };

  const handlePickForMe = () => {
    Keyboard.dismiss();
    triggerLightHaptic();
    setEmptyNudge(null);

    const currentTrimmed = taskInput.trim().toLowerCase();
    const energyMatched = pendingTasks.filter(
      (item) =>
        item.energyLevel === energyLevel &&
        item.title.trim().toLowerCase() !== currentTrimmed
    );
    const otherPending = pendingTasks.filter(
      (item) => item.title.trim().toLowerCase() !== currentTrimmed
    );

    const chosenTask =
      energyMatched.length > 0
        ? energyMatched[Math.floor(Math.random() * energyMatched.length)]
        : otherPending.length > 0
          ? otherPending[Math.floor(Math.random() * otherPending.length)]
          : pendingTasks[0] ?? null;

    if (chosenTask) {
      setTaskInput(chosenTask.title);
      if (energyLevel === 'low') {
        setSelectedDuration(5);
      }
      setPickerNotice('Picked from your Tasks list.');
      setTransientMood('petted');
      return;
    }

    const fallbackWin =
      QUICK_WIN_FALLBACKS[quickWinIndexRef.current % QUICK_WIN_FALLBACKS.length];
    quickWinIndexRef.current += 1;
    setTaskInput(fallbackWin);
    setSelectedDuration(5);
    setPickerNotice('Picked a 2-minute quick win for you.');
    setTransientMood('petted');
  };

  const handleClearTask = () => {
    triggerSelectionHaptic();
    setTaskInput('');
    setEmptyNudge(null);
    setPickerNotice(null);
    setTransientMood(null);
  };

  const handleOpenRoom = () => {
    Keyboard.dismiss();
    triggerSelectionHaptic();
    router.navigate('/(tabs)/room');
  };

  const handleStartQuietReset = () => {
    Keyboard.dismiss();
    setEmptyNudge(null);
    dismissWelcomeBack();
    triggerSuccessHaptic();
    router.push({
      pathname: '/session',
      params: {
        task: 'Quiet 5m reset',
        duration: '5',
      },
    });
  };

  const handleDismissWelcomeBack = () => {
    triggerSelectionHaptic();
    dismissWelcomeBack();
  };

  const handleStartFocusing = () => {
    Keyboard.dismiss();
    const trimmed = taskInput.trim();

    if (!trimmed) {
      triggerLightHaptic();
      setPickerNotice(null);
      setEmptyNudge('No task typed yet. Tap a starter above or start a quiet reset.');
      setTransientMood('petted');
      return;
    }

    setEmptyNudge(null);
    triggerSuccessHaptic();
    router.push({
      pathname: '/session',
      params: {
        task: trimmed,
        duration: String(selectedDuration),
      },
    });
  };

  const handleBreakIntoSteps = () => {
    Keyboard.dismiss();
    const trimmed = taskInput.trim();

    if (!trimmed) {
      triggerLightHaptic();
      setPickerNotice(null);
      setEmptyNudge('Type one task above or tap Pick for me so I can shrink it down.');
      setTransientMood('petted');
      return;
    }

    setEmptyNudge(null);
    triggerSelectionHaptic();
    router.push({
      pathname: '/breakdown',
      params: {
        task: trimmed,
        duration: String(selectedDuration),
      },
    });
  };

  const promptCopy = activeEnergyConfig
    ? activeEnergyConfig.companionLine
    : energyLevel === 'low'
      ? `Low battery days count too. Five gentle minutes with ${mascotName} is plenty.`
      : energyLevel === 'high'
        ? `Steady momentum right now. Pick one thing beside ${mascotName}.`
        : `${mascotName} is at the desk whenever you are ready.`;

  const isQuickWinActive =
    taskInput.trim().toLowerCase() === suggestedQuickWin.toLowerCase();
  const showWelcomeBack =
    welcomeBackDaysAway >= 3 && welcomeBackDismissedDate !== todayKey;
  const shouldShowCoachMarks =
    hasCompletedOnboarding && !hasSeenHomeGuide && !showWelcomeBack;

  // Delay the one-time Quick Tour modal until Focus Home is focused and transitions finish.
  useEffect(() => {
    if (!isFocused || !shouldShowCoachMarks) {
      setCoachMarksReady(false);
      return;
    }

    const timer = setTimeout(() => {
      setCoachMarksReady(true);
    }, 350);

    return () => {
      clearTimeout(timer);
    };
  }, [isFocused, shouldShowCoachMarks]);

  const showEnergyCard = !checkedEnergyToday || energyExpanded;
  const bond = getBondProgress(bondXp);
  const todayGoals =
    dailyGoalsProgress?.date === todayKey
      ? dailyGoalsProgress
      : {
          date: todayKey,
          checkedIn: Boolean(checkedEnergyToday),
          warmedUpOrRoutine: false,
          focused: false,
          bonusClaimed: false,
        };
  const completedTinyGoals =
    Number(todayGoals.checkedIn) +
    Number(todayGoals.warmedUpOrRoutine) +
    Number(todayGoals.focused);

  useEffect(() => {
    if (
      prevCompletedGoalsRef.current !== null &&
      prevCompletedGoalsRef.current < 3 &&
      completedTinyGoals === 3
    ) {
      triggerAcornCelebrate();
    }
    prevCompletedGoalsRef.current = completedTinyGoals;
  }, [completedTinyGoals, triggerAcornCelebrate]);

  const showCoachMarks = shouldShowCoachMarks && coachMarksReady;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      {acornCelebrateKey !== null ? (
        <View pointerEvents="none" style={styles.acornCelebrateOverlay}>
          <TactileLottie
            key={acornCelebrateKey}
            preset="acorn-celebrate"
            size={168}
            hideWhenReducedMotion
            onFinish={() => setAcornCelebrateKey(null)}
          />
        </View>
      ) : null}
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[styles.headerBar, { paddingHorizontal: horizontalPadding }]}>
          <View style={styles.headerInner}>
            <View style={styles.brandGroup}>
              <TadstepLogo size={28} />
              {showWordmark ? (
                <Text style={styles.brandWordmark}>Tadstep</Text>
              ) : null}
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Companion bond level ${bond.level} with ${mascotName}. Open Cozy Room`}
              hitSlop={layout.hitSlop}
              onPress={handleOpenRoom}
              style={({ pressed }) => [
                styles.bondHeaderPill,
                pressed ? styles.pillPressed : null,
              ]}
            >
              <View style={styles.bondHeaderTopRow}>
                <Heart size={13} color={colors.sageCta} strokeWidth={2.2} />
                <Text
                  numberOfLines={1}
                  style={styles.bondHeaderText}
                  maxFontSizeMultiplier={1.2}
                >
                  Lv {bond.level} · {mascotName}
                </Text>
              </View>
              <View style={styles.bondMiniTrack}>
                <View
                  style={[
                    styles.bondMiniFill,
                    { width: `${Math.max(8, Math.round(bond.progressRatio * 100))}%` },
                  ]}
                />
              </View>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Open Cozy Room, ${acorns} acorns collected`}
              hitSlop={layout.hitSlop}
              onPress={handleOpenRoom}
              style={({ pressed }) => [
                styles.acornPill,
                pressed ? styles.pillPressed : null,
              ]}
            >
              <AcornIcon size={17} color={colors.terracotta} />
              <Text style={styles.acornCount} maxFontSizeMultiplier={1.2}>
                {acorns}
              </Text>
            </Pressable>
          </View>
        </View>

        <ScrollView
          style={styles.flex}
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          overScrollMode="never"
          contentContainerStyle={[
            styles.scrollContent,
            { paddingHorizontal: horizontalPadding },
          ]}
        >
          <View style={styles.contentColumn}>
            {showWelcomeBack ? (
              <View style={styles.welcomeBackCard}>
                <Text style={styles.welcomeBackTitle}>
                  Welcome back. Glad you&apos;re here, no catching up needed.
                </Text>
                <Text style={styles.welcomeBackBody}>
                  {mascotName} kept your spot warm at the desk. Start tiny whenever you feel
                  ready.
                </Text>
                <View style={styles.welcomeBackActions}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Start 5 minute reset"
                    onPress={handleStartQuietReset}
                    style={({ pressed }) => [
                      styles.welcomeBackPrimary,
                      pressed ? styles.primaryButtonPressed : null,
                    ]}
                  >
                    <Text style={styles.welcomeBackPrimaryText} maxFontSizeMultiplier={1.2}>
                      Start 5-min reset
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Dismiss welcome back card"
                    onPress={handleDismissWelcomeBack}
                    style={({ pressed }) => [
                      styles.welcomeBackDismiss,
                      pressed ? styles.pillPressed : null,
                    ]}
                  >
                    <Text style={styles.welcomeBackDismissText} maxFontSizeMultiplier={1.2}>
                      Dismiss
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : null}

            <View style={styles.heroBlock}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Pet ${mascotName}`}
                onPress={handlePetMascot}
                style={({ pressed }) => [pressed ? styles.mascotPressed : null]}
              >
                <MascotStage
                  mascotId={mascotId}
                  mood={mascotMood}
                  size={mascotSize}
                  onMoodAnimationComplete={() => setTransientMood(null)}
                />
              </Pressable>

              {petBubbleText ? (
                <View accessibilityLiveRegion="polite" style={styles.petSpeechBubble}>
                  <Text style={styles.petSpeechText}>{petBubbleText}</Text>
                </View>
              ) : (
                <Text style={styles.promptText} numberOfLines={3}>
                  {promptCopy}
                </Text>
              )}
            </View>

            <View style={styles.energyGroup}>
              {showEnergyCard ? (
                <View style={styles.energySection}>
                  <View style={styles.energyCheckInHeader}>
                    <Text style={styles.energyCheckInTitle}>
                      How is your energy right now?
                    </Text>
                    {!checkedEnergyToday ? (
                      <View style={styles.energyRewardChip}>
                        <AcornIcon size={13} color={colors.textOnTerracotta} />
                        <Text style={styles.energyRewardChipText} maxFontSizeMultiplier={1.15}>
                          +2
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  <View
                    accessibilityRole="radiogroup"
                    accessibilityLabel="Daily energy check-in"
                    style={styles.energyRow}
                  >
                    {DAILY_ENERGY_OPTIONS.map((option) => {
                      const isSelected = checkedEnergyToday === option.id;
                      return (
                        <Pressable
                          key={option.id}
                          accessibilityRole="radio"
                          accessibilityLabel={`${option.label} energy`}
                          accessibilityState={{ checked: isSelected }}
                          onPress={() => handleSelectDailyEnergy(option.id)}
                          style={({ pressed }) => [
                            styles.energyPill,
                            isSelected ? styles.energyPillActive : null,
                            pressed ? styles.pillPressed : null,
                          ]}
                        >
                          <Text
                            style={[
                              styles.energyPillText,
                              isSelected ? styles.energyPillTextActive : null,
                            ]}
                            maxFontSizeMultiplier={1.2}
                          >
                            {option.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Energy today is ${activeEnergyConfig?.label}. Tap to change`}
                  onPress={() => {
                    triggerSelectionHaptic();
                    setEnergyExpanded(true);
                  }}
                  style={({ pressed }) => [
                    styles.energySummaryPill,
                    pressed ? styles.pillPressed : null,
                  ]}
                >
                  <Text style={styles.energySummaryText} maxFontSizeMultiplier={1.2}>
                    Energy today: {activeEnergyConfig?.label} · Change
                  </Text>
                </Pressable>
              )}

              {energyRewardNotice ? (
                <Text accessibilityLiveRegion="polite" style={styles.energyRewardBanner}>
                  {energyRewardNotice}
                </Text>
              ) : null}
            </View>

            <View style={styles.focusComposerCard}>
              <View style={styles.inputSection}>
                <View
                  style={[
                    styles.inputShell,
                    inputFocused ? styles.inputShellFocused : null,
                  ]}
                >
                  <TextInput
                    accessibilityLabel="What is one thing you are avoiding right now"
                    value={taskInput}
                    onChangeText={(text) => {
                      setTaskInput(text);
                      if (emptyNudge) setEmptyNudge(null);
                      if (pickerNotice) setPickerNotice(null);
                    }}
                    onFocus={() => setInputFocused(true)}
                    onBlur={() => setInputFocused(false)}
                    onSubmitEditing={handleStartFocusing}
                    placeholder="What's one thing you're avoiding right now?"
                    placeholderTextColor={colors.textCocoa}
                    returnKeyType="done"
                    multiline={false}
                    maxLength={120}
                    style={styles.textInput}
                  />

                  {taskInput.length > 0 ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Clear task input"
                      hitSlop={layout.hitSlop}
                      onPress={handleClearTask}
                      style={({ pressed }) => [
                        styles.iconButton,
                        pressed ? styles.pillPressed : null,
                      ]}
                    >
                      <X size={18} color={colors.textCocoa} strokeWidth={1.75} />
                    </Pressable>
                  ) : null}
                </View>

                <View style={styles.quickIdeasRow}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Pick a task or quick win for me"
                    onPress={handlePickForMe}
                    style={({ pressed }) => [
                      styles.pickForMeChip,
                      pressed ? styles.pillPressed : null,
                    ]}
                  >
                    <Shuffle size={15} color={colors.sageCta} strokeWidth={2} />
                    <Text style={styles.pickForMeText} maxFontSizeMultiplier={1.2}>
                      Pick for me
                    </Text>
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Fill quick win: ${suggestedQuickWin}`}
                    accessibilityState={{ selected: isQuickWinActive }}
                    onPress={() => handlePickQuickWin(suggestedQuickWin)}
                    style={({ pressed }) => [
                      styles.ideaChip,
                      isQuickWinActive ? styles.ideaChipActive : null,
                      pressed ? styles.pillPressed : null,
                    ]}
                  >
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.ideaChipText,
                        isQuickWinActive ? styles.ideaChipTextActive : null,
                      ]}
                      maxFontSizeMultiplier={1.2}
                    >
                      {suggestedQuickWin}
                    </Text>
                  </Pressable>
                </View>

                {pickerNotice ? (
                  <Text style={styles.pickerNoticeText}>{pickerNotice}</Text>
                ) : null}

                {emptyNudge ? (
                  <View accessibilityLiveRegion="polite" style={styles.warmNudgeCard}>
                    <Text style={styles.warmNudgeText}>{emptyNudge}</Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Start a quiet 5 minute reset"
                      onPress={handleStartQuietReset}
                      style={({ pressed }) => [
                        styles.resetActionPill,
                        pressed ? styles.primaryButtonPressed : null,
                      ]}
                    >
                      <Text style={styles.resetActionText} maxFontSizeMultiplier={1.2}>
                        Start a quiet 5m reset
                      </Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>

              <View style={styles.durationSection}>
                <Text style={styles.inputLabel}>Focus window</Text>
                <View style={styles.durationRow}>
                  {DURATION_OPTIONS.map((minutes) => {
                    const isSelected = selectedDuration === minutes;
                    return (
                      <Pressable
                        key={minutes}
                        accessibilityRole="radio"
                        accessibilityLabel={`${minutes} minute focus session`}
                        accessibilityState={{ checked: isSelected }}
                        onPress={() => handleSelectDuration(minutes)}
                        style={({ pressed }) => [
                          styles.durationPill,
                          isSelected ? styles.durationPillSelected : null,
                          pressed ? styles.pillPressed : null,
                        ]}
                      >
                        <Text
                          style={[
                            styles.durationText,
                            isSelected ? styles.durationTextSelected : null,
                          ]}
                          maxFontSizeMultiplier={1.2}
                        >
                          {minutes}m
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.primaryActionsBlock}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Start focusing for ${selectedDuration} minutes`}
                  onPress={handleStartFocusing}
                  style={({ pressed }) => [
                    styles.primaryButton,
                    pressed ? styles.primaryButtonPressed : null,
                  ]}
                >
                  <Text style={typography.button} maxFontSizeMultiplier={1.2}>
                    Start {selectedDuration}m focus
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Break task into tiny steps"
                  onPress={handleBreakIntoSteps}
                  style={({ pressed }) => [
                    styles.secondaryLinkButton,
                    pressed ? styles.pillPressed : null,
                  ]}
                >
                  <ListTree size={16} color={colors.sageCta} strokeWidth={1.9} />
                  <Text style={styles.secondaryLinkText} maxFontSizeMultiplier={1.2}>
                    Break it into tiny steps
                  </Text>
                </Pressable>
              </View>
            </View>

            {completedTinyGoals === 3 ? (
              <View style={styles.tinyGoalsDoneRow}>
                <View style={styles.tinyGoalsDonePill}>
                  <Check size={14} color={colors.textOnSage} strokeWidth={2.4} />
                  <Text
                    style={styles.tinyGoalsDoneText}
                    numberOfLines={1}
                    maxFontSizeMultiplier={1.15}
                  >
                    3/3 · Daily Harmony Bonus claimed!
                  </Text>
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Open 1-Min Warm-Up"
                  hitSlop={layout.hitSlop}
                  onPress={handleOpenWarmUp}
                  style={({ pressed }) => [
                    styles.warmUpCompactPill,
                    pressed ? styles.warmUpPressed : null,
                  ]}
                >
                  <Sparkles size={14} color={colors.sageCta} strokeWidth={2} />
                  <Text style={styles.warmUpCompactText} maxFontSizeMultiplier={1.15}>
                    1-Min Warm-Up
                  </Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.tinyGoalsSection}>
                <View style={styles.tinyGoalsHeader}>
                  <View style={styles.tinyGoalsTitleGroup}>
                    <Text style={styles.sectionHeading}>Today&apos;s 3 Tiny Goals</Text>
                    <Text style={styles.tinyGoalsCount} maxFontSizeMultiplier={1.2}>
                      {completedTinyGoals}/3
                    </Text>
                  </View>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Start 1-Min Warm-Up"
                    hitSlop={layout.hitSlop}
                    onPress={handleOpenWarmUp}
                    style={({ pressed }) => [
                      styles.warmUpCompactPill,
                      pressed ? styles.warmUpPressed : null,
                    ]}
                  >
                    <Sparkles size={13} color={colors.sageCta} strokeWidth={2} />
                    <Text style={styles.warmUpCompactText} maxFontSizeMultiplier={1.15}>
                      1-Min Warm-Up
                    </Text>
                  </Pressable>
                </View>

                <View style={styles.tinyGoalsWell}>
                  {(
                    [
                      {
                        id: 'checkedIn',
                        label: 'Check in your energy',
                        done: todayGoals.checkedIn,
                      },
                      {
                        id: 'warmedUpOrRoutine',
                        label: 'Try a 1-min warm-up or routine',
                        done: todayGoals.warmedUpOrRoutine,
                      },
                      {
                        id: 'focused',
                        label: 'Finish 1 focus session',
                        done: todayGoals.focused,
                      },
                    ] as const
                  ).map((goal, index) =>
                    goal.id === 'warmedUpOrRoutine' && !goal.done ? (
                      <Pressable
                        key={goal.id}
                        accessibilityRole="button"
                        accessibilityLabel="Try a 1-min warm-up or routine"
                        hitSlop={layout.hitSlop}
                        onPress={handleOpenWarmUp}
                        style={({ pressed }) => [
                          styles.tinyGoalActionRow,
                          index > 0 ? styles.tinyGoalRowDivider : null,
                          pressed ? styles.warmUpPressed : null,
                        ]}
                      >
                        <View style={styles.tinyGoalDot} />
                        <Text numberOfLines={1} style={styles.tinyGoalLabel}>
                          {goal.label}
                        </Text>
                        <ChevronRight
                          size={16}
                          color={colors.sageCta}
                          strokeWidth={2}
                        />
                      </Pressable>
                    ) : (
                      <View
                        key={goal.id}
                        style={[
                          styles.tinyGoalRow,
                          index > 0 ? styles.tinyGoalRowDivider : null,
                        ]}
                      >
                        <View
                          style={[
                            styles.tinyGoalDot,
                            goal.done ? styles.tinyGoalDotDone : null,
                          ]}
                        >
                          {goal.done ? (
                            <Check size={12} color={colors.textOnSage} strokeWidth={2.5} />
                          ) : null}
                        </View>
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.tinyGoalLabel,
                            goal.done ? styles.tinyGoalLabelDone : null,
                          ]}
                        >
                          {goal.label}
                        </Text>
                      </View>
                    )
                  )}
                </View>
              </View>
            )}

            <View style={styles.routinesSection}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionHeading}>Guided Routines</Text>
                <Text style={typography.caption}>Step by step</Text>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                overScrollMode="never"
                contentContainerStyle={styles.routinesRail}
              >
                {ROUTINE_PLAYLISTS.map((routine) => {
                  const summary = getRoutineSummary(
                    routine,
                    routineCustomizations[routine.id]
                  );
                  const isLocked = routine.isPro && !isPro;

                  return (
                    <Pressable
                      key={routine.id}
                      accessibilityRole="button"
                      accessibilityLabel={
                        isLocked
                          ? `${routine.title}, Tadstep Pro routine, ${summary.stepCount} steps, ${summary.totalMinutes} minutes`
                          : `Open ${routine.title}, ${summary.stepCount} steps, ${summary.totalMinutes} minutes`
                      }
                      disabled={routineBusy}
                      onPress={() => {
                        void handleOpenRoutine(routine);
                      }}
                      style={({ pressed }) => [
                        styles.routineCard,
                        pressed ? styles.pillPressed : null,
                      ]}
                    >
                      <View style={styles.routineCardTop}>
                        <Text style={styles.routineMeta} maxFontSizeMultiplier={1.15}>
                          {summary.stepCount} steps · {summary.totalMinutes}m
                        </Text>
                        <View
                          style={[
                            styles.routineTierBadge,
                            isLocked ? styles.routineTierPro : styles.routineTierFree,
                          ]}
                        >
                          {isLocked ? (
                            <Lock
                              size={11}
                              color={colors.textOnTerracotta}
                              strokeWidth={2.2}
                            />
                          ) : null}
                          <Text
                            style={[
                              styles.routineTierText,
                              isLocked ? styles.routineTierTextPro : null,
                            ]}
                            maxFontSizeMultiplier={1.15}
                          >
                            {isLocked ? 'Pro' : 'Free'}
                          </Text>
                        </View>
                      </View>

                      <Text style={styles.routineCardTitle} numberOfLines={1}>
                        {routine.title}
                      </Text>
                      <Text style={styles.routineCardSub} numberOfLines={2}>
                        {routine.subtitle}
                      </Text>

                      <View style={styles.routineCardFooter}>
                        <Play size={13} color={colors.sageCta} strokeWidth={2.2} />
                        <Text style={styles.routineCardCta} maxFontSizeMultiplier={1.15}>
                          {isLocked ? 'Unlock with Pro' : 'Start routine'}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {routineNotice ? (
                <View accessibilityLiveRegion="polite" style={styles.warmNoticeInline}>
                  <Text style={styles.warmNudgeText}>{routineNotice}</Text>
                </View>
              ) : null}
            </View>

            <View style={styles.rhythmCard}>
              <View style={styles.rhythmHeaderRow}>
                <Text style={styles.rhythmTitle}>This Week&apos;s Rhythm</Text>
                {weeklySummary && weeklySummary.completedSessions > 0 ? (
                  <Text style={styles.rhythmMeta}>
                    {weeklySummary.totalMinutes}m · {weeklySummary.completedSessions}{' '}
                    {weeklySummary.completedSessions === 1 ? 'session' : 'sessions'}
                  </Text>
                ) : null}
              </View>

              {weeklySummary && weeklySummary.completedSessions > 0 ? (
                <Text style={styles.rhythmSubtitle}>
                  Showed up {weeklySummary.activeDays}{' '}
                  {weeklySummary.activeDays === 1 ? 'day' : 'days'} this week
                </Text>
              ) : (
                <Text style={styles.rhythmSubtitle}>
                  Your first 5-minute session starts this week&apos;s rhythm.
                </Text>
              )}

              <View
                accessible
                accessibilityLabel={
                  weeklySummary && weeklySummary.completedSessions > 0
                    ? `Showed up ${weeklySummary.activeDays} out of 7 days this week`
                    : 'Zero sessions logged this week so far'
                }
                style={styles.rhythmDotsRow}
              >
                {(
                  weeklySummary?.dayStates ?? [
                    { dateKey: 'd1', label: 'M', state: 'rest' as const, isToday: false },
                    { dateKey: 'd2', label: 'T', state: 'rest' as const, isToday: false },
                    { dateKey: 'd3', label: 'W', state: 'rest' as const, isToday: false },
                    { dateKey: 'd4', label: 'T', state: 'rest' as const, isToday: false },
                    { dateKey: 'd5', label: 'F', state: 'rest' as const, isToday: false },
                    { dateKey: 'd6', label: 'S', state: 'rest' as const, isToday: false },
                    { dateKey: 'd7', label: 'S', state: 'rest' as const, isToday: true },
                  ]
                ).map((day) => (
                  <View key={day.dateKey} style={styles.rhythmDayColumn}>
                    <View
                      style={[
                        styles.rhythmDot,
                        day.state === 'active'
                          ? styles.rhythmDotActive
                          : styles.rhythmDotRest,
                        day.isToday ? styles.rhythmDotTodayRing : null,
                      ]}
                    >
                      {day.state === 'active' ? (
                        <Check size={14} color={colors.textOnSage} strokeWidth={2.4} />
                      ) : null}
                    </View>
                    <Text
                      style={[
                        styles.rhythmDayLabel,
                        day.isToday ? styles.rhythmDayLabelToday : null,
                      ]}
                      maxFontSizeMultiplier={1.2}
                    >
                      {day.label}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <HomeCoachMarks
        visible={showCoachMarks}
        onDismiss={() => setHasSeenHomeGuide(true)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  acornCelebrateOverlay: {
    position: 'absolute',
    top: 72,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 20,
  },
  flex: {
    flex: 1,
  },
  headerBar: {
    paddingTop: spacing.xs,
    paddingBottom: spacing.xs,
    alignItems: 'center',
  },
  headerInner: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  brandWordmark: {
    ...typography.screenTitle,
    fontSize: 20,
    lineHeight: 24,
  },
  bondHeaderPill: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minWidth: 132,
  },
  bondHeaderTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  bondHeaderText: {
    ...typography.caption,
    fontSize: 13,
    lineHeight: 16,
    color: colors.textEspresso,
    fontVariant: ['tabular-nums'],
  },
  bondMiniTrack: {
    width: 96,
    height: 4,
    borderRadius: radii.pill,
    backgroundColor: colors.canvas,
    overflow: 'hidden',
  },
  bondMiniFill: {
    height: '100%',
    borderRadius: radii.pill,
    backgroundColor: colors.sageCta,
  },
  acornPill: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  acornCount: {
    ...typography.button,
    fontSize: 15,
    color: colors.textEspresso,
    fontVariant: ['tabular-nums'],
  },
  pillPressed: {
    opacity: 0.82,
  },
  mascotPressed: {
    opacity: 0.92,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
  },
  contentColumn: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    gap: spacing.lg,
  },
  sectionHeading: {
    ...typography.sectionTitle,
  },
  welcomeBackCard: {
    backgroundColor: colors.surfacePaper,
    borderColor: colors.sageAccent,
    borderWidth: 1.5,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    padding: spacing.base + 2,
    gap: spacing.sm,
  },
  welcomeBackTitle: {
    ...typography.sectionTitle,
  },
  welcomeBackBody: {
    ...typography.caption,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textCocoa,
  },
  welcomeBackActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: 2,
  },
  welcomeBackPrimary: {
    flex: 1,
    minHeight: 44,
    borderRadius: radii.pill,
    backgroundColor: colors.sageCta,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.base,
  },
  welcomeBackPrimaryText: {
    ...typography.button,
    fontSize: 14,
    color: colors.textOnSage,
  },
  welcomeBackDismiss: {
    minHeight: 44,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.base,
  },
  welcomeBackDismissText: {
    ...typography.caption,
    fontSize: 14,
    color: colors.textEspresso,
  },
  heroBlock: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  promptText: {
    ...typography.screenTitle,
    fontSize: 21,
    lineHeight: 27,
    textAlign: 'center',
    maxWidth: 320,
    paddingHorizontal: spacing.xs,
  },
  petSpeechBubble: {
    backgroundColor: colors.surfacePaper,
    borderColor: colors.sageAccent,
    borderWidth: 1.5,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    maxWidth: '94%',
  },
  petSpeechText: {
    ...typography.body,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textEspresso,
    textAlign: 'center',
  },
  energyGroup: {
    gap: spacing.sm,
  },
  energySection: {
    gap: spacing.sm + 2,
  },
  energyCheckInHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  energyCheckInTitle: {
    ...typography.cardTitle,
    fontSize: 15,
    lineHeight: 20,
    color: colors.textEspresso,
  },
  energyRewardChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.terracotta,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
  },
  energyRewardChipText: {
    ...typography.caption,
    fontSize: 12,
    color: colors.textOnTerracotta,
    fontVariant: ['tabular-nums'],
  },
  energyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
  },
  energyPill: {
    flex: 1,
    minHeight: layout.minTouchTarget,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  energyPillActive: {
    backgroundColor: colors.sageCta,
    borderColor: colors.sageCta,
  },
  energyPillText: {
    ...typography.button,
    fontSize: 14,
    color: colors.textEspresso,
  },
  energyPillTextActive: {
    color: colors.textOnSage,
  },
  energySummaryPill: {
    minHeight: 44,
    alignSelf: 'center',
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    paddingHorizontal: spacing.base,
    alignItems: 'center',
    justifyContent: 'center',
  },
  energySummaryText: {
    ...typography.caption,
    fontSize: 14,
    color: colors.textEspresso,
  },
  energyRewardBanner: {
    ...typography.caption,
    fontSize: 13,
    color: colors.sageCta,
    textAlign: 'center',
  },
  focusComposerCard: {
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.composer,
    borderCurve: 'continuous',
    padding: spacing.gutter,
    gap: spacing.base,
    boxShadow: shadows.elevated,
  },
  tinyGoalsSection: {
    gap: spacing.sm + 2,
  },
  tinyGoalsWell: {
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.xs,
  },
  tinyGoalsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  tinyGoalsTitleGroup: {
    flex: 1,
    flexShrink: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
  },
  tinyGoalsCount: {
    ...typography.caption,
    fontSize: 13,
    color: colors.sageCta,
    fontVariant: ['tabular-nums'],
  },
  warmUpCompactPill: {
    flexShrink: 0,
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.sageAccent,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  warmUpPressed: {
    opacity: 0.75,
  },
  warmUpCompactText: {
    ...typography.caption,
    fontSize: 12,
    color: colors.textEspresso,
  },
  tinyGoalRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    paddingVertical: spacing.sm,
  },
  tinyGoalActionRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    paddingVertical: spacing.sm,
  },
  tinyGoalRowDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.borderLinen,
  },
  tinyGoalDot: {
    width: 22,
    height: 22,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.sageAccent,
    backgroundColor: colors.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tinyGoalDotDone: {
    borderColor: colors.sageCta,
    backgroundColor: colors.sageCta,
  },
  tinyGoalLabel: {
    ...typography.body,
    fontSize: 14,
    lineHeight: 20,
    flex: 1,
    color: colors.textEspresso,
  },
  tinyGoalLabelDone: {
    color: colors.textCocoa,
    textDecorationLine: 'line-through',
  },
  tinyGoalsDoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  tinyGoalsDonePill: {
    flex: 1,
    flexShrink: 1,
    minWidth: 0,
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.sageCta,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  tinyGoalsDoneText: {
    ...typography.caption,
    fontSize: 13,
    color: colors.textOnSage,
  },
  inputSection: {
    gap: spacing.md,
  },
  inputLabel: {
    ...typography.caption,
    color: colors.textCocoa,
  },
  inputShell: {
    minHeight: 54,
    backgroundColor: colors.canvas,
    borderColor: colors.borderLinen,
    borderWidth: 1.5,
    borderRadius: radii.input,
    borderCurve: 'continuous',
    paddingLeft: spacing.base,
    paddingRight: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  inputShellFocused: {
    backgroundColor: colors.surfacePaper,
    borderColor: colors.sageCta,
  },
  textInput: {
    ...typography.body,
    flex: 1,
    paddingVertical: spacing.sm + 2,
    color: colors.textEspresso,
  },
  iconButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerNoticeText: {
    ...typography.caption,
    color: colors.sageCta,
  },
  warmNudgeCard: {
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.input,
    borderCurve: 'continuous',
    padding: spacing.md,
    gap: spacing.sm,
    alignItems: 'flex-start',
  },
  warmNoticeInline: {
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.input,
    borderCurve: 'continuous',
    padding: spacing.md,
  },
  warmNudgeText: {
    ...typography.caption,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textEspresso,
  },
  resetActionPill: {
    minHeight: 44,
    borderRadius: radii.pill,
    backgroundColor: colors.sageCta,
    paddingHorizontal: spacing.base,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetActionText: {
    ...typography.caption,
    fontSize: 14,
    color: colors.textOnSage,
  },
  primaryActionsBlock: {
    gap: spacing.xs,
  },
  routinesSection: {
    gap: spacing.sm + 2,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  routinesRail: {
    gap: spacing.md,
    paddingVertical: 2,
  },
  routineCard: {
    width: 236,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    padding: spacing.base,
    gap: spacing.xs + 2,
  },
  routineCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  routineMeta: {
    ...typography.caption,
    fontSize: 12,
    color: colors.textCocoa,
    fontVariant: ['tabular-nums'],
  },
  routineTierBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
  },
  routineTierFree: {
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
  },
  routineTierPro: {
    backgroundColor: colors.terracotta,
  },
  routineTierText: {
    ...typography.caption,
    fontSize: 11,
    lineHeight: 14,
    color: colors.textEspresso,
  },
  routineTierTextPro: {
    color: colors.textOnTerracotta,
  },
  routineCardTitle: {
    ...typography.sectionTitle,
    fontSize: 16,
    lineHeight: 22,
  },
  routineCardSub: {
    ...typography.caption,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textCocoa,
    minHeight: 36,
  },
  routineCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: spacing.xs,
  },
  routineCardCta: {
    ...typography.caption,
    fontSize: 13,
    color: colors.sageCta,
  },
  rhythmCard: {
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    padding: spacing.base + 2,
    gap: spacing.sm,
  },
  rhythmHeaderRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  rhythmTitle: {
    ...typography.sectionTitle,
    fontSize: 17,
    lineHeight: 22,
  },
  rhythmMeta: {
    ...typography.caption,
    color: colors.sageCta,
    fontVariant: ['tabular-nums'],
  },
  rhythmSubtitle: {
    ...typography.caption,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textCocoa,
  },
  rhythmDotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.xs,
  },
  rhythmDayColumn: {
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  rhythmDot: {
    width: 28,
    height: 28,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rhythmDotActive: {
    backgroundColor: colors.sageCta,
  },
  rhythmDotRest: {
    backgroundColor: colors.canvas,
    borderColor: colors.borderLinen,
    borderWidth: 1,
  },
  rhythmDotTodayRing: {
    borderColor: colors.sageCta,
    borderWidth: 2,
  },
  rhythmDayLabel: {
    ...typography.caption,
    fontSize: 12,
    color: colors.textCocoa,
  },
  rhythmDayLabelToday: {
    color: colors.textEspresso,
  },
  quickIdeasRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
  },
  pickForMeChip: {
    minHeight: 44,
    paddingHorizontal: spacing.md + 2,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.sageAccent,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    flexShrink: 0,
  },
  pickForMeText: {
    ...typography.caption,
    fontSize: 14,
    color: colors.textEspresso,
  },
  ideaChip: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ideaChipActive: {
    backgroundColor: colors.sageCta,
    borderColor: colors.sageCta,
  },
  ideaChipText: {
    ...typography.caption,
    fontSize: 14,
    color: colors.textEspresso,
  },
  ideaChipTextActive: {
    color: colors.textOnSage,
  },
  durationSection: {
    gap: spacing.sm,
  },
  durationRow: {
    flexDirection: 'row',
    gap: spacing.sm + 2,
  },
  durationPill: {
    flex: 1,
    minHeight: 46,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  durationPillSelected: {
    backgroundColor: colors.sageCta,
    borderColor: colors.sageCta,
  },
  durationText: {
    ...typography.button,
    fontSize: 15,
    color: colors.textEspresso,
    fontVariant: ['tabular-nums'],
  },
  durationTextSelected: {
    color: colors.textOnSage,
  },
  primaryButton: {
    minHeight: 54,
    borderRadius: radii.pill,
    backgroundColor: colors.sageCta,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  primaryButtonPressed: {
    backgroundColor: colors.sageCtaPressed,
  },
  secondaryLinkButton: {
    minHeight: 44,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.base,
  },
  secondaryLinkText: {
    ...typography.button,
    fontSize: 15,
    color: colors.sageCta,
  },
});
