import { router } from 'expo-router';
import { Check, ChevronLeft } from 'lucide-react-native';
import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  type DefaultFocusMinutes,
  type FrictionChoice,
  useCompanionStore,
} from '@/store/useCompanionStore';
import { colors, layout, radii, shadows, spacing, typography } from '@/theme/tokens';
import { buildFocusBlueprint, type QuizAnswers } from '@/utils/focusBlueprint';
import {
  triggerLightHaptic,
  triggerSelectionHaptic,
  triggerSuccessHaptic,
} from '@/utils/haptics';

type QuizStepIndex = 0 | 1 | 2 | 3;

interface BlockerOption {
  label: string;
  friction: FrictionChoice;
}

const BLOCKER_OPTIONS: readonly BlockerOption[] = [
  {
    label: 'Starting tasks I already know how to do',
    friction: 'cant-start',
  },
  {
    label: 'Big chores feel too heavy to break down',
    friction: 'overwhelmed',
  },
  {
    label: 'Working alone without quiet company',
    friction: 'alone',
  },
  {
    label: 'Guilt from apps with red broken streaks',
    friction: 'guilt',
  },
];

const ENERGY_RHYTHM_OPTIONS: readonly string[] = [
  'Slow morning fog',
  'Afternoon energy crash',
  'Late-night overdrive',
  'Unpredictable day to day',
];

const SWEET_SPOT_OPTIONS: readonly { label: string; minutes: DefaultFocusMinutes }[] = [
  { label: '5-minute micro bursts', minutes: 5 },
  { label: '15-minute gentle blocks', minutes: 15 },
  { label: '25-minute deep sprints', minutes: 25 },
];

const SUPPORT_STYLE_OPTIONS: readonly string[] = [
  'Tiny 2-minute first steps',
  'Quiet Brown Noise in the background',
  'Calm company beside my desk',
  'A gentle daily nudge',
];

export default function PersonalizationQuizScreen() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const mascotName = useCompanionStore((state) => state.mascotName);
  const onboardingEntry = useCompanionStore((state) => state.onboardingEntry);
  const storedAnswers = useCompanionStore((state) => state.quizAnswers);
  const setPrimaryFriction = useCompanionStore((state) => state.setPrimaryFriction);
  const saveQuizBlueprint = useCompanionStore((state) => state.saveQuizBlueprint);
  const completeOnboarding = useCompanionStore((state) => state.completeOnboarding);

  const [step, setStep] = useState<QuizStepIndex>(0);
  const [blocker, setBlocker] = useState<string>(storedAnswers?.blocker ?? '');
  const [energyRhythm, setEnergyRhythm] = useState<string>(
    storedAnswers?.energyRhythm ?? ''
  );
  const [focusSweetSpot, setFocusSweetSpot] = useState<DefaultFocusMinutes | null>(
    storedAnswers?.focusSweetSpot ?? null
  );
  const [supportStyle, setSupportStyle] = useState<string>(
    storedAnswers?.supportStyle ?? ''
  );
  const [notice, setNotice] = useState<string | null>(null);

  const horizontalPadding =
    width >= layout.tabletBreakpoint ? layout.tabletGutter : layout.screenGutter;

  const progressRatio = (step + 1) / 4;

  const handleLightTap = () => {
    triggerLightHaptic();
  };

  const handleBack = () => {
    triggerSelectionHaptic();
    setNotice(null);

    if (step > 0) {
      setStep((prev) => (prev - 1) as QuizStepIndex);
      return;
    }

    if (onboardingEntry === 'quiz') {
      completeOnboarding();
      return;
    }

    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace('/(onboarding)/companion');
  };

  const handleContinue = () => {
    setNotice(null);

    if (step === 0) {
      if (!blocker) {
        handleLightTap();
        setNotice('Choose whichever feels closest right now.');
        return;
      }
      const matched = BLOCKER_OPTIONS.find((item) => item.label === blocker);
      if (matched) {
        setPrimaryFriction(matched.friction);
      }
      triggerSelectionHaptic();
      setStep(1);
      return;
    }

    if (step === 1) {
      if (!energyRhythm) {
        handleLightTap();
        setNotice('Pick the rhythm that sounds most like your days.');
        return;
      }
      triggerSelectionHaptic();
      setStep(2);
      return;
    }

    if (step === 2) {
      if (focusSweetSpot === null) {
        handleLightTap();
        setNotice('Pick the focus length that feels least intimidating.');
        return;
      }
      triggerSelectionHaptic();
      setStep(3);
      return;
    }

    if (!supportStyle || focusSweetSpot === null) {
      handleLightTap();
      setNotice('Choose one gentle support style to wrap up.');
      return;
    }

    const answers: QuizAnswers = {
      blocker,
      energyRhythm,
      focusSweetSpot,
      supportStyle,
    };

    const archetype = buildFocusBlueprint(answers, mascotName);
    saveQuizBlueprint(answers, archetype);
    triggerSuccessHaptic();
    router.push('/(onboarding)/analysis');
  };

  const questionTitle =
    step === 0
      ? 'What gets in your way most often?'
      : step === 1
        ? 'How does your energy usually move?'
        : step === 2
          ? 'What focus window feels easiest to start?'
          : `How should ${mascotName} support you first?`;

  const questionSubtitle =
    step === 0
      ? `No wrong answers. ${mascotName} uses this to keep starting gentle.`
      : step === 1
        ? 'Your daily defaults will adapt to match your battery.'
        : step === 2
          ? 'You can always change this in one tap on Focus Home.'
          : 'This sets up your personalized calm focus blueprint.';

  const ctaLabel = step === 3 ? 'Build my blueprint' : 'Continue';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={[styles.topBar, { paddingHorizontal: horizontalPadding }]}>
        <View style={styles.topBarInner}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={step === 0 ? 'Back' : 'Previous question'}
            hitSlop={layout.hitSlop}
            onPress={handleBack}
            style={({ pressed }) => [
              styles.backButton,
              pressed ? styles.pressedOpacity : null,
            ]}
          >
            <ChevronLeft size={22} color={colors.textEspresso} strokeWidth={1.75} />
          </Pressable>

          <View
            accessible
            accessibilityLabel={`Question ${step + 1} of 4`}
            style={styles.progressTrack}
          >
            <View
              style={[styles.progressFill, { width: `${progressRatio * 100}%` }]}
            />
          </View>

          <Text style={styles.stepCounter}>{step + 1} of 4</Text>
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
          <View style={styles.headerBlock}>
            <Text style={typography.display}>{questionTitle}</Text>
            <Text style={styles.subtitle}>{questionSubtitle}</Text>
          </View>

          {step === 0 ? (
            <View accessibilityRole="radiogroup" style={styles.optionsList}>
              {BLOCKER_OPTIONS.map((option) => {
                const isSelected = blocker === option.label;
                return (
                  <Pressable
                    key={option.label}
                    accessibilityRole="radio"
                    accessibilityLabel={option.label}
                    accessibilityState={{ checked: isSelected }}
                    onPress={() => {
                      handleLightTap();
                      setBlocker(option.label);
                      setNotice(null);
                    }}
                    style={({ pressed }) => [
                      styles.optionCard,
                      isSelected ? styles.optionCardSelected : null,
                      pressed ? styles.cardPressed : null,
                    ]}
                  >
                    <Text style={styles.optionText}>{option.label}</Text>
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
            <View accessibilityRole="radiogroup" style={styles.optionsList}>
              {ENERGY_RHYTHM_OPTIONS.map((label) => {
                const isSelected = energyRhythm === label;
                return (
                  <Pressable
                    key={label}
                    accessibilityRole="radio"
                    accessibilityLabel={label}
                    accessibilityState={{ checked: isSelected }}
                    onPress={() => {
                      handleLightTap();
                      setEnergyRhythm(label);
                      setNotice(null);
                    }}
                    style={({ pressed }) => [
                      styles.optionCard,
                      isSelected ? styles.optionCardSelected : null,
                      pressed ? styles.cardPressed : null,
                    ]}
                  >
                    <Text style={styles.optionText}>{label}</Text>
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

          {step === 2 ? (
            <View accessibilityRole="radiogroup" style={styles.optionsList}>
              {SWEET_SPOT_OPTIONS.map((option) => {
                const isSelected = focusSweetSpot === option.minutes;
                return (
                  <Pressable
                    key={option.minutes}
                    accessibilityRole="radio"
                    accessibilityLabel={option.label}
                    accessibilityState={{ checked: isSelected }}
                    onPress={() => {
                      handleLightTap();
                      setFocusSweetSpot(option.minutes);
                      setNotice(null);
                    }}
                    style={({ pressed }) => [
                      styles.optionCard,
                      isSelected ? styles.optionCardSelected : null,
                      pressed ? styles.cardPressed : null,
                    ]}
                  >
                    <Text style={styles.optionText}>{option.label}</Text>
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
              {SUPPORT_STYLE_OPTIONS.map((label) => {
                const isSelected = supportStyle === label;
                return (
                  <Pressable
                    key={label}
                    accessibilityRole="radio"
                    accessibilityLabel={label}
                    accessibilityState={{ checked: isSelected }}
                    onPress={() => {
                      handleLightTap();
                      setSupportStyle(label);
                      setNotice(null);
                    }}
                    style={({ pressed }) => [
                      styles.optionCard,
                      isSelected ? styles.optionCardSelected : null,
                      pressed ? styles.cardPressed : null,
                    ]}
                  >
                    <Text style={styles.optionText}>{label}</Text>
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
            accessibilityLabel={ctaLabel}
            onPress={handleContinue}
            style={({ pressed }) => [
              styles.primaryButton,
              pressed ? styles.primaryButtonPressed : null,
            ]}
          >
            <Text style={typography.button} maxFontSizeMultiplier={1.35}>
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressedOpacity: {
    opacity: 0.78,
  },
  progressTrack: {
    flex: 1,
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
  stepCounter: {
    ...typography.caption,
    minWidth: layout.minTouchTarget,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingTop: spacing.base,
    paddingBottom: spacing.lg,
  },
  contentColumn: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    gap: spacing.lg,
  },
  headerBlock: {
    gap: spacing.sm,
  },
  subtitle: {
    ...typography.body,
    color: colors.textCocoa,
  },
  optionsList: {
    gap: spacing.md,
  },
  optionCard: {
    minHeight: 58,
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.base,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  optionCardSelected: {
    borderColor: colors.sageAccent,
    borderWidth: 2,
    boxShadow: shadows.elevated,
  },
  cardPressed: {
    opacity: 0.9,
  },
  optionText: {
    ...typography.body,
    flex: 1,
    color: colors.textEspresso,
  },
  checkCircle: {
    width: 26,
    height: 26,
    borderRadius: radii.pill,
    borderColor: colors.borderLinen,
    borderWidth: 1.5,
    backgroundColor: colors.surfaceSand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircleSelected: {
    borderColor: colors.sageCta,
    backgroundColor: colors.sageCta,
  },
  warmNotice: {
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.card,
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
});
