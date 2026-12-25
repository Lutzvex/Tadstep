import { router } from 'expo-router';
import {
  ChevronLeft,
  Keyboard as KeyboardIcon,
  Mic,
  Settings,
  Sparkles,
  Square,
} from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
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
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { MascotStage, type MascotMood } from '@/components/MascotStage';
import { TactileLottie } from '../../components/TactileLottie';
import {
  type MicroStep,
  normalizeTaskKey,
  upsertCachedTaskBreakdown,
} from '@/db/schema';
import { createTask } from '@/db/tasks';
import {
  resolveTaskBreakdown,
  type TaskBreakdownResult,
} from '@/services/microStepApi';
import {
  abortVoiceListening,
  getVoicePermissionStatus,
  isVoiceInputSupported,
  requestVoicePermission,
  startVoiceListening,
  stopVoiceListening,
  subscribeVoiceEvents,
  type VoicePermissionStatus,
} from '@/services/voiceInput';
import { useCompanionStore } from '@/store/useCompanionStore';
import { colors, layout, radii, shadows, spacing, typography } from '@/theme/tokens';
import {
  triggerLightHaptic,
  triggerSelectionHaptic,
  triggerSuccessHaptic,
} from '@/utils/haptics';
import { useEffectiveReducedMotion } from '@/utils/motion';

const STARTER_CHIPS: readonly string[] = [
  'Clear my desk',
  'Start my study notes',
  'Reply to overdue messages',
];

const INITIAL_PERMISSION: VoicePermissionStatus = {
  granted: false,
  canAskAgain: true,
  status: 'undetermined',
};

function ensureThreeSteps(steps: MicroStep[]): MicroStep[] {
  const trimmed = steps.slice(0, 3);

  if (trimmed.length >= 3) {
    return trimmed;
  }

  const padded: MicroStep[] = [...trimmed];
  if (padded.length === 0) {
    padded.push({
      id: 'aha-1',
      label: 'Bring out only the single item or tab needed to begin right now.',
      estimatedMinutes: 2,
    });
  }
  if (padded.length === 1) {
    padded.push({
      id: 'aha-2',
      label: 'Spend two calm minutes on the smallest visible piece, with full permission to stop.',
      estimatedMinutes: 2,
    });
  }
  if (padded.length === 2) {
    padded.push({
      id: 'aha-3',
      label: 'Pause, breathe, and decide whether to keep going or stop on a win.',
      estimatedMinutes: 2,
    });
  }

  return padded;
}

function mapVoiceErrorNotice(code: string): string | null {
  switch (code) {
    case 'aborted':
      return null;
    case 'no-speech':
    case 'speech-timeout':
      return 'Did not catch speech that time. Tap the mic again or type below.';
    case 'network':
      return 'Speech recognition had a brief hiccup. Try again or type below.';
    case 'audio-capture':
    case 'interrupted':
      return 'Could not hear the microphone clearly. Try again or type below.';
    default:
      return 'Voice capture paused. Try again or switch to typing below.';
  }
}

export default function OnboardingAhaScreen() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reducedMotion = useEffectiveReducedMotion();
  const voiceSupported = isVoiceInputSupported();

  const mascotId = useCompanionStore((state) => state.mascotId);
  const mascotName = useCompanionStore((state) => state.mascotName);
  const energyLevel = useCompanionStore((state) => state.energyLevel);
  const setFirstWinTitle = useCompanionStore((state) => state.setFirstWinTitle);

  const [inputMode, setInputMode] = useState<'voice' | 'text'>(
    voiceSupported ? 'voice' : 'text'
  );
  const [thoughtText, setThoughtText] = useState('');
  const [permission, setPermission] =
    useState<VoicePermissionStatus>(INITIAL_PERMISSION);
  const [isListening, setIsListening] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [result, setResult] = useState<TaskBreakdownResult | null>(null);
  const [revealBurstKey, setRevealBurstKey] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(
    voiceSupported
      ? null
      : 'Voice capture activates in the store build. Type or tap a starter below to try it now.'
  );

  const isClosingRef = useRef(false);
  const baseTranscriptRef = useRef('');
  const latestTranscriptRef = useRef('');
  const savedTaskKeyRef = useRef<string | null>(null);

  const pulseScale = useSharedValue(1);
  const pulseOpacity = useSharedValue(0);

  const horizontalPadding =
    width >= layout.tabletBreakpoint ? layout.tabletGutter : layout.screenGutter;
  const safeName = mascotName.trim() || (mascotId === 'capybara' ? 'Bara' : 'Hazel');

  const refreshPermission = useCallback(async () => {
    if (!voiceSupported || isClosingRef.current) return;
    const status = await getVoicePermissionStatus();
    if (!isClosingRef.current) {
      setPermission(status);
    }
  }, [voiceSupported]);

  useEffect(() => {
    isClosingRef.current = false;

    if (!voiceSupported) {
      return () => {
        isClosingRef.current = true;
        abortVoiceListening();
      };
    }

    refreshPermission();

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active' && !isClosingRef.current) {
        refreshPermission();
      }
    });

    const unsubscribe = subscribeVoiceEvents({
      onStart: () => {
        if (isClosingRef.current) return;
        setIsListening(true);
        setNotice(null);
      },
      onEnd: () => {
        if (isClosingRef.current) return;
        setIsListening(false);
      },
      onResult: (spokenText, isFinal) => {
        if (isClosingRef.current) return;
        const cleaned = spokenText.trim();
        if (!cleaned) return;

        const base = baseTranscriptRef.current;
        const combined = base ? `${base} ${cleaned}` : cleaned;
        latestTranscriptRef.current = combined;
        setThoughtText(combined);

        if (isFinal) {
          baseTranscriptRef.current = combined;
        }
      },
      onError: (code) => {
        if (isClosingRef.current) return;
        setIsListening(false);

        if (code === 'not-allowed' || code === 'service-not-allowed') {
          refreshPermission();
          setNotice(
            'Microphone access is off in device settings. Open Settings or type below instead.'
          );
          return;
        }

        const msg = mapVoiceErrorNotice(code);
        if (msg) {
          setNotice(msg);
        }
      },
    });

    return () => {
      isClosingRef.current = true;
      appStateSub.remove();
      unsubscribe();
      abortVoiceListening();
    };
  }, [refreshPermission, voiceSupported]);

  useEffect(() => {
    if (!isListening || reducedMotion) {
      cancelAnimation(pulseScale);
      cancelAnimation(pulseOpacity);
      pulseScale.set(1);
      pulseOpacity.set(0);
      return;
    }

    pulseScale.set(1);
    pulseOpacity.set(0.45);
    pulseScale.set(
      withRepeat(
        withTiming(1.42, { duration: 1100, easing: Easing.out(Easing.quad) }),
        -1,
        false
      )
    );
    pulseOpacity.set(
      withRepeat(
        withTiming(0, { duration: 1100, easing: Easing.out(Easing.quad) }),
        -1,
        false
      )
    );
  }, [isListening, pulseOpacity, pulseScale, reducedMotion]);

  const pulseHaloStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.get() }],
    opacity: pulseOpacity.get(),
  }));

  const stopAnyVoiceSession = useCallback(() => {
    abortVoiceListening();
    setIsListening(false);
  }, []);

  const handleGenerateSteps = useCallback(
    async (rawInput: string) => {
      if (isGenerating || isClosingRef.current) return;
      const trimmed = rawInput.trim();
      if (!trimmed) {
        triggerLightHaptic();
        setNotice('Speak, type, or tap one starter chip so we can shrink it down.');
        return;
      }

      Keyboard.dismiss();
      stopAnyVoiceSession();
      setNotice(null);
      setIsGenerating(true);
      setThoughtText(trimmed);

      const resolved = await resolveTaskBreakdown({
        task: trimmed,
        mascotId,
        mascotName: safeName,
        preferLiveAi: true,
      });

      if (isClosingRef.current) return;

      const normalizedSteps = ensureThreeSteps(resolved.steps);
      setResult({
        ...resolved,
        steps: normalizedSteps,
      });
      setRevealBurstKey(Date.now());
      setIsGenerating(false);
      triggerSuccessHaptic();
    },
    [isGenerating, mascotId, safeName, stopAnyVoiceSession]
  );

  const handleMicPress = async () => {
    if (isGenerating || isSaving) return;

    if (!voiceSupported) {
      triggerSelectionHaptic();
      setInputMode('text');
      setNotice(
        'Voice capture activates in the store build. Type or tap a starter below to try it now.'
      );
      return;
    }

    if (isListening) {
      triggerLightHaptic();
      stopVoiceListening();
      setIsListening(false);
      return;
    }

    setNotice(null);
    let currentPerm = permission;
    if (!currentPerm.granted) {
      currentPerm = await requestVoicePermission();
      if (isClosingRef.current) return;
      setPermission(currentPerm);

      if (!currentPerm.granted) {
        triggerLightHaptic();
        setNotice(
          currentPerm.canAskAgain
            ? 'Tap Allow when prompted, or switch to typing below anytime.'
            : 'Microphone access is off in device settings. Open Settings or type below.'
        );
        return;
      }
    }

    Keyboard.dismiss();
    baseTranscriptRef.current = thoughtText.trim();
    latestTranscriptRef.current = thoughtText.trim();

    const started = startVoiceListening();
    if (started) {
      triggerLightHaptic();
      setIsListening(true);
    } else {
      setNotice('Could not start voice capture right now. Switch to typing below.');
    }
  };

  const handleSwitchToText = () => {
    triggerSelectionHaptic();
    stopAnyVoiceSession();
    setNotice(null);
    setInputMode('text');
  };

  const handleSwitchToVoice = () => {
    triggerSelectionHaptic();
    Keyboard.dismiss();
    setNotice(null);
    setInputMode('voice');
  };

  const handleTapStarter = (starter: string) => {
    triggerSelectionHaptic();
    baseTranscriptRef.current = starter;
    latestTranscriptRef.current = starter;
    void handleGenerateSteps(starter);
  };

  const handleClearVoiceTranscript = () => {
    triggerSelectionHaptic();
    if (isListening) {
      abortVoiceListening();
      setIsListening(false);
    }
    setThoughtText('');
    baseTranscriptRef.current = '';
    latestTranscriptRef.current = '';
    setNotice(null);
  };

  const handleTryAnother = () => {
    triggerSelectionHaptic();
    stopAnyVoiceSession();
    setResult(null);
    setRevealBurstKey(null);
    setThoughtText('');
    baseTranscriptRef.current = '';
    latestTranscriptRef.current = '';
    setNotice(null);
  };

  useEffect(() => {
    if (revealBurstKey === null) return;
    const timeout = setTimeout(() => {
      setRevealBurstKey((current) =>
        current === revealBurstKey ? null : current
      );
    }, 1600);
    return () => clearTimeout(timeout);
  }, [revealBurstKey]);

  const handleOpenDeviceSettings = async () => {
    triggerSelectionHaptic();
    try {
      await Linking.openSettings();
    } catch {
      setNotice('Open your device Settings app to allow microphone access for Tadstep.');
    }
  };

  const handleBack = () => {
    triggerSelectionHaptic();
    isClosingRef.current = true;
    abortVoiceListening();
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/(onboarding)/analysis');
  };

  const handleSkip = () => {
    triggerSelectionHaptic();
    isClosingRef.current = true;
    abortVoiceListening();
    router.push('/(onboarding)/commitment');
  };

  const handleSaveFirstWin = async () => {
    if (!result || isSaving) return;
    setIsSaving(true);
    stopAnyVoiceSession();

    const taskKey = normalizeTaskKey(result.taskTitle);
    try {
      if (taskKey && savedTaskKeyRef.current !== taskKey) {
        await createTask({
          title: result.taskTitle,
          bucket: 'top_3',
          energyLevel,
        });
        savedTaskKeyRef.current = taskKey;
      }

      await upsertCachedTaskBreakdown({
        rawTask: result.taskTitle,
        steps: result.steps,
        source: result.source === 'ai' ? 'ai' : 'cache',
      });
      setFirstWinTitle(result.taskTitle);
    } catch {
      // Keep onboarding moving smoothly even if SQLite write fails temporarily.
      setFirstWinTitle(result.taskTitle);
    }

    if (isClosingRef.current) return;
    setIsSaving(false);
    triggerSuccessHaptic();
    isClosingRef.current = true;
    abortVoiceListening();
    router.push('/(onboarding)/commitment');
  };

  const mascotMood: MascotMood = isGenerating
    ? 'thinking'
    : result
      ? 'celebrating'
      : isListening
        ? 'petted'
        : 'idle';

  const canGenerateFromInput = thoughtText.trim().length > 0 && !isGenerating;
  const isMicPermanentlyDenied =
    voiceSupported && !permission.granted && !permission.canAskAgain;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      {revealBurstKey !== null ? (
        <View pointerEvents="none" style={styles.revealBurstOverlay}>
          <TactileLottie
            key={revealBurstKey}
            preset="acorn-celebrate"
            size={156}
            hideWhenReducedMotion
            onFinish={() => setRevealBurstKey(null)}
          />
        </View>
      ) : null}
      <View style={[styles.topBar, { paddingHorizontal: horizontalPadding }]}>
        <View style={styles.topBarInner}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={layout.hitSlop}
            onPress={handleBack}
            style={({ pressed }) => [
              styles.backButton,
              pressed ? styles.pressedOpacity : null,
            ]}
          >
            <ChevronLeft size={22} color={colors.textEspresso} strokeWidth={1.85} />
          </Pressable>

          <Text style={typography.caption}>First gentle win</Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Skip this step"
            hitSlop={layout.hitSlop}
            onPress={handleSkip}
            style={({ pressed }) => [
              styles.skipButton,
              pressed ? styles.pressedOpacity : null,
            ]}
          >
            <Text style={styles.skipText} maxFontSizeMultiplier={1.2}>
              Skip
            </Text>
          </Pressable>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={styles.scrollView}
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
            <View style={styles.heroBlock}>
              <MascotStage mascotId={mascotId} mood={mascotMood} size="sm" />
              <Text style={[typography.display, styles.centeredText]}>
                {result
                  ? 'Here is your first gentle win'
                  : 'Empty your head in 30 seconds'}
              </Text>
              <Text style={styles.subtitle}>
                {result
                  ? result.mascotOpener
                  : `Say or type one thing lingering on your mind. ${safeName} will shrink it into 3 tiny steps.`}
              </Text>
            </View>

            {isGenerating ? (
              <View style={styles.loadingCard}>
                <ActivityIndicator size="small" color={colors.sageCta} />
                <Text style={styles.loadingText}>
                  {safeName} is turning that into 3 tiny steps...
                </Text>
              </View>
            ) : result ? (
              <View style={styles.resultCard}>
                <View style={styles.resultHeader}>
                  <View style={styles.winBadge}>
                    <Sparkles size={13} color={colors.textOnTerracotta} strokeWidth={2} />
                    <Text style={styles.winBadgeText} maxFontSizeMultiplier={1.2}>
                      Ready in Tasks
                    </Text>
                  </View>
                  <Text style={typography.sectionTitle}>{result.taskTitle}</Text>
                </View>

                <View style={styles.stepsList}>
                  {result.steps.map((step, index) => (
                    <View
                      key={step.id}
                      style={[
                        styles.stepRow,
                        index > 0 ? styles.stepRowDivider : null,
                      ]}
                    >
                      <View style={styles.stepNumCircle}>
                        <Text style={styles.stepNumText}>{index + 1}</Text>
                      </View>
                      <View style={styles.stepCopy}>
                        <Text style={styles.stepLabel}>{step.label}</Text>
                        <Text style={styles.stepDuration}>
                          About {step.estimatedMinutes}{' '}
                          {step.estimatedMinutes === 1 ? 'min' : 'mins'}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Try a different thought"
                  onPress={handleTryAnother}
                  style={({ pressed }) => [
                    styles.tryAnotherLink,
                    pressed ? styles.pressedOpacity : null,
                  ]}
                >
                  <Text style={styles.tryAnotherText} maxFontSizeMultiplier={1.2}>
                    Try a different thought
                  </Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.captureBlock}>
                {inputMode === 'voice' ? (
                  <View style={styles.voiceCard}>
                    <View style={styles.micStage}>
                      <Animated.View
                        pointerEvents="none"
                        style={[styles.micPulseHalo, pulseHaloStyle]}
                      />
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={
                          isListening
                            ? 'Stop recording thought'
                            : 'Tap microphone to speak a thought'
                        }
                        onPress={handleMicPress}
                        style={({ pressed }) => [
                          styles.micButton,
                          isListening ? styles.micButtonActive : null,
                          pressed ? styles.pressedOpacity : null,
                        ]}
                      >
                        {isListening ? (
                          <Square size={26} color={colors.textOnSage} fill={colors.textOnSage} />
                        ) : (
                          <Mic size={30} color={colors.textOnSage} strokeWidth={2} />
                        )}
                      </Pressable>
                    </View>

                    <Text style={styles.micStatusText}>
                      {isListening
                        ? 'Listening... tap stop when done'
                        : 'Tap the mic and say whatever is on your mind'}
                    </Text>

                    {thoughtText.trim().length > 0 ? (
                      <View style={styles.transcriptPreview}>
                        <View style={styles.transcriptHeaderRow}>
                          <Text style={styles.transcriptLabel}>Captured thought</Text>
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Clear captured thought"
                            hitSlop={8}
                            onPress={handleClearVoiceTranscript}
                            style={({ pressed }) => [
                              styles.clearTranscriptButton,
                              pressed ? styles.pressedOpacity : null,
                            ]}
                          >
                            <Text
                              style={styles.clearTranscriptText}
                              maxFontSizeMultiplier={1.2}
                            >
                              Clear
                            </Text>
                          </Pressable>
                        </View>
                        <Text style={styles.transcriptValue}>{thoughtText}</Text>
                      </View>
                    ) : null}

                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Prefer to type?"
                      onPress={handleSwitchToText}
                      style={({ pressed }) => [
                        styles.modeTogglePill,
                        pressed ? styles.pressedOpacity : null,
                      ]}
                    >
                      <KeyboardIcon size={15} color={colors.sageCta} strokeWidth={1.9} />
                      <Text style={styles.modeToggleText} maxFontSizeMultiplier={1.2}>
                        Prefer to type?
                      </Text>
                    </Pressable>
                  </View>
                ) : (
                  <View style={styles.textCard}>
                    <Text style={styles.fieldLabel}>What is sitting on your mind?</Text>
                    <TextInput
                      accessibilityLabel="Type one task or thought on your mind"
                      value={thoughtText}
                      onChangeText={(value) => {
                        setThoughtText(value);
                        baseTranscriptRef.current = value;
                        latestTranscriptRef.current = value;
                        if (notice) setNotice(null);
                      }}
                      onSubmitEditing={() => {
                        void handleGenerateSteps(thoughtText);
                      }}
                      placeholder="Example: Answer my inbox or clear my desk"
                      placeholderTextColor={colors.textCocoa}
                      multiline
                      maxLength={240}
                      returnKeyType="done"
                      blurOnSubmit
                      style={styles.textInput}
                    />

                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Break into 3 tiny steps"
                      disabled={!canGenerateFromInput}
                      onPress={() => {
                        void handleGenerateSteps(thoughtText);
                      }}
                      style={({ pressed }) => [
                        styles.inlineSubmitButton,
                        !canGenerateFromInput ? styles.buttonDisabled : null,
                        pressed ? styles.primaryButtonPressed : null,
                      ]}
                    >
                      <Text style={typography.button} maxFontSizeMultiplier={1.2}>
                        Break into 3 tiny steps
                      </Text>
                    </Pressable>

                    {voiceSupported ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Use microphone instead"
                        onPress={handleSwitchToVoice}
                        style={({ pressed }) => [
                          styles.modeTogglePill,
                          pressed ? styles.pressedOpacity : null,
                        ]}
                      >
                        <Mic size={15} color={colors.sageCta} strokeWidth={1.9} />
                        <Text style={styles.modeToggleText} maxFontSizeMultiplier={1.2}>
                          Use microphone instead
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                )}

                {notice ? (
                  <View accessibilityLiveRegion="polite" style={styles.warmNoticeCard}>
                    <Text style={styles.warmNoticeText}>{notice}</Text>
                    {isMicPermanentlyDenied ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Open device Settings"
                        onPress={handleOpenDeviceSettings}
                        style={({ pressed }) => [
                          styles.settingsPill,
                          pressed ? styles.pressedOpacity : null,
                        ]}
                      >
                        <Settings size={14} color={colors.sageCta} strokeWidth={1.9} />
                        <Text style={styles.settingsPillText} maxFontSizeMultiplier={1.2}>
                          Open device Settings
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                ) : null}

                <View style={styles.startersSection}>
                  <Text style={styles.startersHeading}>Or tap a quick starter</Text>
                  <View style={styles.startersRow}>
                    {STARTER_CHIPS.map((starter) => (
                      <Pressable
                        key={starter}
                        accessibilityRole="button"
                        accessibilityLabel={`Try starter: ${starter}`}
                        onPress={() => handleTapStarter(starter)}
                        style={({ pressed }) => [
                          styles.starterChip,
                          pressed ? styles.pressedOpacity : null,
                        ]}
                      >
                        <Text style={styles.starterChipText} maxFontSizeMultiplier={1.2}>
                          {starter}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {result ? (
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
              accessibilityLabel="Save my first win"
              accessibilityState={{ busy: isSaving, disabled: isSaving }}
              disabled={isSaving}
              onPress={() => {
                void handleSaveFirstWin();
              }}
              style={({ pressed }) => [
                styles.primaryButton,
                isSaving ? styles.buttonDisabled : null,
                pressed ? styles.primaryButtonPressed : null,
              ]}
            >
              {isSaving ? (
                <ActivityIndicator size="small" color={colors.textOnSage} />
              ) : (
                <Text style={typography.button} maxFontSizeMultiplier={1.2}>
                  Save my first win
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      ) : inputMode === 'voice' && canGenerateFromInput ? (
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
              accessibilityLabel="Turn into 3 tiny steps"
              onPress={() => {
                void handleGenerateSteps(thoughtText);
              }}
              style={({ pressed }) => [
                styles.primaryButton,
                pressed ? styles.primaryButtonPressed : null,
              ]}
            >
              <Text style={typography.button} maxFontSizeMultiplier={1.2}>
                Turn into 3 tiny steps
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  revealBurstOverlay: {
    position: 'absolute',
    top: 64,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 20,
  },
  flex: {
    flex: 1,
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
  },
  backButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipButton: {
    minHeight: 44,
    minWidth: 48,
    paddingHorizontal: spacing.sm,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  skipText: {
    ...typography.caption,
    fontSize: 14,
    color: colors.textCocoa,
  },
  pressedOpacity: {
    opacity: 0.8,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
  },
  contentColumn: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    gap: spacing.lg,
  },
  heroBlock: {
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  centeredText: {
    textAlign: 'center',
  },
  subtitle: {
    ...typography.body,
    fontSize: 15,
    lineHeight: 22,
    color: colors.textCocoa,
    textAlign: 'center',
  },
  loadingCard: {
    backgroundColor: colors.mascotStage,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.md,
  },
  loadingText: {
    ...typography.body,
    fontSize: 15,
    color: colors.textEspresso,
    textAlign: 'center',
  },
  captureBlock: {
    gap: spacing.lg,
  },
  voiceCard: {
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.composer,
    borderCurve: 'continuous',
    padding: spacing.gutter,
    alignItems: 'center',
    gap: spacing.md,
    boxShadow: shadows.elevated,
  },
  micStage: {
    width: 108,
    height: 108,
    alignItems: 'center',
    justifyContent: 'center',
  },
  micPulseHalo: {
    position: 'absolute',
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: colors.sageAccent,
  },
  micButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.sageCta,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: shadows.elevated,
  },
  micButtonActive: {
    backgroundColor: colors.sageCtaPressed,
  },
  micStatusText: {
    ...typography.body,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textCocoa,
    textAlign: 'center',
  },
  transcriptPreview: {
    width: '100%',
    backgroundColor: colors.canvas,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.input,
    borderCurve: 'continuous',
    padding: spacing.md,
    gap: spacing.xs + 2,
  },
  transcriptHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  transcriptLabel: {
    ...typography.caption,
    color: colors.sageCta,
  },
  clearTranscriptButton: {
    minHeight: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearTranscriptText: {
    ...typography.caption,
    fontSize: 13,
    color: colors.textEspresso,
  },
  transcriptValue: {
    ...typography.body,
    fontSize: 15,
    lineHeight: 21,
    color: colors.textEspresso,
  },
  textCard: {
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.composer,
    borderCurve: 'continuous',
    padding: spacing.gutter,
    gap: spacing.md,
    boxShadow: shadows.elevated,
  },
  fieldLabel: {
    ...typography.caption,
    color: colors.textEspresso,
  },
  textInput: {
    ...typography.body,
    minHeight: 84,
    textAlignVertical: 'top',
    backgroundColor: colors.canvas,
    borderColor: colors.sageCta,
    borderWidth: 1.5,
    borderRadius: radii.input,
    borderCurve: 'continuous',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    color: colors.textEspresso,
  },
  inlineSubmitButton: {
    minHeight: 54,
    borderRadius: radii.pill,
    backgroundColor: colors.sageCta,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  modeTogglePill: {
    minHeight: 44,
    paddingHorizontal: spacing.base,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
    alignSelf: 'center',
  },
  modeToggleText: {
    ...typography.caption,
    fontSize: 14,
    color: colors.textEspresso,
  },
  warmNoticeCard: {
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.input,
    borderCurve: 'continuous',
    padding: spacing.md,
    gap: spacing.sm,
    alignItems: 'flex-start',
  },
  warmNoticeText: {
    ...typography.caption,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textEspresso,
  },
  settingsPill: {
    minHeight: 44,
    borderRadius: radii.pill,
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  settingsPillText: {
    ...typography.caption,
    fontSize: 13,
    color: colors.sageCta,
  },
  startersSection: {
    gap: spacing.sm,
  },
  startersHeading: {
    ...typography.caption,
    color: colors.textCocoa,
    textAlign: 'center',
  },
  startersRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  starterChip: {
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.base,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  starterChipText: {
    ...typography.caption,
    fontSize: 14,
    color: colors.textEspresso,
  },
  resultCard: {
    backgroundColor: colors.surfacePaper,
    borderColor: colors.sageAccent,
    borderWidth: 1.5,
    borderRadius: radii.composer,
    borderCurve: 'continuous',
    padding: spacing.gutter,
    gap: spacing.md,
    boxShadow: shadows.elevated,
  },
  resultHeader: {
    gap: spacing.xs + 2,
    alignItems: 'flex-start',
  },
  winBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.terracotta,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
  },
  winBadgeText: {
    ...typography.caption,
    fontSize: 12,
    color: colors.textOnTerracotta,
  },
  stepsList: {
    gap: spacing.sm,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingTop: spacing.xs,
  },
  stepRowDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.borderLinen,
    paddingTop: spacing.md,
  },
  stepNumCircle: {
    width: 26,
    height: 26,
    borderRadius: radii.pill,
    backgroundColor: colors.sageCta,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepNumText: {
    ...typography.caption,
    fontSize: 13,
    color: colors.textOnSage,
  },
  stepCopy: {
    flex: 1,
    gap: 2,
  },
  stepLabel: {
    ...typography.body,
    fontSize: 15,
    lineHeight: 21,
    color: colors.textEspresso,
  },
  stepDuration: {
    ...typography.caption,
    fontSize: 12,
    color: colors.sageCta,
  },
  tryAnotherLink: {
    minHeight: 44,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.base,
  },
  tryAnotherText: {
    ...typography.caption,
    fontSize: 14,
    color: colors.sageCta,
  },
  footer: {
    paddingTop: spacing.md,
    backgroundColor: colors.canvas,
    borderTopColor: colors.borderLinen,
    borderTopWidth: 1,
    alignItems: 'center',
  },
  footerInner: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
  },
  primaryButton: {
    minHeight: 54,
    borderRadius: radii.pill,
    backgroundColor: colors.sageCta,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    boxShadow: shadows.elevated,
  },
  primaryButtonPressed: {
    backgroundColor: colors.sageCtaPressed,
  },
  buttonDisabled: {
    opacity: 0.55,
  },
});
