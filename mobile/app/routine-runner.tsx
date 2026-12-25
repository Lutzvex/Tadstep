import { router, useLocalSearchParams } from 'expo-router';
import {
  Check,
  Clock,
  Minus,
  Pause,
  Play,
  Plus,
  SkipForward,
  X,
} from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  BackHandler,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';

import { AcornIcon } from '@/components/AcornIcon';
import { MascotStage } from '@/components/MascotStage';
import {
  clampStepMinutes,
  formatProjectedFinishTime,
  getRoutineById,
  type ResolvedRoutineStep,
  resolveRoutineSteps,
  ROUTINE_PLAYLISTS,
} from '@/constants/routines';
import { insertFocusSession } from '@/db/schema';
import { syncDeskBuddyWidget } from '@/services/widgetSync';
import { useCompanionStore } from '@/store/useCompanionStore';
import { colors, layout, radii, shadows, spacing, typography } from '@/theme/tokens';
import {
  triggerLightHaptic,
  triggerSelectionHaptic,
  triggerSuccessHaptic,
} from '@/utils/haptics';
import { useEffectiveReducedMotion } from '@/utils/motion';

type RunnerPhase = 'preview' | 'running' | 'complete';
type RoutineCompletionOutcome = 'all_skipped' | 'short_complete' | 'full_complete';

const RING_SIZE = 208;
const RING_STROKE = 7;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const ONE_MINUTE_MS = 60 * 1000;
const ROUTINE_COMPLETION_ACORNS = 15;
const ROUTINE_FULL_BOND_XP = 15;
const ROUTINE_SHORT_BOND_XP = 5;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? '';
  return value ?? '';
}

function formatClockFromMs(ms: number): string {
  const totalSeconds = Math.ceil(Math.max(0, ms) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export default function RoutineRunnerScreen() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reducedMotion = useEffectiveReducedMotion();
  const params = useLocalSearchParams<{ routineId?: string }>();

  const routine = getRoutineById(readParam(params.routineId)) ?? ROUTINE_PLAYLISTS[0];

  const mascotId = useCompanionStore((state) => state.mascotId);
  const mascotName = useCompanionStore((state) => state.mascotName);
  const routineCustomizations = useCompanionStore((state) => state.routineCustomizations);
  const updateRoutineStepCustomization = useCompanionStore(
    (state) => state.updateRoutineStepCustomization
  );
  const recordRoutineCompletion = useCompanionStore(
    (state) => state.recordRoutineCompletion
  );
  const addBondXp = useCompanionStore((state) => state.addBondXp);
  const markDailyGoal = useCompanionStore((state) => state.markDailyGoal);

  const customization = routineCustomizations[routine.id];
  const resolvedSteps = resolveRoutineSteps(routine, customization);
  const previewEnabledSteps = resolvedSteps.filter((step) => step.enabled);

  const [phase, setPhase] = useState<RunnerPhase>('preview');
  const [previewNotice, setPreviewNotice] = useState<string | null>(null);
  const [nowClockMs, setNowClockMs] = useState<number>(() => Date.now());

  const [activeSteps, setActiveSteps] = useState<ResolvedRoutineStep[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [stepTotalMs, setStepTotalMs] = useState(ONE_MINUTE_MS);
  const [remainingMs, setRemainingMs] = useState(ONE_MINUTE_MS);
  const [isPaused, setIsPaused] = useState(false);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);

  const [summaryOutcome, setSummaryOutcome] =
    useState<RoutineCompletionOutcome>('all_skipped');
  const [summaryCompletedSteps, setSummaryCompletedSteps] = useState(0);
  const [summaryTotalSteps, setSummaryTotalSteps] = useState(0);
  const [summaryMinutes, setSummaryMinutes] = useState(0);
  const [summaryAcorns, setSummaryAcorns] = useState(0);
  const [summaryBondXp, setSummaryBondXp] = useState(0);
  const [summaryHarmonyBonus, setSummaryHarmonyBonus] = useState(false);

  const activeStepsRef = useRef<ResolvedRoutineStep[]>([]);
  const currentIndexRef = useRef(0);
  const stepTotalMsRef = useRef(ONE_MINUTE_MS);
  const stepEndsAtMsRef = useRef<number | null>(null);
  const pausedRemainingMsRef = useRef(ONE_MINUTE_MS);
  const isPausedRef = useRef(false);
  const phaseRef = useRef<RunnerPhase>('preview');
  const completedStepsCountRef = useRef(0);
  const actualElapsedMsRef = useRef(0);
  const routineStartedAtIsoRef = useRef<string>(new Date().toISOString());
  const routineSessionIdRef = useRef<string>(`routine-${Date.now()}`);
  const hasFinalizedRef = useRef(false);

  const progress = useSharedValue(0);

  const horizontalPadding =
    width >= layout.tabletBreakpoint ? layout.tabletGutter : layout.screenGutter;
  const safeName = mascotName.trim() || (mascotId === 'capybara' ? 'Bara' : 'Hazel');

  const finalizeRoutine = useCallback(() => {
    if (hasFinalizedRef.current) return;
    hasFinalizedRef.current = true;
    phaseRef.current = 'complete';
    stepEndsAtMsRef.current = null;
    setExitConfirmOpen(false);
    setPhase('complete');

    const completedSteps = completedStepsCountRef.current;
    const totalElapsedSeconds = Math.floor(actualElapsedMsRef.current / 1000);
    const totalStepsPlanned = activeStepsRef.current.length;
    const plannedMinutes = Math.max(
      1,
      activeStepsRef.current.reduce((sum, item) => sum + item.minutes, 0)
    );

    setSummaryCompletedSteps(completedSteps);
    setSummaryTotalSteps(totalStepsPlanned);

    // Case A: All steps skipped -> zero Acorns, zero Bond XP, no Tiny Goal.
    if (completedSteps <= 0) {
      setSummaryOutcome('all_skipped');
      setSummaryMinutes(0);
      setSummaryAcorns(0);
      setSummaryBondXp(0);
      setSummaryHarmonyBonus(false);
      triggerLightHaptic();
      return;
    }

    // Case B: Completed >= 1 step in under 60s -> preserve 1-minute Acorn rule, still grant +5 Bond XP and Tiny Goal.
    if (totalElapsedSeconds < 60) {
      setSummaryOutcome('short_complete');
      setSummaryMinutes(0);
      setSummaryAcorns(0);
      setSummaryBondXp(ROUTINE_SHORT_BOND_XP);
      triggerLightHaptic();
      addBondXp(ROUTINE_SHORT_BOND_XP);
      const { harmonyBonusAwarded } = markDailyGoal('warmedUpOrRoutine');
      setSummaryHarmonyBonus(harmonyBonusAwarded);
      return;
    }

    // Case C: Completed >= 1 step with >= 60s elapsed -> full celebration (+15 Acorns, +15 Bond XP, Weekly Rhythm).
    const actualMinutes = Math.max(1, Math.round(totalElapsedSeconds / 60));
    setSummaryOutcome('full_complete');
    setSummaryMinutes(actualMinutes);
    setSummaryAcorns(ROUTINE_COMPLETION_ACORNS);
    setSummaryBondXp(ROUTINE_FULL_BOND_XP);
    triggerSuccessHaptic();
    recordRoutineCompletion({
      focusedMinutes: actualMinutes,
      bonusAcorns: ROUTINE_COMPLETION_ACORNS,
    });
    addBondXp(ROUTINE_FULL_BOND_XP);
    const { harmonyBonusAwarded } = markDailyGoal('warmedUpOrRoutine');
    setSummaryHarmonyBonus(harmonyBonusAwarded);

    const completedAtIso = new Date().toISOString();
    insertFocusSession({
      id: routineSessionIdRef.current,
      taskTitle: routine.title,
      activeStep: `${completedSteps} of ${totalStepsPlanned} routine steps`,
      mascotId,
      plannedMinutes,
      actualMinutes,
      acornsEarned: ROUTINE_COMPLETION_ACORNS,
      endedEarly: completedSteps < totalStepsPlanned,
      startedAt: routineStartedAtIsoRef.current,
      completedAt: completedAtIso,
    })
      .then(() => {
        void syncDeskBuddyWidget();
      })
      .catch(() => {
        void syncDeskBuddyWidget();
      });
  }, [
    addBondXp,
    markDailyGoal,
    mascotId,
    recordRoutineCompletion,
    routine.title,
  ]);

  const startStepAtIndex = useCallback((nextIndex: number, stepsList: ResolvedRoutineStep[]) => {
    const targetStep = stepsList[nextIndex];
    if (!targetStep) {
      finalizeRoutine();
      return;
    }

    const durationMs = targetStep.minutes * ONE_MINUTE_MS;
    const now = Date.now();
    currentIndexRef.current = nextIndex;
    stepTotalMsRef.current = durationMs;
    stepEndsAtMsRef.current = now + durationMs;
    pausedRemainingMsRef.current = durationMs;
    isPausedRef.current = false;

    setCurrentIndex(nextIndex);
    setStepTotalMs(durationMs);
    setRemainingMs(durationMs);
    setIsPaused(false);
    setNowClockMs(now);
  }, [finalizeRoutine]);

  const advanceCurrentStep = useCallback(
    (mode: 'completed' | 'skipped') => {
      if (phaseRef.current !== 'running') return;

      const now = Date.now();
      const totalMs = stepTotalMsRef.current;
      const currentRemainingMs =
        isPausedRef.current || stepEndsAtMsRef.current === null
          ? pausedRemainingMsRef.current
          : Math.max(0, stepEndsAtMsRef.current - now);

      if (mode === 'completed') {
        const elapsedMs = Math.max(0, totalMs - currentRemainingMs);
        actualElapsedMsRef.current += elapsedMs;
        completedStepsCountRef.current += 1;
        triggerSuccessHaptic();
      } else {
        triggerSelectionHaptic();
      }

      const nextIndex = currentIndexRef.current + 1;
      if (nextIndex >= activeStepsRef.current.length) {
        finalizeRoutine();
        return;
      }

      startStepAtIndex(nextIndex, activeStepsRef.current);
    },
    [finalizeRoutine, startStepAtIndex]
  );

  // Sync strictly from absolute stepEndsAtMs; if backgrounded past step end, complete ONLY current step.
  const syncStepClock = useCallback(() => {
    if (phaseRef.current !== 'running') return;
    const now = Date.now();
    setNowClockMs(now);

    if (isPausedRef.current || stepEndsAtMsRef.current === null) {
      return;
    }

    const nextRemaining = Math.max(0, stepEndsAtMsRef.current - now);
    setRemainingMs(nextRemaining);

    if (nextRemaining <= 0) {
      advanceCurrentStep('completed');
    }
  }, [advanceCurrentStep]);

  useEffect(() => {
    if (phase === 'preview') {
      const clockTick = setInterval(() => setNowClockMs(Date.now()), 15_000);
      return () => clearInterval(clockTick);
    }

    if (phase !== 'running') return;

    syncStepClock();
    const intervalMs = isPaused ? 5000 : 250;
    const ticker = setInterval(syncStepClock, intervalMs);
    return () => clearInterval(ticker);
  }, [isPaused, phase, syncStepClock]);

  useEffect(() => {
    if (phase !== 'running') return;
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        syncStepClock();
      }
    });
    return () => sub.remove();
  }, [phase, syncStepClock]);

  // Prompt gently before discarding an actively running routine via Android hardware back.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (phaseRef.current === 'running') {
        triggerLightHaptic();
        setExitConfirmOpen(true);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (phase !== 'running') return;
    const ratio =
      stepTotalMs > 0
        ? Math.min(1, Math.max(0, (stepTotalMs - remainingMs) / stepTotalMs))
        : 1;

    if (reducedMotion) {
      progress.set(ratio);
      return;
    }

    progress.set(
      withTiming(ratio, {
        duration: 240,
        easing: Easing.linear,
      })
    );
  }, [phase, progress, reducedMotion, remainingMs, stepTotalMs]);

  const animatedCircleProps = useAnimatedProps(() => ({
    strokeDashoffset: RING_CIRCUMFERENCE * (1 - progress.get()),
  }));

  const handleTogglePreviewStep = (step: ResolvedRoutineStep) => {
    setPreviewNotice(null);

    // Guard: never allow disabling the final remaining active step.
    if (step.enabled && previewEnabledSteps.length <= 1) {
      triggerLightHaptic();
      setPreviewNotice('Keep at least 1 step active to run this routine.');
      return;
    }

    triggerSelectionHaptic();
    const currentDisabled = new Set(customization?.disabledStepIds ?? []);
    if (step.enabled) {
      currentDisabled.add(step.id);
    } else {
      currentDisabled.delete(step.id);
    }

    updateRoutineStepCustomization(routine.id, {
      disabledStepIds: Array.from(currentDisabled),
      stepDurationOverrides: customization?.stepDurationOverrides ?? {},
    });
  };

  const handleAdjustPreviewMinutes = (step: ResolvedRoutineStep, delta: number) => {
    const nextMinutes = clampStepMinutes(step.minutes + delta);
    if (nextMinutes === step.minutes) {
      triggerLightHaptic();
      return;
    }

    triggerSelectionHaptic();
    setPreviewNotice(null);
    updateRoutineStepCustomization(routine.id, {
      disabledStepIds: customization?.disabledStepIds ?? [],
      stepDurationOverrides: {
        ...(customization?.stepDurationOverrides ?? {}),
        [step.id]: nextMinutes,
      },
    });
  };

  const handleStartRoutine = () => {
    if (previewEnabledSteps.length === 0) return;

    triggerSuccessHaptic();
    const snapshot = previewEnabledSteps.map((step) => ({ ...step }));
    activeStepsRef.current = snapshot;
    completedStepsCountRef.current = 0;
    actualElapsedMsRef.current = 0;
    hasFinalizedRef.current = false;
    routineStartedAtIsoRef.current = new Date().toISOString();
    routineSessionIdRef.current = `routine-${Date.now()}`;
    phaseRef.current = 'running';

    setActiveSteps(snapshot);
    setPhase('running');
    startStepAtIndex(0, snapshot);
  };

  const handleTogglePause = () => {
    if (phaseRef.current !== 'running') return;
    triggerLightHaptic();
    const now = Date.now();

    if (!isPausedRef.current) {
      const currentRemaining =
        stepEndsAtMsRef.current !== null
          ? Math.max(0, stepEndsAtMsRef.current - now)
          : remainingMs;
      pausedRemainingMsRef.current = currentRemaining;
      stepEndsAtMsRef.current = null;
      isPausedRef.current = true;
      setRemainingMs(currentRemaining);
      setIsPaused(true);
      setNowClockMs(now);
      return;
    }

    stepEndsAtMsRef.current = now + pausedRemainingMsRef.current;
    isPausedRef.current = false;
    setIsPaused(false);
    setNowClockMs(now);
  };

  const handleAddOneMinute = () => {
    if (phaseRef.current !== 'running') return;
    triggerSelectionHaptic();
    const now = Date.now();

    stepTotalMsRef.current += ONE_MINUTE_MS;
    setStepTotalMs(stepTotalMsRef.current);

    if (isPausedRef.current || stepEndsAtMsRef.current === null) {
      pausedRemainingMsRef.current += ONE_MINUTE_MS;
      setRemainingMs(pausedRemainingMsRef.current);
    } else {
      stepEndsAtMsRef.current += ONE_MINUTE_MS;
      setRemainingMs(Math.max(0, stepEndsAtMsRef.current - now));
    }
    setNowClockMs(now);
  };

  const handleClosePressed = () => {
    triggerSelectionHaptic();
    if (phaseRef.current === 'running') {
      setExitConfirmOpen(true);
      return;
    }
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/(tabs)');
  };

  const handleConfirmExitRoutine = () => {
    triggerLightHaptic();
    setExitConfirmOpen(false);
    stepEndsAtMsRef.current = null;
    phaseRef.current = 'preview';
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/(tabs)');
  };

  const previewTotalMinutes = previewEnabledSteps.reduce(
    (sum, step) => sum + step.minutes,
    0
  );
  const previewDoneBy = formatProjectedFinishTime(
    previewTotalMinutes * ONE_MINUTE_MS,
    nowClockMs
  );

  const currentStep = activeSteps[currentIndex] ?? null;
  const nextStep = activeSteps[currentIndex + 1] ?? null;
  const upcomingStepsMs = activeSteps
    .slice(currentIndex + 1)
    .reduce((sum, step) => sum + step.minutes * ONE_MINUTE_MS, 0);
  const runningDoneBy = formatProjectedFinishTime(
    remainingMs + upcomingStepsMs,
    nowClockMs
  );
  const progressRatio =
    activeSteps.length > 0 ? (currentIndex + 1) / activeSteps.length : 1;

  if (phase === 'preview') {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <View style={[styles.topBar, { paddingHorizontal: horizontalPadding }]}>
          <View style={styles.topBarInner}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close routine preview"
              hitSlop={layout.hitSlop}
              onPress={handleClosePressed}
              style={({ pressed }) => [
                styles.iconCircleButton,
                pressed ? styles.pressedOpacity : null,
              ]}
            >
              <X size={20} color={colors.textEspresso} strokeWidth={1.9} />
            </Pressable>

            <View style={styles.doneByPill}>
              <Clock size={14} color={colors.sageCta} strokeWidth={2} />
              <Text style={styles.doneByText} maxFontSizeMultiplier={1.2}>
                Done by {previewDoneBy}
              </Text>
            </View>
          </View>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentInsetAdjustmentBehavior="automatic"
          showsVerticalScrollIndicator={false}
          overScrollMode="never"
          contentContainerStyle={[
            styles.previewScrollContent,
            { paddingHorizontal: horizontalPadding },
          ]}
        >
          <View style={styles.contentColumn}>
            <View style={styles.previewHero}>
              <MascotStage mascotId={mascotId} mood="idle" size="sm" />
              <Text style={[typography.display, styles.centeredText]}>
                {routine.title}
              </Text>
              <Text style={styles.previewSubtitle}>{routine.subtitle}</Text>
              <Text style={styles.previewMetaLine}>
                {previewEnabledSteps.length}{' '}
                {previewEnabledSteps.length === 1 ? 'step' : 'steps'} ·{' '}
                {previewTotalMinutes} min total
              </Text>
            </View>

            {previewNotice ? (
              <View accessibilityLiveRegion="polite" style={styles.warmNoticeCard}>
                <Text style={styles.warmNoticeText}>{previewNotice}</Text>
              </View>
            ) : null}

            <View style={styles.previewStepsList}>
              {resolvedSteps.map((step) => (
                <View
                  key={step.id}
                  style={[
                    styles.previewStepCard,
                    !step.enabled ? styles.previewStepCardMuted : null,
                  ]}
                >
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityLabel={`${step.title}, ${step.enabled ? 'enabled' : 'disabled'}`}
                    accessibilityState={{ checked: step.enabled }}
                    onPress={() => handleTogglePreviewStep(step)}
                    style={({ pressed }) => [
                      styles.stepToggleButton,
                      pressed ? styles.pressedOpacity : null,
                    ]}
                  >
                    <View
                      style={[
                        styles.stepCheckbox,
                        step.enabled ? styles.stepCheckboxChecked : null,
                      ]}
                    >
                      {step.enabled ? (
                        <Check size={14} color={colors.textOnSage} strokeWidth={2.4} />
                      ) : null}
                    </View>
                    <Text
                      style={[
                        styles.previewStepTitle,
                        !step.enabled ? styles.previewStepTitleMuted : null,
                      ]}
                    >
                      {step.title}
                    </Text>
                  </Pressable>

                  <View style={styles.stepperRow}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Decrease ${step.title} by 1 minute`}
                      disabled={!step.enabled || step.minutes <= 1}
                      onPress={() => handleAdjustPreviewMinutes(step, -1)}
                      style={({ pressed }) => [
                        styles.stepperButton,
                        !step.enabled || step.minutes <= 1 ? styles.stepperDisabled : null,
                        pressed ? styles.pressedOpacity : null,
                      ]}
                    >
                      <Minus size={16} color={colors.textEspresso} strokeWidth={2} />
                    </Pressable>

                    <Text style={styles.stepperMinutes} maxFontSizeMultiplier={1.2}>
                      {step.minutes}m
                    </Text>

                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Increase ${step.title} by 1 minute`}
                      disabled={!step.enabled || step.minutes >= 30}
                      onPress={() => handleAdjustPreviewMinutes(step, 1)}
                      style={({ pressed }) => [
                        styles.stepperButton,
                        !step.enabled || step.minutes >= 30 ? styles.stepperDisabled : null,
                        pressed ? styles.pressedOpacity : null,
                      ]}
                    >
                      <Plus size={16} color={colors.textEspresso} strokeWidth={2} />
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </ScrollView>

        <View
          style={[
            styles.footer,
            {
              paddingHorizontal: horizontalPadding,
              paddingBottom: Math.max(insets.bottom, layout.thumbZoneBottomInset),
            },
          ]}
        >
          <View style={styles.footerInner}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Start Routine, ${previewTotalMinutes} minutes`}
              onPress={handleStartRoutine}
              style={({ pressed }) => [
                styles.primaryButton,
                pressed ? styles.primaryButtonPressed : null,
              ]}
            >
              <Text style={typography.button} maxFontSizeMultiplier={1.2}>
                Start Routine
              </Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (phase === 'complete') {
    const isFullCelebration = summaryOutcome === 'full_complete';
    const isShortComplete = summaryOutcome === 'short_complete';
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <ScrollView
          style={styles.scrollView}
          contentInsetAdjustmentBehavior="automatic"
          showsVerticalScrollIndicator={false}
          overScrollMode="never"
          contentContainerStyle={[
            styles.completeScrollContent,
            { paddingHorizontal: horizontalPadding },
          ]}
        >
          <View style={styles.contentColumn}>
            <View style={styles.completeHeroCard}>
              <MascotStage
                mascotId={mascotId}
                mood={isFullCelebration ? 'celebrating' : 'idle'}
                size="md"
              />

              {isFullCelebration ? (
                <View style={styles.rewardBadge}>
                  <AcornIcon size={17} color={colors.textOnTerracotta} />
                  <Text style={styles.rewardBadgeText} maxFontSizeMultiplier={1.2}>
                    +{summaryAcorns} Acorns · +{summaryBondXp} Bond XP
                  </Text>
                </View>
              ) : isShortComplete ? (
                <View style={styles.shortRewardBadge}>
                  <Text style={styles.shortRewardBadgeText} maxFontSizeMultiplier={1.2}>
                    +{summaryBondXp} Bond XP · Tiny Goal complete
                  </Text>
                </View>
              ) : null}

              {summaryHarmonyBonus ? (
                <Text style={styles.harmonyBonusLine}>
                  Daily Harmony Bonus unlocked: +10 Acorns · +15 Bond XP
                </Text>
              ) : null}

              <Text style={[typography.display, styles.centeredText]}>
                {isFullCelebration
                  ? `${routine.title} complete`
                  : isShortComplete
                    ? 'Showing up still counts!'
                    : 'Routine wrapped up'}
              </Text>

              <Text style={styles.completeCopy}>
                {isFullCelebration
                  ? `You completed ${summaryCompletedSteps} of ${summaryTotalSteps} steps (${summaryMinutes} focused ${
                      summaryMinutes === 1 ? 'minute' : 'minutes'
                    }) beside ${safeName}. Added to your Weekly Rhythm.`
                  : isShortComplete
                    ? `Completed ${summaryCompletedSteps} of ${summaryTotalSteps} steps. Stay with a routine for at least 1 minute next time to earn +15 Acorns.`
                    : 'No steps were logged this round, and that is okay.'}
              </Text>
            </View>
          </View>
        </ScrollView>

        <View
          style={[
            styles.footer,
            {
              paddingHorizontal: horizontalPadding,
              paddingBottom: Math.max(insets.bottom, layout.thumbZoneBottomInset),
            },
          ]}
        >
          <View style={styles.footerInner}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Start a 5-min focus"
              onPress={() => {
                triggerSuccessHaptic();
                router.replace({
                  pathname: '/session',
                  params: { minutes: '5' },
                });
              }}
              style={({ pressed }) => [
                styles.primaryButton,
                pressed ? styles.primaryButtonPressed : null,
              ]}
            >
              <Text style={typography.button} maxFontSizeMultiplier={1.2}>
                Start a 5-min focus
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back to Home"
              onPress={() => {
                triggerSelectionHaptic();
                router.replace('/(tabs)');
              }}
              style={({ pressed }) => [
                styles.secondaryButton,
                pressed ? styles.secondaryButtonPressed : null,
              ]}
            >
              <Text style={styles.secondaryButtonText} maxFontSizeMultiplier={1.2}>
                Back to Home
              </Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={[styles.topBar, { paddingHorizontal: horizontalPadding }]}>
        <View style={styles.runningHeaderColumn}>
          <View style={styles.topBarInner}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Leave routine"
              hitSlop={layout.hitSlop}
              onPress={handleClosePressed}
              style={({ pressed }) => [
                styles.iconCircleButton,
                pressed ? styles.pressedOpacity : null,
              ]}
            >
              <X size={20} color={colors.textEspresso} strokeWidth={1.9} />
            </Pressable>

            <Text style={styles.stepProgressLabel} maxFontSizeMultiplier={1.2}>
              Step {currentIndex + 1} of {activeSteps.length}
            </Text>

            <View style={styles.doneByPill}>
              <Clock size={13} color={colors.sageCta} strokeWidth={2} />
              <Text style={styles.doneByText} maxFontSizeMultiplier={1.15}>
                Done by {runningDoneBy}
              </Text>
            </View>
          </View>

          <View style={styles.progressTrack}>
            <View
              style={[styles.progressFill, { width: `${Math.round(progressRatio * 100)}%` }]}
            />
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
        contentContainerStyle={[
          styles.runningScrollContent,
          { paddingHorizontal: horizontalPadding },
        ]}
      >
        <View style={styles.runningColumn}>
          <View style={styles.timerStageWrap}>
            <Svg
              width={RING_SIZE}
              height={RING_SIZE}
              style={styles.svgRing}
              accessible={false}
            >
              <Circle
                cx={RING_SIZE / 2}
                cy={RING_SIZE / 2}
                r={RING_RADIUS}
                stroke={colors.borderLinen}
                strokeWidth={RING_STROKE}
                fill="none"
              />
              <AnimatedCircle
                cx={RING_SIZE / 2}
                cy={RING_SIZE / 2}
                r={RING_RADIUS}
                stroke={colors.sageAccent}
                strokeWidth={RING_STROKE}
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                animatedProps={animatedCircleProps}
                fill="none"
                originX={RING_SIZE / 2}
                originY={RING_SIZE / 2}
                rotation={-90}
              />
            </Svg>

            <MascotStage
              mascotId={mascotId}
              mood={isPaused ? 'low_energy' : 'focusing'}
              size="md"
              showShadow={false}
            />
          </View>

          <View style={styles.clockBlock}>
            <Text
              accessibilityLiveRegion="polite"
              style={[typography.timerDigits, styles.centeredText]}
            >
              {formatClockFromMs(remainingMs)}
            </Text>
            <Text style={styles.statusText}>
              {isPaused
                ? 'Paused with zero guilt. Resume whenever you are ready.'
                : `${safeName} is right beside you for this step.`}
            </Text>
          </View>

          <View style={styles.currentStepCard}>
            <Text style={typography.caption}>{routine.title}</Text>
            <Text style={typography.screenTitle}>{currentStep?.title ?? ''}</Text>
            <Text style={styles.nextUpText}>
              {nextStep
                ? `Next: ${nextStep.title} · ${nextStep.minutes} min`
                : 'Last step of this routine'}
            </Text>
          </View>
        </View>
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            paddingHorizontal: horizontalPadding,
            paddingBottom: Math.max(insets.bottom, layout.thumbZoneBottomInset),
          },
        ]}
      >
        <View style={styles.footerInner}>
          <View style={styles.utilityRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isPaused ? 'Resume routine timer' : 'Pause routine timer'}
              onPress={handleTogglePause}
              style={({ pressed }) => [
                styles.secondaryButton,
                styles.flexButton,
                pressed ? styles.secondaryButtonPressed : null,
              ]}
            >
              {isPaused ? (
                <Play size={17} color={colors.textEspresso} strokeWidth={1.85} />
              ) : (
                <Pause size={17} color={colors.textEspresso} strokeWidth={1.85} />
              )}
              <Text style={styles.secondaryButtonText} maxFontSizeMultiplier={1.2}>
                {isPaused ? 'Resume' : 'Pause'}
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Add 1 minute to current step"
              onPress={handleAddOneMinute}
              style={({ pressed }) => [
                styles.secondaryButton,
                styles.flexButton,
                pressed ? styles.secondaryButtonPressed : null,
              ]}
            >
              <Plus size={17} color={colors.textEspresso} strokeWidth={1.85} />
              <Text style={styles.secondaryButtonText} maxFontSizeMultiplier={1.2}>
                +1 min
              </Text>
            </Pressable>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              nextStep ? 'Done and advance to next step' : 'Finish routine'
            }
            onPress={() => advanceCurrentStep('completed')}
            style={({ pressed }) => [
              styles.primaryButton,
              pressed ? styles.primaryButtonPressed : null,
            ]}
          >
            <Text style={typography.button} maxFontSizeMultiplier={1.2}>
              {nextStep ? 'Done & Next' : 'Done & Finish'}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Skip this step"
            onPress={() => advanceCurrentStep('skipped')}
            style={({ pressed }) => [
              styles.skipStepButton,
              pressed ? styles.pressedOpacity : null,
            ]}
          >
            <SkipForward size={15} color={colors.textCocoa} strokeWidth={1.85} />
            <Text style={styles.skipStepText} maxFontSizeMultiplier={1.2}>
              Skip
            </Text>
          </Pressable>
        </View>
      </View>

      <Modal
        transparent
        animationType="fade"
        visible={exitConfirmOpen}
        onRequestClose={() => setExitConfirmOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            accessibilityLabel="Stay in routine"
            onPress={() => setExitConfirmOpen(false)}
            style={[StyleSheet.absoluteFill, styles.modalBackdrop]}
          />
          <View style={styles.modalSheet}>
            <Text style={typography.cardTitle}>Leave routine early?</Text>
            <Text style={styles.modalSubtext}>
              Zero pressure. You can stay on this step or head back to Home and restart
              whenever it feels easier.
            </Text>
            <View style={styles.modalActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Keep going"
                onPress={() => {
                  triggerSelectionHaptic();
                  setExitConfirmOpen(false);
                }}
                style={({ pressed }) => [
                  styles.primaryButton,
                  styles.flexButton,
                  pressed ? styles.primaryButtonPressed : null,
                ]}
              >
                <Text style={typography.button} maxFontSizeMultiplier={1.2}>
                  Keep going
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Exit routine"
                onPress={handleConfirmExitRoutine}
                style={({ pressed }) => [
                  styles.secondaryButton,
                  styles.flexButton,
                  pressed ? styles.secondaryButtonPressed : null,
                ]}
              >
                <Text style={styles.secondaryButtonText} maxFontSizeMultiplier={1.2}>
                  Exit routine
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  topBar: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
    alignItems: 'center',
  },
  topBarInner: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  runningHeaderColumn: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    gap: spacing.sm,
  },
  iconCircleButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressedOpacity: {
    opacity: 0.8,
  },
  doneByPill: {
    minHeight: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  doneByText: {
    ...typography.caption,
    fontSize: 13,
    color: colors.textEspresso,
    fontVariant: ['tabular-nums'],
  },
  stepProgressLabel: {
    ...typography.caption,
    fontSize: 14,
    color: colors.textEspresso,
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    width: '100%',
    height: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.borderLinen,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radii.pill,
    backgroundColor: colors.sageCta,
  },
  scrollView: {
    flex: 1,
  },
  previewScrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingTop: spacing.xs,
    paddingBottom: spacing.xl,
  },
  runningScrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: spacing.xs,
    paddingBottom: spacing.base,
  },
  completeScrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
  },
  contentColumn: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    gap: spacing.base,
  },
  runningColumn: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignItems: 'center',
    gap: spacing.md,
  },
  previewHero: {
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  centeredText: {
    textAlign: 'center',
  },
  previewSubtitle: {
    ...typography.body,
    fontSize: 15,
    lineHeight: 22,
    color: colors.textCocoa,
    textAlign: 'center',
  },
  previewMetaLine: {
    ...typography.caption,
    fontSize: 13,
    color: colors.sageCta,
    fontVariant: ['tabular-nums'],
  },
  warmNoticeCard: {
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    padding: spacing.md,
  },
  warmNoticeText: {
    ...typography.caption,
    fontSize: 14,
    color: colors.textEspresso,
  },
  previewStepsList: {
    gap: spacing.sm + 2,
  },
  previewStepCard: {
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    padding: spacing.md,
    gap: spacing.sm,
  },
  previewStepCardMuted: {
    opacity: 0.58,
  },
  stepToggleButton: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  stepCheckbox: {
    width: 24,
    height: 24,
    borderRadius: radii.pill,
    borderColor: colors.borderLinen,
    borderWidth: 1.5,
    backgroundColor: colors.surfaceSand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCheckboxChecked: {
    borderColor: colors.sageCta,
    backgroundColor: colors.sageCta,
  },
  previewStepTitle: {
    ...typography.cardTitle,
    fontSize: 15,
    lineHeight: 21,
    flex: 1,
    color: colors.textEspresso,
  },
  previewStepTitleMuted: {
    textDecorationLine: 'line-through',
    color: colors.textCocoa,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: spacing.sm,
  },
  stepperButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperDisabled: {
    opacity: 0.4,
  },
  stepperMinutes: {
    ...typography.button,
    fontSize: 15,
    color: colors.textEspresso,
    minWidth: 40,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  timerStageWrap: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  svgRing: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  clockBlock: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  statusText: {
    ...typography.body,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textCocoa,
    textAlign: 'center',
  },
  currentStepCard: {
    width: '100%',
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    padding: spacing.base,
    gap: spacing.xs + 2,
  },
  nextUpText: {
    ...typography.caption,
    fontSize: 13,
    color: colors.sageCta,
    paddingTop: 2,
  },
  completeHeroCard: {
    backgroundColor: colors.surfacePaper,
    borderColor: colors.sageAccent,
    borderWidth: 1.5,
    borderRadius: radii.sheet,
    borderCurve: 'continuous',
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.md,
    boxShadow: shadows.elevated,
  },
  rewardBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    backgroundColor: colors.terracotta,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  rewardBadgeText: {
    ...typography.caption,
    fontSize: 14,
    color: colors.textOnTerracotta,
  },
  shortRewardBadge: {
    backgroundColor: colors.surfaceSand,
    borderColor: colors.sageAccent,
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  shortRewardBadgeText: {
    ...typography.caption,
    fontSize: 13,
    color: colors.sageCta,
  },
  harmonyBonusLine: {
    ...typography.caption,
    fontSize: 13,
    color: colors.sageCta,
    textAlign: 'center',
  },
  completeCopy: {
    ...typography.body,
    fontSize: 15,
    lineHeight: 22,
    color: colors.textCocoa,
    textAlign: 'center',
  },
  footer: {
    paddingTop: spacing.sm + 2,
    backgroundColor: colors.canvas,
    borderTopColor: colors.borderLinen,
    borderTopWidth: 1,
    alignItems: 'center',
  },
  footerInner: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    gap: spacing.sm,
  },
  utilityRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  flexButton: {
    flex: 1,
  },
  primaryButton: {
    minHeight: 52,
    borderRadius: radii.pill,
    backgroundColor: colors.sageCta,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  primaryButtonPressed: {
    backgroundColor: colors.sageCtaPressed,
  },
  secondaryButton: {
    minHeight: layout.minTouchTarget,
    borderRadius: radii.pill,
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.base,
  },
  secondaryButtonPressed: {
    backgroundColor: colors.surfaceSand,
  },
  secondaryButtonText: {
    ...typography.button,
    fontSize: 15,
    color: colors.textEspresso,
  },
  skipStepButton: {
    minHeight: 44,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: spacing.base,
  },
  skipStepText: {
    ...typography.caption,
    fontSize: 14,
    color: colors.textCocoa,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: layout.screenGutter,
  },
  modalBackdrop: {
    backgroundColor: 'rgba(46, 38, 32, 0.36)',
  },
  modalSheet: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.sheet,
    borderCurve: 'continuous',
    padding: spacing.lg,
    gap: spacing.md,
    boxShadow: shadows.elevated,
  },
  modalSubtext: {
    ...typography.body,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textCocoa,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
});
