import { router, useLocalSearchParams } from 'expo-router';
import {
  Inbox,
  Lock,
  Pause,
  Play,
  Plus,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import {
  AppState,
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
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

import { MascotStage } from '@/components/MascotStage';
import { MicroLottie } from '@/components/MicroLottie';
import { insertFocusSession } from '@/db/schema';
import { createTask } from '@/db/tasks';
import {
  endFocusLiveActivity,
  startFocusLiveActivity,
  updateFocusLiveActivity,
} from '@/services/liveActivity';
import {
  PRO_PAYWALL_UNAVAILABLE_MESSAGE,
  presentProPaywall,
  useIsPro,
} from '@/services/purchases';
import {
  isProSoundscape,
  pauseSoundscape,
  playSoundscape,
  SOUNDSCAPE_OPTIONS,
  stopSoundscape,
} from '@/services/soundscapes';
import { syncDeskBuddyWidget } from '@/services/widgetSync';
import { type SoundscapeId, useCompanionStore } from '@/store/useCompanionStore';
import { colors, layout, radii, shadows, spacing, typography } from '@/theme/tokens';
import {
  triggerLightHaptic,
  triggerSelectionHaptic,
  triggerSuccessHaptic,
} from '@/utils/haptics';
import { useEffectiveReducedMotion } from '@/utils/motion';

const RING_SIZE = 220;
const RING_STROKE = 7;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const FIVE_MINUTES_MS = 5 * 60 * 1000;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? '';
  return value ?? '';
}

function parseDurationMinutes(raw: string): number {
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return 15;
  return Math.min(120, parsed);
}

function formatClockFromMs(ms: number): string {
  const totalSeconds = Math.ceil(Math.max(0, ms) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export default function ActiveSessionScreen() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduceMotion = useEffectiveReducedMotion();
  const isProEntitlement = useIsPro();
  const params = useLocalSearchParams<{
    task?: string;
    taskTitle?: string;
    taskId?: string;
    step?: string;
    stepText?: string;
    duration?: string;
    minutes?: string;
  }>();

  const rawDurationParam = readParam(params.minutes).trim() || readParam(params.duration).trim();
  const initialMinutes = parseDurationMinutes(rawDurationParam);
  const initialDurationMs = initialMinutes * 60 * 1000;
  const rawTask = (readParam(params.task) || readParam(params.taskTitle)).trim();
  const rawStep = (readParam(params.step) || readParam(params.stepText)).trim();

  const mascotId = useCompanionStore((state) => state.mascotId);
  const mascotName = useCompanionStore((state) => state.mascotName);
  const selectedSoundscape = useCompanionStore((state) => state.selectedSoundscape);
  const setSelectedSoundscape = useCompanionStore((state) => state.setSelectedSoundscape);
  const recordFocusProgress = useCompanionStore((state) => state.recordFocusProgress);
  const addBondXp = useCompanionStore((state) => state.addBondXp);
  const markDailyGoal = useCompanionStore((state) => state.markDailyGoal);

  const sessionTitle = rawTask || `Quiet focus with ${mascotName}`;

  const sessionIdRef = useRef<string>(`session-${Date.now()}`);
  const startedAtIsoRef = useRef<string>(new Date().toISOString());
  const totalDurationMsRef = useRef<number>(initialDurationMs);
  const endsAtRef = useRef<number | null>(Date.now() + initialDurationMs);
  const pausedRemainingMsRef = useRef<number>(initialDurationMs);
  const hasFinishedRef = useRef(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [totalDurationMs, setTotalDurationMs] = useState(initialDurationMs);
  const [remainingMs, setRemainingMs] = useState(initialDurationMs);
  const [isPaused, setIsPaused] = useState(false);
  const [helperNotice, setHelperNotice] = useState<string | null>(null);
  const [unlockedProLocally, setUnlockedProLocally] = useState(false);
  const [paywallBusy, setPaywallBusy] = useState(false);

  const [parkingOpen, setParkingOpen] = useState(false);
  const [parkedThought, setParkedThought] = useState('');
  const [parkingError, setParkingError] = useState<string | null>(null);
  const [parkingBusy, setParkingBusy] = useState(false);
  const [parkedToastKey, setParkedToastKey] = useState<number | null>(null);

  const progress = useSharedValue(0);

  const isPro = isProEntitlement || unlockedProLocally;
  const effectiveSoundscape: SoundscapeId =
    selectedSoundscape !== 'none' && isProSoundscape(selectedSoundscape) && !isPro
      ? 'none'
      : selectedSoundscape;

  const horizontalPadding =
    width >= layout.tabletBreakpoint ? layout.tabletGutter : layout.screenGutter;

  useEffect(() => {
    startFocusLiveActivity({
      sessionId: sessionIdRef.current,
      taskTitle: sessionTitle,
      activeStep: rawStep || null,
      mascotId,
      mascotName,
      endsAtMs: endsAtRef.current ?? Date.now() + initialDurationMs,
      plannedMinutes: initialMinutes,
    }).catch(() => {});

    return () => {
      stopSoundscape();
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      if (!hasFinishedRef.current) {
        endFocusLiveActivity({
          actualMinutes: 0,
          acornsEarned: 0,
          endedEarly: true,
        }).catch(() => {});
      }
    };
  }, [initialDurationMs, initialMinutes, mascotId, mascotName, rawStep, sessionTitle]);

  useEffect(() => {
    if (hasFinishedRef.current) return;

    if (effectiveSoundscape === 'none') {
      stopSoundscape();
      return;
    }

    if (isPaused) {
      pauseSoundscape();
      return;
    }

    playSoundscape(effectiveSoundscape).catch(() => {});
  }, [effectiveSoundscape, isPaused]);

  const completeSession = async (endedEarly: boolean) => {
    if (hasFinishedRef.current) return;
    hasFinishedRef.current = true;
    stopSoundscape();
    setParkingOpen(false);

    const now = Date.now();
    const totalMs = totalDurationMsRef.current;
    const plannedSeconds = Math.max(1, Math.round(totalMs / 1000));
    const currentRemainingMs = endedEarly
      ? isPaused || endsAtRef.current === null
        ? pausedRemainingMsRef.current
        : Math.max(0, endsAtRef.current - now)
      : 0;
    const remainingSeconds = endedEarly
      ? Math.min(plannedSeconds, Math.ceil(currentRemainingMs / 1000))
      : 0;
    const elapsedSeconds = Math.max(0, plannedSeconds - remainingSeconds);

    // Require at least 60 focused seconds before logging a session or awarding an acorn.
    if (elapsedSeconds < 60) {
      triggerLightHaptic();
      endFocusLiveActivity({
        actualMinutes: 0,
        acornsEarned: 0,
        endedEarly: true,
      }).catch(() => {});

      router.replace({
        pathname: '/(tabs)/room',
        params: {
          fromSession: '1',
          sessionId: sessionIdRef.current,
          minutes: '0',
          elapsedSeconds: String(elapsedSeconds),
          acorns: '0',
          endedEarly: '1',
          task: sessionTitle,
        },
      });
      return;
    }

    const actualMinutes = Math.floor(elapsedSeconds / 60);
    const plannedMinutes = Math.max(1, Math.round(totalMs / 60_000));
    const earnedAcorns = recordFocusProgress(actualMinutes);
    addBondXp(20);
    markDailyGoal('focused');

    if (endedEarly) {
      triggerLightHaptic();
    } else {
      triggerSuccessHaptic();
    }

    const completedAtIso = new Date(now).toISOString();
    endFocusLiveActivity({
      actualMinutes,
      acornsEarned: earnedAcorns,
      endedEarly,
    }).catch(() => {});

    try {
      await insertFocusSession({
        id: sessionIdRef.current,
        taskTitle: sessionTitle,
        activeStep: rawStep || null,
        mascotId,
        plannedMinutes,
        actualMinutes,
        acornsEarned: earnedAcorns,
        endedEarly,
        startedAt: startedAtIsoRef.current,
        completedAt: completedAtIso,
      });
    } catch (error) {
      console.warn('Could not persist focus session to SQLite:', error);
    }

    void syncDeskBuddyWidget();

    router.replace({
      pathname: '/(tabs)/room',
      params: {
        fromSession: '1',
        sessionId: sessionIdRef.current,
        minutes: String(actualMinutes),
        elapsedSeconds: String(elapsedSeconds),
        acorns: String(earnedAcorns),
        endedEarly: endedEarly ? '1' : '0',
        task: sessionTitle,
      },
    });
  };

  // Sync remaining time strictly from the absolute endsAt timestamp so backgrounding or locking stays exact.
  const syncClockFromTimestamp = () => {
    if (hasFinishedRef.current || isPaused || endsAtRef.current === null) return;
    const nextRemaining = Math.max(0, endsAtRef.current - Date.now());
    setRemainingMs(nextRemaining);
    if (nextRemaining <= 0) {
      completeSession(false);
    }
  };

  useEffect(() => {
    if (isPaused) return;
    syncClockFromTimestamp();
    const ticker = setInterval(syncClockFromTimestamp, 250);
    return () => clearInterval(ticker);
  }, [isPaused]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active') {
        syncClockFromTimestamp();
      }
    });
    return () => subscription.remove();
  }, [isPaused]);

  // Prevent accidental Android hardware back dismissal during an active focus session.
  useEffect(() => {
    const backSub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (hasFinishedRef.current) return false;
      setHelperNotice('Use Pause or Done early whenever you want to wrap up.');
      triggerLightHaptic();
      return true;
    });
    return () => backSub.remove();
  }, []);

  useEffect(() => {
    const elapsedRatio =
      totalDurationMs > 0
        ? Math.min(1, Math.max(0, (totalDurationMs - remainingMs) / totalDurationMs))
        : 1;

    if (reduceMotion) {
      progress.set(elapsedRatio);
      return;
    }

    progress.set(
      withTiming(elapsedRatio, {
        duration: 240,
        easing: Easing.linear,
      })
    );
  }, [progress, reduceMotion, remainingMs, totalDurationMs]);

  const animatedCircleProps = useAnimatedProps(() => ({
    strokeDashoffset: RING_CIRCUMFERENCE * (1 - progress.get()),
  }));

  const handleTogglePause = () => {
    if (hasFinishedRef.current) return;
    triggerLightHaptic();
    setHelperNotice(null);

    const now = Date.now();
    if (!isPaused) {
      const currentRemaining =
        endsAtRef.current !== null ? Math.max(0, endsAtRef.current - now) : remainingMs;
      pausedRemainingMsRef.current = currentRemaining;
      endsAtRef.current = null;
      setRemainingMs(currentRemaining);
      setIsPaused(true);
      updateFocusLiveActivity({
        endsAtMs: null,
        isPaused: true,
        remainingSeconds: Math.ceil(currentRemaining / 1000),
      }).catch(() => {});
      return;
    }

    endsAtRef.current = now + pausedRemainingMsRef.current;
    setIsPaused(false);
    updateFocusLiveActivity({
      endsAtMs: endsAtRef.current,
      isPaused: false,
      remainingSeconds: Math.ceil(pausedRemainingMsRef.current / 1000),
    }).catch(() => {});
  };

  const handleAddFiveMinutes = () => {
    if (hasFinishedRef.current) return;
    triggerSelectionHaptic();

    const now = Date.now();
    totalDurationMsRef.current += FIVE_MINUTES_MS;
    setTotalDurationMs(totalDurationMsRef.current);

    let nextRemaining = pausedRemainingMsRef.current;
    if (isPaused || endsAtRef.current === null) {
      pausedRemainingMsRef.current += FIVE_MINUTES_MS;
      nextRemaining = pausedRemainingMsRef.current;
      setRemainingMs(nextRemaining);
    } else {
      endsAtRef.current += FIVE_MINUTES_MS;
      nextRemaining = Math.max(0, endsAtRef.current - now);
      setRemainingMs(nextRemaining);
    }

    updateFocusLiveActivity({
      endsAtMs: endsAtRef.current,
      isPaused,
      remainingSeconds: Math.ceil(nextRemaining / 1000),
      statusMessage: '+5 min added',
    }).catch(() => {});

    setHelperNotice('+5 minutes added. Keep your rhythm going.');
  };

  const handleSelectSound = async (nextSound: SoundscapeId) => {
    if (paywallBusy) return;
    triggerSelectionHaptic();
    setHelperNotice(null);

    if (isProSoundscape(nextSound) && !isPro) {
      setPaywallBusy(true);
      const outcome = await presentProPaywall();
      setPaywallBusy(false);

      if (outcome === 'purchased' || outcome === 'restored') {
        setUnlockedProLocally(true);
        setSelectedSoundscape(nextSound);
        setHelperNotice('Tadstep Pro unlocked. Playing your soundscape now.');
        return;
      }

      if (outcome === 'cancelled') {
        setHelperNotice('No rush. Brown Noise is always free.');
        return;
      }

      setHelperNotice(PRO_PAYWALL_UNAVAILABLE_MESSAGE);
      return;
    }

    setSelectedSoundscape(nextSound);
  };

  const handleOpenParking = () => {
    triggerSelectionHaptic();
    setParkingError(null);
    setParkingOpen(true);
  };

  const handleCloseParking = () => {
    Keyboard.dismiss();
    setParkingError(null);
    setParkingOpen(false);
  };

  const handleSubmitParkedThought = async () => {
    if (parkingBusy) return;
    const trimmed = parkedThought.trim();
    if (!trimmed) {
      triggerLightHaptic();
      setParkingError('Type a quick thought to park it.');
      return;
    }

    setParkingBusy(true);
    setParkingError(null);

    try {
      await createTask({
        title: trimmed,
        bucket: 'brain_dump',
        energyLevel: 'medium',
      });
      Keyboard.dismiss();
      triggerLightHaptic();
      setParkedThought('');
      setParkingOpen(false);

      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      const nextToastKey = Date.now();
      setParkedToastKey(nextToastKey);
      toastTimerRef.current = setTimeout(() => {
        setParkedToastKey((current) => (current === nextToastKey ? null : current));
      }, 2400);
    } catch {
      setParkingError('Could not save that thought right now. Try again.');
    } finally {
      setParkingBusy(false);
    }
  };

  const handleDoneEarly = () => {
    completeSession(true);
  };

  const activeSoundLabel =
    SOUNDSCAPE_OPTIONS.find((item) => item.id === effectiveSoundscape)?.label ?? 'Off';

  const statusLine = isPaused
    ? 'Paused with zero guilt. Resume anytime or wrap up early.'
    : `${mascotName} is working quietly right beside you.`;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={[styles.topBar, { paddingHorizontal: horizontalPadding }]}>
        <View style={styles.topBarInner}>
          <Text style={typography.caption}>
            {isPaused ? 'Session paused' : 'Focusing together'}
          </Text>
          <View style={styles.plannedBadge}>
            <Text style={styles.plannedBadgeText} maxFontSizeMultiplier={1.2}>
              {Math.round(totalDurationMs / 60_000)}m window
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
          styles.scrollContent,
          { paddingHorizontal: horizontalPadding },
        ]}
      >
        <View style={styles.contentColumn}>
          {parkedToastKey !== null ? (
            <View accessibilityLiveRegion="polite" style={styles.parkedToast}>
              <MicroLottie
                key={parkedToastKey}
                name="acorn-pop"
                width={34}
                height={34}
              />
              <Text style={styles.parkedToastText}>Parked in Brain Dump</Text>
            </View>
          ) : null}

          <View style={styles.timerStageWrap}>
            <View pointerEvents="none" style={styles.mascotWell} />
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
                stroke={colors.sageCta}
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
            <Text style={styles.statusText}>{statusLine}</Text>
          </View>

          <View style={styles.focusCard}>
            <Text style={typography.caption}>
              {rawStep ? 'Active micro-step' : 'Focusing on'}
            </Text>
            <Text style={styles.focusStepText}>{rawStep || sessionTitle}</Text>
            {rawStep && rawTask ? (
              <Text style={typography.caption}>Task: {rawTask}</Text>
            ) : null}
          </View>

          <View style={styles.soundSection}>
            <View style={styles.soundHeaderRow}>
              <Text style={typography.caption}>
                {effectiveSoundscape === 'none'
                  ? 'Focus soundscape'
                  : `Playing: ${activeSoundLabel}`}
              </Text>
              {effectiveSoundscape !== 'none' ? (
                <MicroLottie
                  name="sound-wave"
                  width={48}
                  height={24}
                  playing={!isPaused}
                />
              ) : null}
            </View>
            <View style={styles.soundRow}>
              {SOUNDSCAPE_OPTIONS.map((option) => {
                const isSelected = effectiveSoundscape === option.id;
                const isLocked = option.requiresPro && !isPro;

                return (
                  <Pressable
                    key={option.id}
                    accessibilityRole="radio"
                    accessibilityLabel={
                      isLocked
                        ? `${option.label}, Tadstep Pro soundscape`
                        : `Focus soundscape ${option.label}`
                    }
                    accessibilityState={{ checked: isSelected }}
                    disabled={paywallBusy}
                    onPress={() => handleSelectSound(option.id)}
                    style={({ pressed }) => [
                      styles.soundPill,
                      isSelected ? styles.soundPillActive : null,
                      pressed ? styles.pillPressed : null,
                    ]}
                  >
                    <View style={styles.soundPillLead}>
                      {option.id === 'none' ? (
                        <VolumeX
                          size={15}
                          color={isSelected ? colors.textOnSage : colors.textEspresso}
                          strokeWidth={1.75}
                        />
                      ) : isLocked ? (
                        <Lock
                          size={14}
                          color={colors.textCocoa}
                          strokeWidth={1.85}
                        />
                      ) : (
                        <Volume2
                          size={15}
                          color={isSelected ? colors.textOnSage : colors.textEspresso}
                          strokeWidth={1.75}
                        />
                      )}
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.soundLabel,
                          isSelected ? styles.soundLabelActive : null,
                        ]}
                        maxFontSizeMultiplier={1.25}
                      >
                        {option.label}
                      </Text>
                    </View>
                    {isLocked ? (
                      <View style={styles.proLockTag}>
                        <Text style={styles.proLockText} maxFontSizeMultiplier={1.15}>
                          Pro
                        </Text>
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          </View>

          {helperNotice ? (
            <Text style={styles.helperNotice}>{helperNotice}</Text>
          ) : null}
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
              accessibilityLabel={isPaused ? 'Resume timer' : 'Pause timer'}
              onPress={handleTogglePause}
              style={({ pressed }) => [
                styles.secondaryButton,
                styles.flexButton,
                pressed ? styles.secondaryButtonPressed : null,
              ]}
            >
              {isPaused ? (
                <Play size={17} color={colors.textEspresso} strokeWidth={1.75} />
              ) : (
                <Pause size={17} color={colors.textEspresso} strokeWidth={1.75} />
              )}
              <Text style={styles.secondaryButtonText} maxFontSizeMultiplier={1.3}>
                {isPaused ? 'Resume' : 'Pause'}
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Add 5 minutes to timer"
              onPress={handleAddFiveMinutes}
              style={({ pressed }) => [
                styles.secondaryButton,
                styles.flexButton,
                pressed ? styles.secondaryButtonPressed : null,
              ]}
            >
              <Plus size={17} color={colors.textEspresso} strokeWidth={1.75} />
              <Text style={styles.secondaryButtonText} maxFontSizeMultiplier={1.3}>
                +5 min
              </Text>
            </Pressable>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Done early and collect acorns"
            onPress={handleDoneEarly}
            style={({ pressed }) => [
              styles.primaryButton,
              pressed ? styles.primaryButtonPressed : null,
            ]}
          >
            <Text style={typography.button} maxFontSizeMultiplier={1.35}>
              Done early
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Park a distracting thought in Brain Dump"
            onPress={handleOpenParking}
            style={({ pressed }) => [
              styles.parkingButton,
              pressed ? styles.pillPressed : null,
            ]}
          >
            <Inbox size={16} color={colors.textCocoa} strokeWidth={1.85} />
            <Text style={styles.parkingButtonText} maxFontSizeMultiplier={1.3}>
              Park a thought
            </Text>
          </Pressable>
        </View>
      </View>

      <Modal
        transparent
        animationType="fade"
        visible={parkingOpen}
        onRequestClose={handleCloseParking}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <Pressable
            accessibilityLabel="Close distraction parking lot"
            onPress={handleCloseParking}
            style={[StyleSheet.absoluteFill, styles.modalBackdrop]}
          />
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={typography.cardTitle}>Park a thought</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close parking lot"
                hitSlop={layout.hitSlop}
                onPress={handleCloseParking}
                style={({ pressed }) => [
                  styles.modalCloseButton,
                  pressed ? styles.pillPressed : null,
                ]}
              >
                <X size={19} color={colors.textEspresso} strokeWidth={1.85} />
              </Pressable>
            </View>

            <Text style={styles.modalSubtext}>
              Your timer keeps running. Drop the distraction here and handle it after this
              focus window.
            </Text>

            <TextInput
              accessibilityLabel="Distracting thought to save in Brain Dump"
              autoFocus
              value={parkedThought}
              onChangeText={(text) => {
                setParkedThought(text);
                if (parkingError) setParkingError(null);
              }}
              onSubmitEditing={handleSubmitParkedThought}
              placeholder="What popped into your head?"
              placeholderTextColor={colors.textCocoa}
              returnKeyType="done"
              maxLength={120}
              style={styles.modalInput}
            />

            {parkingError ? (
              <Text accessibilityRole="alert" style={styles.modalError}>
                {parkingError}
              </Text>
            ) : null}

            <View style={styles.modalActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cancel parking thought"
                onPress={handleCloseParking}
                style={({ pressed }) => [
                  styles.modalCancelButton,
                  pressed ? styles.pillPressed : null,
                ]}
              >
                <Text style={styles.secondaryButtonText} maxFontSizeMultiplier={1.25}>
                  Cancel
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Save thought to Brain Dump"
                disabled={parkingBusy}
                onPress={handleSubmitParkedThought}
                style={({ pressed }) => [
                  styles.modalSubmitButton,
                  pressed ? styles.primaryButtonPressed : null,
                ]}
              >
                <Text style={typography.button} maxFontSizeMultiplier={1.25}>
                  Park in Brain Dump
                </Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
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
    alignItems: 'center',
  },
  topBarInner: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  plannedBadge: {
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  plannedBadgeText: {
    ...typography.caption,
    color: colors.textEspresso,
    fontVariant: ['tabular-nums'],
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: spacing.xs,
    paddingBottom: spacing.lg,
  },
  contentColumn: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignItems: 'center',
    gap: spacing.base,
  },
  parkedToast: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
    backgroundColor: colors.surfacePaper,
    borderColor: colors.sageAccent,
    borderWidth: 1.5,
    borderRadius: radii.pill,
    paddingVertical: 4,
    paddingLeft: spacing.sm,
    paddingRight: spacing.base,
    boxShadow: shadows.elevated,
  },
  parkedToastText: {
    ...typography.caption,
    fontSize: 14,
    color: colors.textEspresso,
  },
  timerStageWrap: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  mascotWell: {
    position: 'absolute',
    width: RING_SIZE - 22,
    height: RING_SIZE - 22,
    borderRadius: radii.pill,
    backgroundColor: colors.mascotStage,
    borderColor: colors.borderLinen,
    borderWidth: 1,
  },
  svgRing: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  clockBlock: {
    alignItems: 'center',
    gap: spacing.xs + 2,
    marginTop: 2,
    paddingHorizontal: spacing.sm,
  },
  centeredText: {
    textAlign: 'center',
  },
  statusText: {
    ...typography.body,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textCocoa,
    textAlign: 'center',
  },
  focusCard: {
    width: '100%',
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    paddingHorizontal: spacing.gutter,
    paddingVertical: spacing.base,
    gap: spacing.xs + 1,
    boxShadow: shadows.elevated,
  },
  focusStepText: {
    ...typography.cardTitle,
    fontSize: 17,
    lineHeight: 23,
    color: colors.textEspresso,
  },
  soundSection: {
    width: '100%',
    gap: spacing.sm,
  },
  soundHeaderRow: {
    minHeight: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  soundRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm + 2,
  },
  soundPill: {
    flexBasis: '47%',
    flexGrow: 1,
    minHeight: layout.minTouchTarget,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    paddingHorizontal: spacing.md + 2,
  },
  soundPillLead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
    minWidth: 0,
  },
  soundPillActive: {
    backgroundColor: colors.sageCta,
    borderColor: colors.sageCta,
  },
  pillPressed: {
    opacity: 0.82,
  },
  soundLabel: {
    ...typography.caption,
    fontSize: 13,
    color: colors.textEspresso,
    flexShrink: 1,
  },
  soundLabelActive: {
    color: colors.textOnSage,
  },
  proLockTag: {
    backgroundColor: colors.terracotta,
    borderRadius: radii.pill,
    paddingHorizontal: 7,
    paddingVertical: 2,
    flexShrink: 0,
  },
  proLockText: {
    ...typography.caption,
    fontSize: 11,
    lineHeight: 14,
    color: colors.textOnTerracotta,
  },
  helperNotice: {
    ...typography.caption,
    color: colors.textCocoa,
    textAlign: 'center',
    paddingHorizontal: spacing.md,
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
  secondaryButton: {
    minHeight: layout.minTouchTarget,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.base,
  },
  secondaryButtonPressed: {
    backgroundColor: colors.borderLinen,
  },
  secondaryButtonText: {
    ...typography.button,
    fontSize: 15,
    color: colors.textEspresso,
  },
  parkingButton: {
    minHeight: 44,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.base,
  },
  parkingButtonText: {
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
    backgroundColor: 'rgba(46, 38, 32, 0.40)',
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
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalCloseButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    marginRight: -12,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSubtext: {
    ...typography.body,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textCocoa,
  },
  modalInput: {
    ...typography.body,
    minHeight: 52,
    backgroundColor: colors.canvas,
    borderColor: colors.sageCta,
    borderWidth: 1.5,
    borderRadius: radii.input,
    borderCurve: 'continuous',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    color: colors.textEspresso,
  },
  modalError: {
    ...typography.caption,
    color: colors.errorClay,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  modalCancelButton: {
    minHeight: layout.minTouchTarget,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    paddingHorizontal: spacing.base,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSubmitButton: {
    flex: 1,
    minHeight: layout.minTouchTarget,
    borderRadius: radii.pill,
    backgroundColor: colors.sageCta,
    paddingHorizontal: spacing.base,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
