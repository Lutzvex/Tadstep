import { router, useLocalSearchParams } from 'expo-router';
import { RotateCcw, SkipForward, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { MascotStage, type MascotMood } from '@/components/MascotStage';
import {
  resolveTaskBreakdown,
  type TaskBreakdownResult,
} from '@/services/microStepApi';
import { useCompanionStore } from '@/store/useCompanionStore';
import { colors, layout, radii, shadows, spacing, typography } from '@/theme/tokens';
import { triggerSelectionHaptic, triggerSuccessHaptic } from '@/utils/haptics';
import { useEffectiveReducedMotion } from '@/utils/motion';

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? '';
  return value ?? '';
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

  const activeStep = breakdown?.steps[stepIndex] ?? null;
  const totalSteps = breakdown?.steps.length ?? 0;
  const isLastStep = totalSteps > 0 && stepIndex >= totalSteps - 1;

  const handleClose = () => {
    triggerSelectionHaptic();
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/(tabs)');
  };

  const handleStartStep = () => {
    if (!breakdown || !activeStep) return;
    triggerSuccessHaptic();
    router.replace({
      pathname: '/session',
      params: {
        task: breakdown.taskTitle,
        step: activeStep.label,
        duration: '5',
      },
    });
  };

  const handleSkipStep = () => {
    if (!breakdown || totalSteps <= 1) return;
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

      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[
          styles.scrollContent,
          { paddingHorizontal: horizontalPadding },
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
                You will only see one step at a time.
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
                    Step {stepIndex + 1} of {totalSteps}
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

                <Text style={styles.stepHeadline}>{activeStep.label}</Text>

                <View style={styles.cardFooterRow}>
                  <View
                    accessible
                    accessibilityLabel={`Showing step ${stepIndex + 1} of ${totalSteps}`}
                    style={styles.dotsRow}
                  >
                    {breakdown.steps.map((step, index) => (
                      <View
                        key={step.id}
                        style={[
                          styles.stepDot,
                          index === stepIndex ? styles.stepDotActive : null,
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
            </>
          ) : null}
        </View>
      </ScrollView>

      {!isLoading && !loadError && breakdown && activeStep ? (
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
    justifyContent: 'center',
    paddingVertical: spacing.base,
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
    fontSize: 23,
    lineHeight: 31,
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
});
