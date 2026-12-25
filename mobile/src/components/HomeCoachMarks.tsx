import { Compass, Heart, Sparkles } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, layout, radii, shadows, spacing, typography } from '@/theme/tokens';
import { triggerSelectionHaptic, triggerSuccessHaptic } from '@/utils/haptics';

interface CoachStep {
  id: string;
  title: string;
  body: string;
  icon: 'energy' | 'routines' | 'room';
}

const COACH_STEPS: readonly CoachStep[] = [
  {
    id: 'energy',
    title: 'Start at your energy level',
    body: 'Tap Foggy, Steady, or Wired each day, or try a 1-min warm-up whenever starting feels heavy.',
    icon: 'energy',
  },
  {
    id: 'routines',
    title: 'Routines and Voice Brain Dump',
    body: 'Follow step-by-step routines or dump scattered thoughts in Tasks for instant micro-steps.',
    icon: 'routines',
  },
  {
    id: 'room',
    title: 'Grow your Cozy Room together',
    body: 'Every tiny win earns Acorns and Bond XP for Hazel and Bara, with zero streak guilt.',
    icon: 'room',
  },
];

export interface HomeCoachMarksProps {
  visible: boolean;
  onDismiss: () => void;
}

export function HomeCoachMarks({ visible, onDismiss }: HomeCoachMarksProps) {
  const [stepIndex, setStepIndex] = useState(0);

  const current = COACH_STEPS[stepIndex] ?? COACH_STEPS[0];
  const isLast = stepIndex >= COACH_STEPS.length - 1;

  const handleClose = () => {
    triggerSelectionHaptic();
    setStepIndex(0);
    onDismiss();
  };

  const handleNext = () => {
    if (isLast) {
      triggerSuccessHaptic();
      setStepIndex(0);
      onDismiss();
      return;
    }
    triggerSelectionHaptic();
    setStepIndex((prev) => Math.min(COACH_STEPS.length - 1, prev + 1));
  };

  if (!visible) {
    return null;
  }

  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <Pressable
          accessibilityLabel="Close quick tour"
          onPress={handleClose}
          style={[StyleSheet.absoluteFill, styles.backdrop]}
        />
        <View style={styles.card}>
          <View style={styles.topRow}>
            <Text style={styles.stepLabel} maxFontSizeMultiplier={1.2}>
              Quick tour · {stepIndex + 1}/{COACH_STEPS.length}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Skip quick tour"
              hitSlop={layout.hitSlop}
              onPress={handleClose}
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

          <View style={styles.iconCircle}>
            {current.icon === 'energy' ? (
              <Sparkles size={22} color={colors.sageCta} strokeWidth={1.9} />
            ) : current.icon === 'routines' ? (
              <Compass size={22} color={colors.sageCta} strokeWidth={1.9} />
            ) : (
              <Heart size={22} color={colors.sageCta} strokeWidth={1.9} />
            )}
          </View>

          <Text style={styles.title}>{current.title}</Text>
          <Text style={styles.body}>{current.body}</Text>

          <View style={styles.dotsRow} accessible={false}>
            {COACH_STEPS.map((step, idx) => (
              <View
                key={step.id}
                style={[styles.dot, idx === stepIndex ? styles.dotActive : null]}
              />
            ))}
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isLast ? 'Finish quick tour' : 'Next tip'}
            onPress={handleNext}
            style={({ pressed }) => [
              styles.primaryButton,
              pressed ? styles.primaryButtonPressed : null,
            ]}
          >
            <Text style={typography.button} maxFontSizeMultiplier={1.2}>
              {isLast ? "Let's go" : 'Next'}
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: layout.screenGutter,
  },
  backdrop: {
    backgroundColor: 'rgba(46, 38, 32, 0.45)',
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.sheet,
    borderCurve: 'continuous',
    padding: spacing.lg,
    gap: spacing.md,
    boxShadow: shadows.elevated,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepLabel: {
    ...typography.caption,
    fontSize: 13,
    color: colors.sageCta,
    fontVariant: ['tabular-nums'],
  },
  skipButton: {
    minHeight: 44,
    paddingHorizontal: spacing.sm,
    justifyContent: 'center',
  },
  skipText: {
    ...typography.caption,
    fontSize: 14,
    color: colors.textCocoa,
  },
  pressedOpacity: {
    opacity: 0.78,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...typography.screenTitle,
    fontSize: 21,
    lineHeight: 27,
    color: colors.textEspresso,
  },
  body: {
    ...typography.body,
    fontSize: 15,
    lineHeight: 22,
    color: colors.textCocoa,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.borderLinen,
  },
  dotActive: {
    width: 24,
    backgroundColor: colors.sageCta,
  },
  primaryButton: {
    minHeight: layout.minTouchTarget,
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
