import { Mic, MicOff, Settings, Square, X } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { MicroLottie } from '@/components/MicroLottie';
import type { TaskBucket } from '@/db/tasks';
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
import { colors, layout, radii, shadows, spacing, typography } from '@/theme/tokens';
import {
  triggerLightHaptic,
  triggerSelectionHaptic,
  triggerSuccessHaptic,
} from '@/utils/haptics';
import { useEffectiveReducedMotion } from '@/utils/motion';

export interface VoiceBrainDumpModalProps {
  visible: boolean;
  isTopThreeFull: boolean;
  onClose: () => void;
  onFallbackToTyping: () => void;
  onSaveTask: (title: string, targetBucket: TaskBucket) => Promise<void> | void;
}

const INITIAL_PERMISSION: VoicePermissionStatus = {
  granted: false,
  canAskAgain: true,
  status: 'undetermined',
};

function mapRecognitionErrorNotice(code: string): string | null {
  switch (code) {
    case 'aborted':
      return null;
    case 'no-speech':
    case 'speech-timeout':
      return 'Did not catch any speech that time. Tap the mic to try again.';
    case 'network':
      return 'Speech recognition had a brief connection hiccup. Tap the mic to try again.';
    case 'busy':
    case 'too-many-requests':
      return 'Voice recognition is catching up right now. Wait a moment and try again.';
    case 'audio-capture':
    case 'interrupted':
      return 'Could not hear the microphone clearly. Tap the mic to try again or edit below.';
    default:
      return 'Voice capture paused. Tap the mic to try again or type below.';
  }
}

export function VoiceBrainDumpModal({
  visible,
  isTopThreeFull,
  onClose,
  onFallbackToTyping,
  onSaveTask,
}: VoiceBrainDumpModalProps) {
  const reducedMotion = useEffectiveReducedMotion();
  const isSupported = isVoiceInputSupported();

  const [permission, setPermission] = useState<VoicePermissionStatus>(INITIAL_PERMISSION);
  const [isCheckingPermission, setIsCheckingPermission] = useState(false);
  const [isRequestingPermission, setIsRequestingPermission] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [targetBucket, setTargetBucket] = useState<TaskBucket>('brain_dump');
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const baseTranscriptRef = useRef('');
  const transcriptRef = useRef('');
  const isClosingRef = useRef(false);

  const refreshPermission = useCallback(async () => {
    if (!isSupported) return;
    setIsCheckingPermission(true);
    const next = await getVoicePermissionStatus();
    if (!isClosingRef.current) {
      setPermission(next);
      setIsCheckingPermission(false);
    }
  }, [isSupported]);

  const beginListening = useCallback(() => {
    if (isClosingRef.current || !isSupported) return;
    Keyboard.dismiss();
    baseTranscriptRef.current = transcriptRef.current.trim();
    setVoiceNotice(null);

    const started = startVoiceListening();
    if (started) {
      triggerLightHaptic();
      setIsListening(true);
    } else {
      setIsListening(false);
      setVoiceNotice('Could not start voice capture right now. Tap Try again or type below.');
    }
  }, [isSupported]);

  useEffect(() => {
    if (!visible) {
      isClosingRef.current = true;
      abortVoiceListening();
      setIsListening(false);
      return;
    }

    isClosingRef.current = false;
    baseTranscriptRef.current = '';
    transcriptRef.current = '';
    setTranscript('');
    setTargetBucket('brain_dump');
    setVoiceNotice(null);
    setIsListening(false);
    setIsSaving(false);

    if (!isSupported) {
      return;
    }

    refreshPermission();

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active' && !isClosingRef.current) {
        refreshPermission();
      }
    });

    const unsubscribeEvents = subscribeVoiceEvents({
      onStart: () => {
        if (isClosingRef.current) return;
        setIsListening(true);
        setVoiceNotice(null);
      },
      onEnd: () => {
        if (isClosingRef.current) return;
        setIsListening(false);
      },
      onResult: (spokenText, isFinal) => {
        if (isClosingRef.current) return;
        const cleanedSpoken = spokenText.trim();
        if (!cleanedSpoken) return;

        const base = baseTranscriptRef.current;
        const combined = base ? `${base} ${cleanedSpoken}` : cleanedSpoken;
        transcriptRef.current = combined;
        setTranscript(combined);

        if (isFinal) {
          baseTranscriptRef.current = combined;
        }
      },
      onError: (code) => {
        if (isClosingRef.current) return;
        setIsListening(false);

        if (code === 'not-allowed' || code === 'service-not-allowed') {
          refreshPermission();
          return;
        }

        const friendlyNotice = mapRecognitionErrorNotice(code);
        if (friendlyNotice) {
          setVoiceNotice(friendlyNotice);
        }
      },
    });

    return () => {
      isClosingRef.current = true;
      abortVoiceListening();
      unsubscribeEvents();
      appStateSub.remove();
    };
  }, [isSupported, refreshPermission, visible]);

  const handleCloseModal = () => {
    if (isSaving) return;
    isClosingRef.current = true;
    abortVoiceListening();
    Keyboard.dismiss();
    setIsListening(false);
    triggerSelectionHaptic();
    onClose();
  };

  const handleFallbackToTyping = () => {
    if (isSaving) return;
    isClosingRef.current = true;
    abortVoiceListening();
    Keyboard.dismiss();
    setIsListening(false);
    triggerSelectionHaptic();
    onFallbackToTyping();
  };

  const handleAllowMicrophone = async () => {
    if (isRequestingPermission || isClosingRef.current) return;
    triggerSelectionHaptic();
    setIsRequestingPermission(true);
    setVoiceNotice(null);

    const next = await requestVoicePermission();
    if (isClosingRef.current) return;

    setPermission(next);
    setIsRequestingPermission(false);

    if (next.granted) {
      triggerSuccessHaptic();
      beginListening();
    } else {
      triggerLightHaptic();
    }
  };

  const handleOpenDeviceSettings = async () => {
    triggerSelectionHaptic();
    try {
      await Linking.openSettings();
    } catch {
      setVoiceNotice('Open your device Settings app and allow Microphone and Speech access.');
    }
  };

  const handleToggleListening = () => {
    if (isSaving || isClosingRef.current) return;
    if (isListening) {
      triggerSelectionHaptic();
      stopVoiceListening();
      setIsListening(false);
      return;
    }
    beginListening();
  };

  const handleTranscriptChange = (nextText: string) => {
    transcriptRef.current = nextText;
    setTranscript(nextText);
    if (!isListening) {
      baseTranscriptRef.current = nextText.trim();
    }
    if (voiceNotice) {
      setVoiceNotice(null);
    }
  };

  const handleClearTranscript = () => {
    triggerSelectionHaptic();
    baseTranscriptRef.current = '';
    transcriptRef.current = '';
    setTranscript('');
    setVoiceNotice(null);
  };

  const handleSave = async () => {
    const cleanedTitle = transcript.trim().replace(/\s+/g, ' ');
    if (!cleanedTitle || isSaving) return;

    isClosingRef.current = true;
    abortVoiceListening();
    Keyboard.dismiss();
    setIsListening(false);
    setIsSaving(true);

    const resolvedTarget: TaskBucket =
      targetBucket === 'top_3' && !isTopThreeFull ? 'top_3' : 'brain_dump';

    try {
      await onSaveTask(cleanedTitle, resolvedTarget);
      triggerSuccessHaptic();
      setIsSaving(false);
      onClose();
    } catch {
      isClosingRef.current = false;
      setIsSaving(false);
      setVoiceNotice('Could not save that task right now. Try again.');
    }
  };

  const trimmedTranscript = transcript.trim();
  const canSave = trimmedTranscript.length > 0 && !isSaving;

  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
      onRequestClose={handleCloseModal}
    >
      <KeyboardAvoidingView
        style={styles.modalOverlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable
          accessibilityLabel="Close Voice Brain Dump"
          onPress={handleCloseModal}
          style={[StyleSheet.absoluteFill, styles.modalBackdrop]}
        />

        <View style={styles.modalSheet}>
          <View style={styles.modalHeader}>
            <Text style={typography.cardTitle}>Voice Brain Dump</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close Voice Brain Dump"
              hitSlop={layout.hitSlop}
              onPress={handleCloseModal}
              style={({ pressed }) => [
                styles.modalCloseButton,
                pressed ? styles.pressedOpacity : null,
              ]}
            >
              <X size={19} color={colors.textEspresso} strokeWidth={1.85} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.modalScroll}
            contentContainerStyle={styles.modalScrollContent}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
            showsVerticalScrollIndicator={false}
          >
            {!isSupported ? (
              <View style={styles.stateBlock}>
                <View style={styles.iconCircle}>
                  <MicOff size={24} color={colors.sageCta} strokeWidth={1.85} />
                </View>

                <Text style={[typography.screenTitle, styles.centeredTitle]}>
                  Voice capture needs an app build
                </Text>

                <Text style={styles.stateBody}>
                  Live on-device voice capture works in the installed Tadstep app build. In
                  Expo Go, you can type below or tap the mic on your keyboard.
                </Text>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Type into Brain Dump"
                  onPress={handleFallbackToTyping}
                  style={({ pressed }) => [
                    styles.primaryButton,
                    pressed ? styles.primaryPressed : null,
                  ]}
                >
                  <Text style={typography.button} maxFontSizeMultiplier={1.3}>
                    Type into Brain Dump
                  </Text>
                </Pressable>
              </View>
            ) : isCheckingPermission ? (
              <View style={styles.stateBlock}>
                <ActivityIndicator size="small" color={colors.sageCta} />
                <Text style={styles.stateBody}>Checking microphone access...</Text>
              </View>
            ) : !permission.granted && permission.canAskAgain ? (
              <View style={styles.stateBlock}>
                <View style={styles.iconCircle}>
                  <Mic size={24} color={colors.sageCta} strokeWidth={1.85} />
                </View>

                <Text style={[typography.screenTitle, styles.centeredTitle]}>
                  Speak your thoughts into Brain Dump
                </Text>

                <Text style={styles.stateBody}>
                  Tadstep turns what you say into a task right on your device. No audio is
                  saved or uploaded.
                </Text>

                <View style={styles.actionsStack}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Allow Microphone"
                    accessibilityState={{
                      busy: isRequestingPermission,
                      disabled: isRequestingPermission,
                    }}
                    disabled={isRequestingPermission}
                    onPress={handleAllowMicrophone}
                    style={({ pressed }) => [
                      styles.primaryButton,
                      pressed ? styles.primaryPressed : null,
                      isRequestingPermission ? styles.buttonDisabled : null,
                    ]}
                  >
                    {isRequestingPermission ? (
                      <ActivityIndicator size="small" color={colors.textOnSage} />
                    ) : (
                      <Text style={typography.button} maxFontSizeMultiplier={1.3}>
                        Allow Microphone
                      </Text>
                    )}
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Type instead"
                    onPress={handleFallbackToTyping}
                    style={({ pressed }) => [
                      styles.secondaryLinkButton,
                      pressed ? styles.pressedOpacity : null,
                    ]}
                  >
                    <Text style={styles.secondaryLinkText} maxFontSizeMultiplier={1.25}>
                      Type instead
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : !permission.granted ? (
              <View style={styles.stateBlock}>
                <View style={styles.iconCircle}>
                  <MicOff size={24} color={colors.textEspresso} strokeWidth={1.85} />
                </View>

                <Text style={[typography.screenTitle, styles.centeredTitle]}>
                  Microphone access is off
                </Text>

                <Text style={styles.stateBody}>
                  You can turn on Microphone and Speech access in your device settings
                  whenever you want to use Voice Brain Dump.
                </Text>

                {voiceNotice ? (
                  <View accessibilityLiveRegion="polite" style={styles.warmNoticeCard}>
                    <Text style={styles.warmNoticeText}>{voiceNotice}</Text>
                  </View>
                ) : null}

                <View style={styles.actionsStack}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Open device Settings"
                    onPress={handleOpenDeviceSettings}
                    style={({ pressed }) => [
                      styles.primaryButton,
                      styles.iconPrimaryRow,
                      pressed ? styles.primaryPressed : null,
                    ]}
                  >
                    <Settings size={17} color={colors.textOnSage} strokeWidth={1.9} />
                    <Text style={typography.button} maxFontSizeMultiplier={1.3}>
                      Open device Settings
                    </Text>
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Type instead"
                    onPress={handleFallbackToTyping}
                    style={({ pressed }) => [
                      styles.secondaryLinkButton,
                      pressed ? styles.pressedOpacity : null,
                    ]}
                  >
                    <Text style={styles.secondaryLinkText} maxFontSizeMultiplier={1.25}>
                      Type instead
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <View style={styles.readyBlock}>
                <View style={styles.micStage}>
                  <View
                    style={[
                      styles.micRing,
                      isListening ? styles.micRingListening : null,
                    ]}
                  >
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={
                        isListening ? 'Stop listening' : 'Start listening'
                      }
                      accessibilityState={{ selected: isListening }}
                      onPress={handleToggleListening}
                      style={({ pressed }) => [
                        styles.micButton,
                        isListening ? styles.micButtonListening : null,
                        pressed ? styles.pressedOpacity : null,
                      ]}
                    >
                      {isListening ? (
                        <Square size={22} color={colors.textOnSage} strokeWidth={2.2} />
                      ) : (
                        <Mic size={26} color={colors.textOnSage} strokeWidth={2} />
                      )}
                    </Pressable>
                  </View>

                  <View style={styles.listeningStatusRow}>
                    {isListening && !reducedMotion ? (
                      <MicroLottie
                        name="sound-wave"
                        width={48}
                        height={22}
                        playing={isListening}
                      />
                    ) : null}
                    <Text style={styles.listeningStatusText}>
                      {isListening
                        ? 'Listening... tap to stop'
                        : trimmedTranscript.length > 0
                          ? 'Tap the mic to add another phrase'
                          : 'Tap the mic to speak'}
                    </Text>
                  </View>
                </View>

                <View style={styles.transcriptHeader}>
                  <Text style={styles.fieldLabel}>Spoken thought</Text>
                  {trimmedTranscript.length > 0 ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Clear transcript"
                      hitSlop={layout.hitSlop}
                      onPress={handleClearTranscript}
                      style={({ pressed }) => [
                        styles.clearLink,
                        pressed ? styles.pressedOpacity : null,
                      ]}
                    >
                      <Text style={styles.clearLinkText} maxFontSizeMultiplier={1.25}>
                        Clear
                      </Text>
                    </Pressable>
                  ) : null}
                </View>

                <TextInput
                  accessibilityLabel="Spoken thought transcript"
                  value={transcript}
                  onChangeText={handleTranscriptChange}
                  placeholder="Tap the mic and say whatever is on your mind..."
                  placeholderTextColor={colors.textCocoa}
                  multiline
                  maxLength={160}
                  textAlignVertical="top"
                  style={styles.transcriptInput}
                />

                {voiceNotice ? (
                  <View accessibilityLiveRegion="polite" style={styles.warmNoticeCard}>
                    <Text style={styles.warmNoticeText}>{voiceNotice}</Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Try voice capture again"
                      onPress={beginListening}
                      style={({ pressed }) => [
                        styles.retryInlinePill,
                        pressed ? styles.pressedOpacity : null,
                      ]}
                    >
                      <Text style={styles.retryInlineText} maxFontSizeMultiplier={1.25}>
                        Try again
                      </Text>
                    </Pressable>
                  </View>
                ) : null}

                <View style={styles.targetSection}>
                  <Text style={styles.fieldLabel}>Save to</Text>
                  <View style={styles.targetRow}>
                    {(
                      [
                        { id: 'brain_dump', label: 'Brain Dump' },
                        { id: 'top_3', label: "Today's Top 3" },
                      ] as const
                    ).map((option) => {
                      const selected = targetBucket === option.id;
                      return (
                        <Pressable
                          key={option.id}
                          accessibilityRole="radio"
                          accessibilityState={{ checked: selected }}
                          onPress={() => {
                            triggerSelectionHaptic();
                            setTargetBucket(option.id);
                          }}
                          style={({ pressed }) => [
                            styles.targetPill,
                            selected ? styles.targetPillActive : null,
                            pressed ? styles.pressedOpacity : null,
                          ]}
                        >
                          <Text
                            style={[
                              styles.targetPillText,
                              selected ? styles.targetPillTextActive : null,
                            ]}
                            maxFontSizeMultiplier={1.2}
                          >
                            {option.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  {targetBucket === 'top_3' && isTopThreeFull ? (
                    <View style={styles.warmNoticeCard}>
                      <Text style={styles.warmNoticeText}>
                        Today&apos;s Top 3 is full, so this will save gently to Brain Dump
                        instead.
                      </Text>
                    </View>
                  ) : null}
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Save task"
                  accessibilityState={{ disabled: !canSave, busy: isSaving }}
                  disabled={!canSave}
                  onPress={handleSave}
                  style={({ pressed }) => [
                    styles.primaryButton,
                    pressed ? styles.primaryPressed : null,
                    !canSave ? styles.buttonDisabled : null,
                  ]}
                >
                  {isSaving ? (
                    <ActivityIndicator size="small" color={colors.textOnSage} />
                  ) : (
                    <Text style={typography.button} maxFontSizeMultiplier={1.3}>
                      Save task
                    </Text>
                  )}
                </Pressable>
              </View>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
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
    maxHeight: '88%',
    flexShrink: 1,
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
  modalScroll: {
    flexShrink: 1,
  },
  modalScrollContent: {
    flexGrow: 1,
    paddingBottom: spacing.base,
  },
  stateBlock: {
    alignItems: 'center',
    gap: spacing.md,
    paddingTop: spacing.xs,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centeredTitle: {
    fontSize: 22,
    lineHeight: 28,
    textAlign: 'center',
  },
  stateBody: {
    ...typography.body,
    fontSize: 15,
    lineHeight: 22,
    color: colors.textCocoa,
    textAlign: 'center',
  },
  actionsStack: {
    width: '100%',
    gap: spacing.xs,
    paddingTop: spacing.xs,
  },
  readyBlock: {
    gap: spacing.md,
  },
  micStage: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  micRing: {
    width: 82,
    height: 82,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  micRingListening: {
    backgroundColor: '#E5EFE8',
    borderColor: colors.sageAccent,
  },
  micButton: {
    width: 64,
    height: 64,
    borderRadius: radii.pill,
    backgroundColor: colors.sageCta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  micButtonListening: {
    backgroundColor: colors.sageCtaPressed,
  },
  listeningStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minHeight: 24,
  },
  listeningStatusText: {
    ...typography.caption,
    fontSize: 14,
    color: colors.textEspresso,
  },
  transcriptHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fieldLabel: {
    ...typography.caption,
    color: colors.textEspresso,
  },
  clearLink: {
    minHeight: 44,
    paddingHorizontal: spacing.sm,
    justifyContent: 'center',
    marginVertical: -10,
  },
  clearLinkText: {
    ...typography.caption,
    fontSize: 14,
    color: colors.sageCta,
  },
  transcriptInput: {
    ...typography.body,
    minHeight: 96,
    backgroundColor: colors.canvas,
    borderColor: colors.borderLinen,
    borderWidth: 1.5,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    color: colors.textEspresso,
  },
  warmNoticeCard: {
    width: '100%',
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.card,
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
  retryInlinePill: {
    minHeight: 44,
    borderRadius: radii.pill,
    backgroundColor: colors.surfacePaper,
    borderColor: colors.sageCta,
    borderWidth: 1.5,
    paddingHorizontal: spacing.base,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryInlineText: {
    ...typography.caption,
    fontSize: 14,
    color: colors.sageCta,
  },
  targetSection: {
    gap: spacing.sm,
  },
  targetRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  targetPill: {
    flex: 1,
    minHeight: 44,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  targetPillActive: {
    backgroundColor: colors.sageCta,
    borderColor: colors.sageCta,
  },
  targetPillText: {
    ...typography.caption,
    fontSize: 13,
    color: colors.textEspresso,
  },
  targetPillTextActive: {
    color: colors.textOnSage,
  },
  primaryButton: {
    width: '100%',
    minHeight: 52,
    borderRadius: radii.pill,
    backgroundColor: colors.sageCta,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  iconPrimaryRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  primaryPressed: {
    backgroundColor: colors.sageCtaPressed,
  },
  buttonDisabled: {
    opacity: 0.55,
  },
  secondaryLinkButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.base,
  },
  secondaryLinkText: {
    ...typography.button,
    fontSize: 15,
    color: colors.sageCta,
  },
  pressedOpacity: {
    opacity: 0.78,
  },
});
