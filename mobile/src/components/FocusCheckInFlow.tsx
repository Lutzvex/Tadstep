import { Check, ChevronLeft } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  Easing,
  FadeInRight,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { MascotStage, type MascotMood } from '@/components/MascotStage';
import type { MascotId } from '@/store/useCompanionStore';
import { colors, layout, radii, shadows, spacing, typography } from '@/theme/tokens';
import {
  createFocusProfile,
  type FocusDailyGoalMinutes,
  type FocusPeakWindow,
  type FocusProfile,
  type FocusProfileFriction,
} from '@/utils/focusProfile';
import {
  triggerLightHaptic,
  triggerSelectionHaptic,
  triggerSuccessHaptic,
} from '@/utils/haptics';
import { useEffectiveReducedMotion } from '@/utils/motion';

type CheckInStep = 0 | 1 | 2 | 3;

const FRICTION_OPTIONS: readonly {
  id: FocusProfileFriction;
  label: string;
  sublabel: string;
}[] = [
  {
    id: 'starting',
    label: 'Getting started',
    sublabel: 'Knowing what to do, yet feeling glued in place.',
  },
  {
    id: 'time_blindness',
    label: 'Losing track of time',
    sublabel: 'Hours disappear fast or 5 minutes feel endless.',
  },
  {
    id: 'overwhelm',
    label: 'Too many thoughts at once',
    sublabel: 'A crowded head before you even pick step one.',
  },
  {
    id: 'burnout',
    label: 'Running out of steam halfway',
    sublabel: 'Starting strong, then crashing into guilt later.',
  },
];

const HEAVINESS_LEVELS: readonly {
  score: number;
  label: string;
  mood: MascotMood;
  caption: (name: string) => string;
}[] = [
  {
    score: 1,
    label: 'Rarely',
    mood: 'idle',
    caption: (name) =>
      `${name} will stay light and out of your way until you want quiet company.`,
  },
  {
    score: 2,
    label: 'Sometimes',
    mood: 'idle',
    caption: (name) =>
      `${name} will offer gentle timers when ordinary chores feel a bit sticky.`,
  },
  {
    score: 3,
    label: 'Often',
    mood: 'thinking',
    caption: (name) =>
      `${name} will shrink tasks into tiny 2-minute steps so friction stays low.`,
  },
  {
    score: 4,
    label: 'Very often',
    mood: 'low_energy',
    caption: (name) =>
      `Small tasks really can feel like boulders. ${name} will keep every first move tiny.`,
  },
  {
    score: 5,
    label: 'Almost always',
    mood: 'low_energy',
    caption: (name) =>
      `Zero shame here. ${name} will default to ultra-soft starts where showing up counts.`,
  },
];

const PEAK_WINDOW_OPTIONS: readonly {
  id: FocusPeakWindow;
  label: string;
}[] = [
  { id: 'morning', label: 'Morning' },
  { id: 'afternoon', label: 'Afternoon' },
  { id: 'evening', label: 'Late evening' },
  { id: 'unpredictable', label: 'Honestly unpredictable' },
];

const DAILY_GOAL_OPTIONS: readonly {
  minutes: FocusDailyGoalMinutes;
  label: string;
}[] = [
  { minutes: 5, label: '5 min/day · Easy start' },
  { minutes: 10, label: '10 min/day · Steady' },
  { minutes: 15, label: '15 min/day · Focused' },
  { minutes: 25, label: '25 min/day · Deep flow' },
];

export interface FocusCheckInFlowProps {
  mascotId: MascotId;
  mascotName: string;
  initialProfile?: FocusProfile | null;
  completeCtaLabel?: string;
  onExitBack: () => void;
  onComplete: (profile: FocusProfile) => void;
}

export function FocusCheckInFlow({
  mascotId,
  mascotName,
  initialProfile,
  completeCtaLabel = 'Build my Focus Rhythm',
  onExitBack,
  onComplete,
}: FocusCheckInFlowProps) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reducedMotion = useEffectiveReducedMotion();

  const safeName = mascotName.trim() || (mascotId === 'capybara' ? 'Bara' : 'Hazel');

  const [step, setStep] = useState<CheckInStep>(0);
  const [primaryFriction, setPrimaryFriction] = useState<FocusProfileFriction | null>(
    initialProfile?.primaryFriction ?? null
  );
  const [heavinessScore, setHeavinessScore] = useState<number>(
    initialProfile?.heavinessScore ?? 3
  );
  const [peakWindow, setPeakWindow] = useState<FocusPeakWindow | null>(
    initialProfile?.peakWindow ?? null
  );
  const [dailyGoalMinutes, setDailyGoalMinutes] =
    useState<FocusDailyGoalMinutes | null>(initialProfile?.dailyGoalMinutes ?? null);
  const [notice, setNotice] = useState<string | null>(null);

  const progress = useSharedValue(0.25);

  const horizontalPadding =
    width >= layout.tabletBreakpoint ? layout.tabletGutter : layout.screenGutter;

  useEffect(() => {
    const target = (step + 1) / 4;
    if (reducedMotion) {
      progress.set(target);
      return;
    }
    progress.set(
      withTiming(target, {
        duration: 240,
        easing: Easing.out(Easing.cubic),
      })
    );
  }, [progress, reducedMotion, step]);

  const progressFillStyle = useAnimatedStyle(() => ({
    width: `${progress.get() * 100}%`,
  }));

  const currentHeaviness =
    HEAVINESS_LEVELS.find((item) => item.score === heavinessScore) ?? HEAVINESS_LEVELS[2];

  const handleBack = () => {
    triggerSelectionHaptic();
    setNotice(null);
    if (step > 0) {
      setStep((prev) => (prev - 1) as CheckInStep);
      return;
    }
    onExitBack();
  };

  const handleContinue = () => {
    setNotice(null);

    if (step === 0) {
      if (!primaryFriction) {
        triggerLightHaptic();
        setNotice('Choose whichever feels closest right now.');
        return;
      }
      triggerSelectionHaptic();
      setStep(1);
      return;
    }

    if (step === 1) {
      triggerSelectionHaptic();
      setStep(2);
      return;
    }

    if (step === 2) {
      if (!peakWindow) {
        triggerLightHaptic();
        setNotice('Pick the window that sounds most like your days.');
        return;
      }
      triggerSelectionHaptic();
      setStep(3);
      return;
    }

    if (!primaryFriction || !peakWindow || !dailyGoalMinutes) {
      triggerLightHaptic();
      setNotice('Pick a daily rhythm that feels light and doable.');
      return;
    }

    const nextProfile = createFocusProfile({
      primaryFriction,
      heavinessScore,
      peakWindow,
      dailyGoalMinutes,
      committedAt: initialProfile?.committedAt ?? null,
    });

    triggerSuccessHaptic();
    onComplete(nextProfile);
  };

  const questionTitle =
    step === 0
      ? 'What feels hardest right now?'
      : step === 1
        ? 'How often do small tasks feel strangely heavy?'
        : step === 2
          ? 'When does your brain feel most open to starting?'
          : 'Pick a daily rhythm that feels doable.';

  const questionSubtitle =
    step === 0
      ? `No wrong answers. ${safeName} adjusts to make starting softer.`
      : step === 1
        ? 'Slide or tap a level below to tune your starting pace.'
        : step === 2
          ? 'Your default energy and prompts will follow your natural wave.'
          : 'You can always change this later in one tap.';

  const ctaLabel = step === 3 ? completeCtaLabel : 'Continue';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={[styles.topBar, { paddingHorizontal: horizontalPadding }]}>
        <View style={styles.topBarInner}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={step === 0 ? 'Go back' : 'Previous question'}
            hitSlop={layout.hitSlop}
            onPress={handleBack}
            style={({ pressed }) => [
              styles.backButton,
              pressed ? styles.pressedOpacity : null,
            ]}
          >
            <ChevronLeft size={22} color={colors.textEspresso} strokeWidth={1.85} />
          </Pressable>

          <View
            accessible
            accessibilityLabel={`Question ${step + 1} of 4`}
            style={styles.progressTrack}
          >
            <Animated.View style={[styles.progressFill, progressFillStyle]} />
          </View>

          <Text style={styles.stepCounter}>{step + 1} of 4</Text>
        </View>
      </View>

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
        <Animated.View
          key={step}
          entering={reducedMotion ? undefined : FadeInRight.duration(220)}
          style={styles.contentColumn}
        >
          <View style={styles.headerBlock}>
            <Text style={typography.display}>{questionTitle}</Text>
            <Text style={styles.subtitle}>{questionSubtitle}</Text>
          </View>

          {step === 0 ? (
            <View accessibilityRole="radiogroup" style={styles.optionsList}>
              {FRICTION_OPTIONS.map((option) => {
                const isSelected = primaryFriction === option.id;
                return (
                  <Pressable
                    key={option.id}
                    accessibilityRole="radio"
                    accessibilityLabel={option.label}
                    accessibilityState={{ checked: isSelected }}
                    onPress={() => {
                      triggerLightHaptic();
                      setPrimaryFriction(option.id);
                      setNotice(null);
                    }}
                    style={({ pressed }) => [
                      styles.optionCard,
                      isSelected ? styles.optionCardSelected : null,
                      pressed ? styles.cardPressed : null,
                    ]}
                  >
                    <View style={styles.optionCopy}>
                      <Text style={styles.optionTitle}>{option.label}</Text>
                      <Text style={styles.optionSublabel}>{option.sublabel}</Text>
                    </View>
                    <View
                      style={[
                        styles.checkCircle,
                        isSelected ? styles.checkCircleSelected : null,
                      ]}
                    >
                      {isSelected ? (
                        <Check size={15} color={colors.textOnSage} strokeWidth={2.25} />
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          {step === 1 ? (
            <View style={styles.heavinessSection}>
              <View style={styles.heavinessHero}>
                <MascotStage
                  mascotId={mascotId}
                  mood={currentHeaviness.mood}
                  size="md"
                />
                <View style={styles.heavinessBadge}>
                  <Text style={styles.heavinessBadgeText} maxFontSizeMultiplier={1.2}>
                    {currentHeaviness.score} / 5 · {currentHeaviness.label}
                  </Text>
                </View>
                <Text style={styles.heavinessCaption}>
                  {currentHeaviness.caption(safeName)}
                </Text>
              </View>

              <View style={styles.scaleCard}>
                <View
                  accessibilityRole="radiogroup"
                  accessibilityLabel="How often small tasks feel heavy, 1 to 5"
                  style={styles.scaleRow}
                >
                  {HEAVINESS_LEVELS.map((item) => {
                    const isSelected = heavinessScore === item.score;
                    const isFilled = item.score <= heavinessScore;
                    return (
                      <Pressable
                        key={item.score}
                        accessibilityRole="radio"
                        accessibilityLabel={`Level ${item.score}, ${item.label}`}
                        accessibilityState={{ checked: isSelected }}
                        onPress={() => {
                          triggerSelectionHaptic();
                          setHeavinessScore(item.score);
                          setNotice(null);
                        }}
                        style={({ pressed }) => [
                          styles.scalePill,
                          isFilled ? styles.scalePillFilled : null,
                          isSelected ? styles.scalePillSelected : null,
                          pressed ? styles.pressedOpacity : null,
                        ]}
                      >
                        <Text
                          style={[
                            styles.scalePillText,
                            isSelected ? styles.scalePillTextSelected : null,
                          ]}
                          maxFontSizeMultiplier={1.2}
                        >
                          {item.score}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <View style={styles.scaleEndpointsRow}>
                  <Text style={styles.scaleEndpointLabel}>Rarely</Text>
                  <Text style={styles.scaleEndpointLabel}>Almost always</Text>
                </View>
              </View>
            </View>
          ) : null}

          {step === 2 ? (
            <View accessibilityRole="radiogroup" style={styles.optionsList}>
              {PEAK_WINDOW_OPTIONS.map((option) => {
                const isSelected = peakWindow === option.id;
                return (
                  <Pressable
                    key={option.id}
                    accessibilityRole="radio"
                    accessibilityLabel={option.label}
                    accessibilityState={{ checked: isSelected }}
                    onPress={() => {
                      triggerLightHaptic();
                      setPeakWindow(option.id);
                      setNotice(null);
                    }}
                    style={({ pressed }) => [
                      styles.optionCard,
                      isSelected ? styles.optionCardSelected : null,
                      pressed ? styles.cardPressed : null,
                    ]}
                  >
                    <Text style={styles.optionTitle}>{option.label}</Text>
                    <View
                      style={[
                        styles.checkCircle,
                        isSelected ? styles.checkCircleSelected : null,
                      ]}
                    >
                      {isSelected ? (
                        <Check size={15} color={colors.textOnSage} strokeWidth={2.25} />
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          {step === 3 ? (
            <View accessibilityRole="radiogroup" style={styles.optionsList}>
              {DAILY_GOAL_OPTIONS.map((option) => {
                const isSelected = dailyGoalMinutes === option.minutes;
                return (
                  <Pressable
                    key={option.minutes}
                    accessibilityRole="radio"
                    accessibilityLabel={option.label}
                    accessibilityState={{ checked: isSelected }}
                    onPress={() => {
                      triggerLightHaptic();
                      setDailyGoalMinutes(option.minutes);
                      setNotice(null);
                    }}
                    style={({ pressed }) => [
                      styles.optionCard,
                      isSelected ? styles.optionCardSelected : null,
                      pressed ? styles.cardPressed : null,
                    ]}
                  >
                    <Text style={styles.optionTitle}>{option.label}</Text>
                    <View
                      style={[
                        styles.checkCircle,
                        isSelected ? styles.checkCircleSelected : null,
                      ]}
                    >
                      {isSelected ? (
                        <Check size={15} color={colors.textOnSage} strokeWidth={2.25} />
                      ) : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          {notice ? (
            <View accessibilityLiveRegion="polite" style={styles.warmNotice}>
              <Text style={styles.warmNoticeText}>{notice}</Text>
            </View>
          ) : null}
        </Animated.View>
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
            accessibilityLabel={ctaLabel}
            onPress={handleContinue}
            style={({ pressed }) => [
              styles.primaryButton,
              pressed ? styles.primaryButtonPressed : null,
            ]}
          >
            <Text style={typography.button} maxFontSizeMultiplier={1.2}>
              {ctaLabel}
            </Text>
          </Pressable>
        </View>
      </View>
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
    paddingBottom: spacing.sm,
    alignItems: 'center',
  },
  topBarInner: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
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
  pressedOpacity: {
    opacity: 0.8,
  },
  progressTrack: {
    flex: 1,
    height: 7,
    borderRadius: radii.pill,
    backgroundColor: colors.borderLinen,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radii.pill,
    backgroundColor: colors.sageCta,
  },
  stepCounter: {
    ...typography.caption,
    minWidth: layout.minTouchTarget,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
  },
  contentColumn: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    gap: spacing.lg,
  },
  headerBlock: {
    gap: spacing.xs + 2,
  },
  subtitle: {
    ...typography.body,
    fontSize: 15,
    lineHeight: 22,
    color: colors.textCocoa,
  },
  optionsList: {
    gap: spacing.md,
  },
  optionCard: {
    minHeight: 58,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.input,
    borderCurve: 'continuous',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.base,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  optionCardSelected: {
    backgroundColor: colors.surfacePaper,
    borderColor: colors.sageCta,
    borderWidth: 2,
    borderRadius: radii.card,
    boxShadow: shadows.elevated,
  },
  cardPressed: {
    opacity: 0.9,
  },
  optionCopy: {
    flex: 1,
    gap: 2,
  },
  optionTitle: {
    ...typography.cardTitle,
    fontSize: 16,
    lineHeight: 22,
    flexShrink: 1,
    color: colors.textEspresso,
  },
  optionSublabel: {
    ...typography.caption,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textCocoa,
  },
  checkCircle: {
    width: 26,
    height: 26,
    borderRadius: radii.pill,
    borderColor: colors.borderLinen,
    borderWidth: 1.5,
    backgroundColor: colors.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircleSelected: {
    borderColor: colors.sageCta,
    backgroundColor: colors.sageCta,
  },
  heavinessSection: {
    gap: spacing.lg,
  },
  heavinessHero: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  heavinessBadge: {
    backgroundColor: colors.terracotta,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
  },
  heavinessBadgeText: {
    ...typography.caption,
    fontSize: 13,
    color: colors.textOnTerracotta,
    fontVariant: ['tabular-nums'],
  },
  heavinessCaption: {
    ...typography.body,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textEspresso,
    textAlign: 'center',
    maxWidth: 320,
  },
  scaleCard: {
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.composer,
    borderCurve: 'continuous',
    padding: spacing.gutter,
    gap: spacing.sm + 2,
    boxShadow: shadows.elevated,
  },
  scaleRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  scalePill: {
    flex: 1,
    minHeight: layout.minTouchTarget,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scalePillFilled: {
    backgroundColor: colors.mascotStage,
    borderColor: colors.sageAccent,
    borderWidth: 1.5,
  },
  scalePillSelected: {
    backgroundColor: colors.sageCta,
    borderColor: colors.sageCta,
  },
  scalePillText: {
    ...typography.button,
    fontSize: 15,
    color: colors.textEspresso,
    fontVariant: ['tabular-nums'],
  },
  scalePillTextSelected: {
    color: colors.textOnSage,
  },
  scaleEndpointsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  scaleEndpointLabel: {
    ...typography.caption,
    fontSize: 12,
    color: colors.textCocoa,
  },
  warmNotice: {
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.input,
    borderCurve: 'continuous',
    padding: spacing.base,
  },
  warmNoticeText: {
    ...typography.caption,
    fontSize: 14,
    color: colors.textEspresso,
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
});
