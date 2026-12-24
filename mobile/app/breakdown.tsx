import { router, useLocalSearchParams } from 'expo-router';
import {
  Check,
  Pencil,
  Plus,
  RotateCcw,
  SkipForward,
  Trash2,
  X,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { MascotStage, type MascotMood } from '@/components/MascotStage';
import { type MicroStep, upsertCachedTaskBreakdown } from '@/db/schema';
import {
  resolveTaskBreakdown,
  type TaskBreakdownResult,
} from '@/services/microStepApi';
import { useCompanionStore } from '@/store/useCompanionStore';
import { colors, layout, radii, shadows, spacing, typography } from '@/theme/tokens';
import {
  triggerLightHaptic,
  triggerSelectionHaptic,
  triggerSuccessHaptic,
} from '@/utils/haptics';
import { useEffectiveReducedMotion } from '@/utils/motion';

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? '';
  return value ?? '';
}

function cleanStepText(value: string): string {
  return value.replace(/\s*[\u2014\u2013]\s*/g, ', ').replace(/\s+/g, ' ').trim();
}

export default function BreakdownModalScreen() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reducedMotion = useEffectiveReducedMotion();
  const params = useLocalSearchParams<{ task?: string; duration?: string }>();

  const rawTask = readParam(params.task).trim();

  const mascotId = useCompanionStore((state) => state.mascotId);
  const mascotName = useCompanionStore((state) => state.mascotName);

  const [breakdown, setBreakdown] = useState<TaskBreakdownResult | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [mascotMood, setMascotMood] = useState<MascotMood>('thinking');
  const [attempt, setAttempt] = useState(0);

  const [editingStepId, setEditingStepId] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState('');
  const [isAddingStep, setIsAddingStep] = useState(false);
  const [newStepDraft, setNewStepDraft] = useState('');
  const [editNotice, setEditNotice] = useState<string | null>(null);

  const horizontalPadding =
    width >= layout.tabletBreakpoint ? layout.tabletGutter : layout.screenGutter;

  useEffect(() => {
    if (mascotMood !== 'petted' || !reducedMotion) return;
    const timeout = setTimeout(() => setMascotMood('idle'), 1400);
    return () => clearTimeout(timeout);
  }, [mascotMood, reducedMotion]);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError(null);
    setMascotMood('thinking');
    setEditingStepId(null);
    setIsAddingStep(false);
    setEditNotice(null);

    resolveTaskBreakdown({
      task: rawTask || 'Clear one small spot beside you',
      mascotId,
      mascotName,
    })
      .then((result) => {
        if (!active) return;
        setBreakdown(result);
        setStepIndex(0);
        setMascotMood('idle');
        setIsLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setLoadError('Could not prepare steps right now. Tap retry for a quick starter.');
        setMascotMood('low_energy');
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [attempt, mascotId, mascotName, rawTask]);

  const steps = breakdown?.steps ?? [];
  const safeStepIndex = steps.length > 0 ? Math.min(stepIndex, steps.length - 1) : 0;
  const activeStep = steps[safeStepIndex] ?? null;
  const totalSteps = steps.length;
  const isLastStep = totalSteps > 0 && safeStepIndex >= totalSteps - 1;

  const persistSteps = (nextSteps: MicroStep[], taskTitle: string) => {
    setBreakdown((prev) =>
      prev
        ? {
            ...prev,
            steps: nextSteps,
            source: 'cache',
          }
        : prev
    );

    upsertCachedTaskBreakdown({
      rawTask: taskTitle,
      steps: nextSteps,
      source: 'cache',
    }).catch(() => {});
  };

  const commitInlineEdit = (): MicroStep[] => {
    if (!breakdown || !editingStepId) return steps;
    const cleaned = cleanStepText(editingDraft);
    const currentId = editingStepId;
    setEditingStepId(null);
    setEditingDraft('');

    if (!cleaned) {
      return steps;
    }

    const existing = steps.find((item) => item.id === currentId);
    if (!existing || existing.label === cleaned) {
      return steps;
    }

    const nextSteps = steps.map((item) =>
      item.id === currentId ? { ...item, label: cleaned } : item
    );
    persistSteps(nextSteps, breakdown.taskTitle);
    setEditNotice('Saved your step.');
    return nextSteps;
  };

  const handleBeginEditStep = (step: MicroStep, index: number) => {
    triggerSelectionHaptic();
    setEditNotice(null);
    setIsAddingStep(false);
    setStepIndex(index);
    setEditingStepId(step.id);
    setEditingDraft(step.label);
  };

  const handleDeleteStep = (stepId: string) => {
    if (!breakdown || steps.length <= 1) {
      triggerLightHaptic();
      return;
    }

    Keyboard.dismiss();
    triggerSelectionHaptic();
    setEditNotice(null);

    if (editingStepId === stepId) {
      setEditingStepId(null);
      setEditingDraft('');
    }

    const removedIndex = steps.findIndex((item) => item.id === stepId);
    const nextSteps = steps.filter((item) => item.id !== stepId);
    if (nextSteps.length === 0) return;

    persistSteps(nextSteps, breakdown.taskTitle);
    if (removedIndex <= safeStepIndex) {
      setStepIndex(Math.max(0, Math.min(safeStepIndex, nextSteps.length - 1)));
    }
    setEditNotice('Step removed.');
  };

  const handleSaveNewStep = () => {
    if (!breakdown) return;
    const cleaned = cleanStepText(newStepDraft);
    if (!cleaned) {
      triggerLightHaptic();
      setEditNotice('Type a tiny physical action first.');
      return;
    }

    Keyboard.dismiss();
    triggerSelectionHaptic();
    const addedStep: MicroStep = {
      id: `custom-step-${Date.now()}`,
      label: cleaned,
      estimatedMinutes: 2,
    };
    const nextSteps = [...steps, addedStep];
    persistSteps(nextSteps, breakdown.taskTitle);
    setStepIndex(nextSteps.length - 1);
    setNewStepDraft('');
    setIsAddingStep(false);
    setEditNotice('Added your tiny step.');
  };

  const handleClose = () => {
    Keyboard.dismiss();
    commitInlineEdit();
    triggerSelectionHaptic();
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/(tabs)');
  };

  const handleStartStep = () => {
    if (!breakdown || !activeStep) return;
    Keyboard.dismiss();
    const latestSteps = commitInlineEdit();
    const chosen = latestSteps[Math.min(safeStepIndex, latestSteps.length - 1)] ?? activeStep;
    triggerSuccessHaptic();
    router.replace({
      pathname: '/session',
      params: {
        task: breakdown.taskTitle,
        step: chosen.label,
        duration: '5',
      },
    });
  };

  const handleSkipStep = () => {
    if (!breakdown || totalSteps <= 1) return;
    Keyboard.dismiss();
    commitInlineEdit();
    triggerSelectionHaptic();
    setStepIndex((prev) => (prev + 1) % totalSteps);
    setMascotMood('petted');
  };

  const handleRetry = () => {
    triggerSelectionHaptic();
    setAttempt((prev) => prev + 1);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={[styles.topBar, { paddingHorizontal: horizontalPadding }]}>
        <View style={styles.topBarInner}>
          <Text style={typography.caption}>Micro-step breakdown</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close micro-step breakdown"
            hitSlop={layout.hitSlop}
            onPress={handleClose}
            style={({ pressed }) => [
              styles.closeButton,
              pressed ? styles.pressedOpacity : null,
            ]}
          >
            <X size={20} color={colors.textEspresso} strokeWidth={1.75} />
          </Pressable>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.flex}
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingHorizontal: horizontalPadding,
              paddingBottom: Math.max(48, insets.bottom + 32),
            },
          ]}
        >
          <View style={styles.contentColumn}>
            {isLoading ? (
              <View style={styles.stateCard}>
                <MascotStage mascotId={mascotId} mood="thinking" size="sm" />
                <ActivityIndicator size="small" color={colors.sageCta} />
                <Text style={[typography.cardTitle, styles.centeredText]}>
                  Shrinking this into one tiny start...
                </Text>
                <Text style={[typography.caption, styles.centeredText]}>
                  You can edit, add, or trim steps anytime.
                </Text>
              </View>
            ) : null}

            {!isLoading && loadError ? (
              <View style={styles.stateCard}>
                <MascotStage mascotId={mascotId} mood="low_energy" size="sm" />
                <Text accessibilityRole="alert" style={styles.errorText}>
                  {loadError}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Retry breakdown"
                  onPress={handleRetry}
                  style={({ pressed }) => [
                    styles.retryButton,
                    pressed ? styles.secondaryButtonPressed : null,
                  ]}
                >
                  <RotateCcw size={16} color={colors.textEspresso} strokeWidth={1.75} />
                  <Text style={styles.secondaryButtonText}>Try again</Text>
                </Pressable>
              </View>
            ) : null}

            {!isLoading && !loadError && breakdown && activeStep ? (
              <>
                <View style={styles.openerRow}>
                  <MascotStage
                    mascotId={mascotId}
                    mood={mascotMood}
                    size="sm"
                    onMoodAnimationComplete={() => setMascotMood('idle')}
                  />
                  <View style={styles.speechBubble}>
                    <Text style={styles.speechSender}>{mascotName}</Text>
                    <Text style={styles.speechText}>{breakdown.mascotOpener}</Text>
                  </View>
                </View>

                <View style={styles.stepCard}>
                  <View style={styles.stepMetaRow}>
                    <Text style={styles.stepCounter}>
                      Step {safeStepIndex + 1} of {totalSteps}
                    </Text>
                    <View style={styles.durationChip}>
                      <Text style={styles.durationChipText} maxFontSizeMultiplier={1.25}>
                        {activeStep.estimatedMinutes} min
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.taskContext} numberOfLines={2}>
                    For: {breakdown.taskTitle}
                  </Text>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Edit active step: ${activeStep.label}`}
                    onPress={() => handleBeginEditStep(activeStep, safeStepIndex)}
                    style={({ pressed }) => [pressed ? styles.pressedOpacity : null]}
                  >
                    <Text style={styles.stepHeadline}>{activeStep.label}</Text>
                  </Pressable>

                  <View style={styles.cardFooterRow}>
                    <View
                      accessible
                      accessibilityLabel={`Showing step ${safeStepIndex + 1} of ${totalSteps}`}
                      style={styles.dotsRow}
                    >
                      {steps.map((step, index) => (
                        <View
                          key={step.id}
                          style={[
                            styles.stepDot,
                            index === safeStepIndex ? styles.stepDotActive : null,
                          ]}
                        />
                      ))}
                    </View>
                    <Text style={typography.caption}>
                      {breakdown.source === 'ai'
                        ? 'AI micro-steps'
                        : breakdown.source === 'default' || breakdown.source === 'cache'
                          ? 'Saved steps'
                          : 'Offline quick steps'}
                    </Text>
                  </View>
                </View>

                <View style={styles.actionsBlock}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Start 5 minutes with this step"
                    onPress={handleStartStep}
                    style={({ pressed }) => [
                      styles.primaryButton,
                      pressed ? styles.primaryButtonPressed : null,
                    ]}
                  >
                    <Text style={typography.button} maxFontSizeMultiplier={1.35}>
                      Start 5m with this step
                    </Text>
                  </Pressable>

                  {totalSteps > 1 ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={
                        isLastStep ? 'Cycle back to Step 1' : 'Skip to next tiny step'
                      }
                      onPress={handleSkipStep}
                      style={({ pressed }) => [
                        styles.secondaryButton,
                        pressed ? styles.secondaryButtonPressed : null,
                      ]}
                    >
                      <SkipForward size={17} color={colors.textEspresso} strokeWidth={1.75} />
                      <Text style={styles.secondaryButtonText} maxFontSizeMultiplier={1.35}>
                        {isLastStep ? 'Back to Step 1' : 'Skip to next tiny step'}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>

                <View style={styles.editableListCard}>
                  <View style={styles.editableHeaderRow}>
                    <Text style={typography.cardTitle}>Edit or customize steps</Text>
                    <Text style={typography.caption}>Tap any step to edit</Text>
                  </View>

                  {editNotice ? (
                    <Text accessibilityLiveRegion="polite" style={styles.editNoticeText}>
                      {editNotice}
                    </Text>
                  ) : null}

                  <View style={styles.stepList}>
                    {steps.map((step, index) => {
                      const isEditing = editingStepId === step.id;
                      const isSelected = index === safeStepIndex;
                      const deleteDisabled = steps.length <= 1;

                      return (
                        <View
                          key={step.id}
                          style={[
                            styles.stepRowCard,
                            isSelected ? styles.stepRowCardActive : null,
                          ]}
                        >
                          {isEditing ? (
                            <View style={styles.inlineEditRow}>
                              <TextInput
                                accessibilityLabel={`Edit step ${index + 1}`}
                                autoFocus
                                value={editingDraft}
                                onChangeText={setEditingDraft}
                                onBlur={commitInlineEdit}
                                onSubmitEditing={commitInlineEdit}
                                returnKeyType="done"
                                maxLength={160}
                                multiline
                                style={styles.inlineEditInput}
                              />
                              <Pressable
                                accessibilityRole="button"
                                accessibilityLabel="Save edited step"
                                onPress={commitInlineEdit}
                                style={({ pressed }) => [
                                  styles.saveIconButton,
                                  pressed ? styles.primaryButtonPressed : null,
                                ]}
                              >
                                <Check size={17} color={colors.textOnSage} strokeWidth={2.2} />
                              </Pressable>
                            </View>
                          ) : (
                            <View style={styles.stepRowContent}>
                              <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={`Edit step ${index + 1}: ${step.label}`}
                                onPress={() => handleBeginEditStep(step, index)}
                                style={styles.stepRowBody}
                              >
                                <Text style={styles.stepRowIndex}>Step {index + 1}</Text>
                                <Text style={styles.stepRowLabel}>{step.label}</Text>
                              </Pressable>

                              <View style={styles.stepRowControls}>
                                <Pressable
                                  accessibilityRole="button"
                                  accessibilityLabel={`Edit step ${index + 1}`}
                                  hitSlop={layout.hitSlop}
                                  onPress={() => handleBeginEditStep(step, index)}
                                  style={({ pressed }) => [
                                    styles.rowIconButton,
                                    pressed ? styles.pressedOpacity : null,
                                  ]}
                                >
                                  <Pencil
                                    size={16}
                                    color={colors.textEspresso}
                                    strokeWidth={1.85}
                                  />
                                </Pressable>

                                <Pressable
                                  accessibilityRole="button"
                                  accessibilityLabel={`Delete step ${index + 1}`}
                                  accessibilityState={{ disabled: deleteDisabled }}
                                  disabled={deleteDisabled}
                                  hitSlop={layout.hitSlop}
                                  onPress={() => handleDeleteStep(step.id)}
                                  style={({ pressed }) => [
                                    styles.rowIconButton,
                                    deleteDisabled ? styles.rowIconDisabled : null,
                                    pressed ? styles.pressedOpacity : null,
                                  ]}
                                >
                                  <Trash2
                                    size={16}
                                    color={
                                      deleteDisabled ? colors.borderLinen : colors.textCocoa
                                    }
                                    strokeWidth={1.85}
                                  />
                                </Pressable>
                              </View>
                            </View>
                          )}
                        </View>
                      );
                    })}
                  </View>

                  {isAddingStep ? (
                    <View style={styles.addStepBox}>
                      <TextInput
                        accessibilityLabel="New tiny step"
                        autoFocus
                        value={newStepDraft}
                        onChangeText={(text) => {
                          setNewStepDraft(text);
                          if (editNotice) setEditNotice(null);
                        }}
                        onSubmitEditing={handleSaveNewStep}
                        placeholder="Describe one 2-minute physical step..."
                        placeholderTextColor={colors.textCocoa}
                        returnKeyType="done"
                        maxLength={160}
                        style={styles.addStepInput}
                      />
                      <View style={styles.addStepButtonsRow}>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel="Cancel adding step"
                          onPress={() => {
                            Keyboard.dismiss();
                            setIsAddingStep(false);
                            setNewStepDraft('');
                          }}
                          style={({ pressed }) => [
                            styles.cancelSmallPill,
                            pressed ? styles.pressedOpacity : null,
                          ]}
                        >
                          <Text style={styles.cancelSmallText} maxFontSizeMultiplier={1.25}>
                            Cancel
                          </Text>
                        </Pressable>

                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel="Save new tiny step"
                          onPress={handleSaveNewStep}
                          style={({ pressed }) => [
                            styles.saveSmallPill,
                            pressed ? styles.primaryButtonPressed : null,
                          ]}
                        >
                          <Text style={styles.saveSmallText} maxFontSizeMultiplier={1.25}>
                            Save step
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  ) : (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Add a tiny step"
                      onPress={() => {
                        triggerSelectionHaptic();
                        commitInlineEdit();
                        setEditNotice(null);
                        setIsAddingStep(true);
                      }}
                      style={({ pressed }) => [
                        styles.addStepTrigger,
                        pressed ? styles.secondaryButtonPressed : null,
                      ]}
                    >
                      <Plus size={16} color={colors.sageCta} strokeWidth={2.1} />
                      <Text style={styles.addStepTriggerText} maxFontSizeMultiplier={1.25}>
                        + Add a tiny step
                      </Text>
                    </Pressable>
                  )}
                </View>
              </>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.canvas,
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
  closeButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressedOpacity: {
    opacity: 0.78,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingTop: spacing.sm,
    paddingBottom: 48,
  },
  contentColumn: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    gap: spacing.lg,
  },
  stateCard: {
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.sheet,
    borderCurve: 'continuous',
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.md,
  },
  centeredText: {
    textAlign: 'center',
  },
  errorText: {
    ...typography.body,
    color: colors.errorClay,
    textAlign: 'center',
  },
  retryButton: {
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  openerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  speechBubble: {
    flex: 1,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    padding: spacing.base,
    gap: spacing.xs,
  },
  speechSender: {
    ...typography.caption,
    color: colors.sageCta,
  },
  speechText: {
    ...typography.body,
    fontSize: 15,
    lineHeight: 22,
  },
  stepCard: {
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.sheet,
    borderCurve: 'continuous',
    padding: spacing.lg,
    gap: spacing.base,
    boxShadow: shadows.elevated,
  },
  stepMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  stepCounter: {
    ...typography.caption,
    fontSize: 14,
    color: colors.sageCta,
  },
  durationChip: {
    backgroundColor: colors.surfaceSand,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
  },
  durationChipText: {
    ...typography.caption,
    color: colors.textEspresso,
    fontVariant: ['tabular-nums'],
  },
  taskContext: {
    ...typography.caption,
    color: colors.textCocoa,
  },
  stepHeadline: {
    ...typography.screenTitle,
    fontSize: 22,
    lineHeight: 30,
  },
  cardFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.xs,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stepDot: {
    width: 8,
    height: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.borderLinen,
  },
  stepDotActive: {
    width: 22,
    backgroundColor: colors.sageCta,
  },
  actionsBlock: {
    gap: spacing.md,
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
    paddingHorizontal: spacing.lg,
  },
  secondaryButtonPressed: {
    backgroundColor: colors.surfaceSand,
  },
  secondaryButtonText: {
    ...typography.button,
    color: colors.textEspresso,
  },
  editableListCard: {
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    padding: spacing.gutter,
    gap: spacing.md,
  },
  editableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  editNoticeText: {
    ...typography.caption,
    color: colors.sageCta,
  },
  stepList: {
    gap: spacing.sm + 2,
  },
  stepRowCard: {
    backgroundColor: colors.canvas,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    padding: spacing.md,
  },
  stepRowCardActive: {
    borderColor: colors.sageAccent,
    borderWidth: 1.5,
  },
  stepRowContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  stepRowBody: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    gap: 2,
  },
  stepRowIndex: {
    ...typography.caption,
    fontSize: 12,
    color: colors.sageCta,
  },
  stepRowLabel: {
    ...typography.body,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textEspresso,
  },
  stepRowControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  rowIconButton: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowIconDisabled: {
    opacity: 0.45,
  },
  inlineEditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  inlineEditInput: {
    ...typography.body,
    fontSize: 14,
    lineHeight: 20,
    flex: 1,
    minHeight: 44,
    backgroundColor: colors.surfacePaper,
    borderColor: colors.sageCta,
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.textEspresso,
  },
  saveIconButton: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    backgroundColor: colors.sageCta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addStepTrigger: {
    minHeight: layout.minTouchTarget,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.base,
  },
  addStepTriggerText: {
    ...typography.button,
    fontSize: 14,
    color: colors.sageCta,
  },
  addStepBox: {
    gap: spacing.sm,
  },
  addStepInput: {
    ...typography.body,
    fontSize: 15,
    minHeight: 48,
    backgroundColor: colors.canvas,
    borderColor: colors.sageCta,
    borderWidth: 1.5,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm + 2,
    color: colors.textEspresso,
  },
  addStepButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
  },
  cancelSmallPill: {
    minHeight: 44,
    paddingHorizontal: spacing.base,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelSmallText: {
    ...typography.caption,
    fontSize: 14,
    color: colors.textEspresso,
  },
  saveSmallPill: {
    minHeight: 44,
    paddingHorizontal: spacing.base,
    borderRadius: radii.pill,
    backgroundColor: colors.sageCta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveSmallText: {
    ...typography.button,
    fontSize: 14,
    color: colors.textOnSage,
  },
});
