import { Check, ChevronLeft, CircleDot } from 'lucide-react-native';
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
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { MascotStage, type MascotMood } from '@/components/MascotStage';
import type { MascotId } from '@/store/useCompanionStore';
import { colors, layout, radii, shadows, spacing, typography } from '@/theme/tokens';
import {
  type FocusProfile,
  getFocusProfileInsights,
} from '@/utils/focusProfile';
import { triggerSelectionHaptic, triggerSuccessHaptic } from '@/utils/haptics';
import { useEffectiveReducedMotion } from '@/utils/motion';

const TOTAL_BUILD_MS = 2200;

const BEFORE_POINTS: readonly string[] = [
  'Staring at a giant task with no clear first move',
  'Ten loose thoughts fighting for attention at once',
  'Guilt from apps with red broken streaks',
];

const AFTER_POINTS: readonly string[] = [
  'One calm 2-minute micro-step shown at a time',
  'Stray thoughts parked safely in Brain Dump',
  'A cozy desk buddy with zero-guilt daily rhythm',
];

interface AnimatedMeterBarProps {
  label: string;
  value: number;
  reducedMotion: boolean;
  delayMs: number;
}

function AnimatedMeterBar({
  label,
  value,
  reducedMotion,
  delayMs,
}: AnimatedMeterBarProps) {
  const fill = useSharedValue(reducedMotion ? value / 100 : 0);

  useEffect(() => {
    const target = Math.max(0, Math.min(1, value / 100));
    if (reducedMotion) {
      fill.set(target);
      return;
    }

    const timer = setTimeout(() => {
      fill.set(
        withTiming(target, {
          duration: 520,
          easing: Easing.out(Easing.cubic),
        })
      );
    }, delayMs);

    return () => clearTimeout(timer);
  }, [delayMs, fill, reducedMotion, value]);

  const barStyle = useAnimatedStyle(() => ({
    width: `${Math.round(fill.get() * 100)}%`,
  }));

  return (
    <View style={styles.meterItem}>
      <View style={styles.meterLabelRow}>
        <Text style={styles.meterLabel}>{label}</Text>
        <Text style={styles.meterValue}>{value}%</Text>
      </View>
      <View style={styles.meterTrack}>
        <Animated.View style={[styles.meterFill, barStyle]} />
      </View>
    </View>
  );
}

export interface FocusProfileRevealProps {
  profile: FocusProfile;
  mascotId: MascotId;
  mascotName: string;
  primaryCtaLabel: string;
  onPrimaryAction: () => void;
  onBack?: () => void;
}

export function FocusProfileReveal({
  profile,
  mascotId,
  mascotName,
  primaryCtaLabel,
  onPrimaryAction,
  onBack,
}: FocusProfileRevealProps) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reducedMotion = useEffectiveReducedMotion();

  const safeName = mascotName.trim() || (mascotId === 'capybara' ? 'Bara' : 'Hazel');
  const insights = getFocusProfileInsights(profile, safeName);

  const [isBuilding, setIsBuilding] = useState(!reducedMotion);
  const [buildStep, setBuildStep] = useState<0 | 1 | 2>(0);
  const [stageMood, setStageMood] = useState<MascotMood>('celebrating');

  const stageBar0 = useSharedValue(reducedMotion ? 1 : 0);
  const stageBar1 = useSharedValue(reducedMotion ? 1 : 0);
  const stageBar2 = useSharedValue(reducedMotion ? 1 : 0);

  const horizontalPadding =
    width >= layout.tabletBreakpoint ? layout.tabletGutter : layout.screenGutter;

  useEffect(() => {
    if (reducedMotion) {
      setIsBuilding(false);
      return;
    }

    stageBar0.set(withTiming(1, { duration: 700, easing: Easing.out(Easing.quad) }));

    const t1 = setTimeout(() => {
      setBuildStep(1);
      stageBar1.set(withTiming(1, { duration: 700, easing: Easing.out(Easing.quad) }));
    }, 730);

    const t2 = setTimeout(() => {
      setBuildStep(2);
      stageBar2.set(withTiming(1, { duration: 700, easing: Easing.out(Easing.quad) }));
    }, 1460);

    const tDone = setTimeout(() => {
      setIsBuilding(false);
      triggerSuccessHaptic();
    }, TOTAL_BUILD_MS);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(tDone);
    };
  }, [reducedMotion, stageBar0, stageBar1, stageBar2]);

  useEffect(() => {
    if (isBuilding || stageMood !== 'celebrating' || !reducedMotion) return;
    const timer = setTimeout(() => setStageMood('idle'), 1400);
    return () => clearTimeout(timer);
  }, [isBuilding, reducedMotion, stageMood]);

  const bar0Style = useAnimatedStyle(() => ({
    width: `${Math.round(stageBar0.get() * 100)}%`,
  }));
  const bar1Style = useAnimatedStyle(() => ({
    width: `${Math.round(stageBar1.get() * 100)}%`,
  }));
  const bar2Style = useAnimatedStyle(() => ({
    width: `${Math.round(stageBar2.get() * 100)}%`,
  }));

  const buildStages = [
    { label: 'Reading your focus style...', style: bar0Style },
    { label: 'Tuning your micro-step pace...', style: bar1Style },
    { label: `Preparing ${safeName}'s desk...`, style: bar2Style },
  ];

  const activeHeadline = buildStages[buildStep]?.label ?? buildStages[0].label;

  if (isBuilding) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
        <View style={[styles.buildingContainer, { paddingHorizontal: horizontalPadding }]}>
          <View style={styles.buildingColumn}>
            <MascotStage mascotId={mascotId} mood="thinking" size="md" />
            <Text style={[typography.screenTitle, styles.centeredText]}>
              {activeHeadline}
            </Text>
            <View style={styles.buildingCard}>
              <View style={styles.buildBarsList}>
                {buildStages.map((item, idx) => (
                  <View key={item.label} style={styles.buildBarRow}>
                    <Text
                      style={[
                        styles.buildBarLabel,
                        idx <= buildStep ? styles.buildBarLabelActive : null,
                      ]}
                    >
                      {item.label}
                    </Text>
                    <View style={styles.buildBarTrack}>
                      <Animated.View style={[styles.buildBarFill, item.style]} />
                    </View>
                  </View>
                ))}
              </View>
            </View>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      {onBack ? (
        <View style={[styles.topBar, { paddingHorizontal: horizontalPadding }]}>
          <View style={styles.topBarInner}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back to check-in"
              hitSlop={layout.hitSlop}
              onPress={() => {
                triggerSelectionHaptic();
                onBack();
              }}
              style={({ pressed }) => [
                styles.backButton,
                pressed ? styles.pressedOpacity : null,
              ]}
            >
              <ChevronLeft size={22} color={colors.textEspresso} strokeWidth={1.85} />
            </Pressable>
            <Text style={typography.caption}>Your Focus Rhythm</Text>
            <View style={styles.topBarSpacer} />
          </View>
        </View>
      ) : null}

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
          entering={reducedMotion ? undefined : FadeIn.duration(260)}
          style={styles.contentColumn}
        >
          <View style={styles.revealHero}>
            <MascotStage
              mascotId={mascotId}
              mood={stageMood}
              size="md"
              onMoodAnimationComplete={() => setStageMood('idle')}
            />
            <Text style={[typography.display, styles.centeredText]}>
              Your Focus Rhythm
            </Text>
          </View>

          <View style={styles.summaryCard}>
            <View style={styles.archetypeBadge}>
              <Text style={styles.archetypeBadgeText} maxFontSizeMultiplier={1.2}>
                {insights.archetypeTitle}
              </Text>
            </View>

            <Text style={styles.summaryCopy}>{insights.summary}</Text>

            <View style={styles.tipBox}>
              <Text style={styles.tipLabel}>{safeName}&apos;s first tip</Text>
              <Text style={styles.tipText}>{insights.companionTip}</Text>
            </View>
          </View>

          <View style={styles.sectionBlock}>
            <Text style={styles.sectionHeading}>Visual Focus Meter</Text>
            <View style={styles.meterCard}>
              <AnimatedMeterBar
                label="Start Friction"
                value={insights.meters.startFriction}
                reducedMotion={reducedMotion}
                delayMs={60}
              />
              <AnimatedMeterBar
                label="Time Awareness"
                value={insights.meters.timeAwareness}
                reducedMotion={reducedMotion}
                delayMs={180}
              />
              <AnimatedMeterBar
                label="Mental Clutter"
                value={insights.meters.mentalClutter}
                reducedMotion={reducedMotion}
                delayMs={300}
              />
            </View>
          </View>

          <View style={styles.comparisonWrap}>
            <Text style={styles.sectionHeading}>Before vs After with Tadstep</Text>

            <View style={styles.beforeCard}>
              <Text style={styles.beforeHeading}>Before Tadstep</Text>
              <View style={styles.pointsList}>
                {BEFORE_POINTS.map((point) => (
                  <View key={point} style={styles.pointRow}>
                    <CircleDot size={15} color={colors.textCocoa} strokeWidth={1.9} />
                    <Text style={styles.beforePointText}>{point}</Text>
                  </View>
                ))}
              </View>
            </View>

            <View style={styles.afterCard}>
              <Text style={styles.afterHeading}>With Tadstep</Text>
              <View style={styles.pointsList}>
                {AFTER_POINTS.map((point) => (
                  <View key={point} style={styles.pointRow}>
                    <View style={styles.sageCheckBadge}>
                      <Check size={13} color={colors.textOnSage} strokeWidth={2.4} />
                    </View>
                    <Text style={styles.afterPointText}>{point}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>

          <Text style={styles.nonMedicalNote}>
            Tailored from your answers to guide Tadstep. Not a medical diagnosis.
          </Text>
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
            accessibilityLabel={primaryCtaLabel}
            onPress={() => {
              triggerSelectionHaptic();
              onPrimaryAction();
            }}
            style={({ pressed }) => [
              styles.primaryButton,
              pressed ? styles.primaryButtonPressed : null,
            ]}
          >
            <Text style={typography.button} maxFontSizeMultiplier={1.2}>
              {primaryCtaLabel}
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
  topBarSpacer: {
    width: layout.minTouchTarget,
  },
  pressedOpacity: {
    opacity: 0.8,
  },
  buildingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buildingColumn: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignItems: 'center',
    gap: spacing.lg,
  },
  buildingCard: {
    width: '100%',
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.composer,
    borderCurve: 'continuous',
    padding: spacing.gutter,
    boxShadow: shadows.elevated,
  },
  buildBarsList: {
    width: '100%',
    gap: spacing.md,
  },
  buildBarRow: {
    gap: 6,
  },
  buildBarLabel: {
    ...typography.caption,
    fontSize: 13,
    color: colors.textCocoa,
  },
  buildBarLabelActive: {
    color: colors.textEspresso,
  },
  buildBarTrack: {
    width: '100%',
    height: 7,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    overflow: 'hidden',
  },
  buildBarFill: {
    height: '100%',
    borderRadius: radii.pill,
    backgroundColor: colors.sageCta,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingTop: spacing.base,
    paddingBottom: spacing.xxl,
  },
  contentColumn: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    gap: spacing.lg,
  },
  revealHero: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  centeredText: {
    textAlign: 'center',
  },
  sectionBlock: {
    gap: spacing.sm + 2,
  },
  sectionHeading: {
    ...typography.sectionTitle,
    paddingHorizontal: spacing.xs,
  },
  summaryCard: {
    backgroundColor: colors.surfacePaper,
    borderColor: colors.sageAccent,
    borderWidth: 1.5,
    borderRadius: radii.composer,
    borderCurve: 'continuous',
    padding: spacing.gutter,
    alignItems: 'center',
    gap: spacing.md,
    boxShadow: shadows.elevated,
  },
  archetypeBadge: {
    backgroundColor: colors.terracotta,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.base,
    paddingVertical: 6,
  },
  archetypeBadgeText: {
    ...typography.button,
    fontSize: 14,
    color: colors.textOnTerracotta,
  },
  summaryCopy: {
    ...typography.body,
    fontSize: 15,
    lineHeight: 22,
    color: colors.textCocoa,
    textAlign: 'center',
  },
  tipBox: {
    width: '100%',
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.input,
    borderCurve: 'continuous',
    padding: spacing.md,
    gap: 4,
  },
  tipLabel: {
    ...typography.caption,
    color: colors.sageCta,
  },
  tipText: {
    ...typography.body,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textEspresso,
  },
  meterCard: {
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    padding: spacing.gutter,
    gap: spacing.md,
  },
  meterItem: {
    gap: 6,
  },
  meterLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  meterLabel: {
    ...typography.body,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textEspresso,
  },
  meterValue: {
    ...typography.caption,
    color: colors.sageCta,
    fontVariant: ['tabular-nums'],
  },
  meterTrack: {
    width: '100%',
    height: 9,
    borderRadius: radii.pill,
    backgroundColor: colors.canvas,
    overflow: 'hidden',
  },
  meterFill: {
    height: '100%',
    borderRadius: radii.pill,
    backgroundColor: colors.sageCta,
  },
  comparisonWrap: {
    gap: spacing.sm + 2,
  },
  beforeCard: {
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    padding: spacing.base,
    gap: spacing.sm + 2,
  },
  beforeHeading: {
    ...typography.caption,
    fontSize: 13,
    color: colors.textCocoa,
  },
  afterCard: {
    backgroundColor: colors.mascotStage,
    borderColor: colors.sageAccent,
    borderWidth: 1.5,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    padding: spacing.base,
    gap: spacing.sm + 2,
  },
  afterHeading: {
    ...typography.caption,
    fontSize: 13,
    color: colors.sageCta,
  },
  pointsList: {
    gap: spacing.sm + 2,
  },
  pointRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm + 2,
  },
  beforePointText: {
    ...typography.body,
    fontSize: 14,
    lineHeight: 20,
    flex: 1,
    color: colors.textCocoa,
  },
  sageCheckBadge: {
    width: 22,
    height: 22,
    borderRadius: radii.pill,
    backgroundColor: colors.sageCta,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  afterPointText: {
    ...typography.body,
    fontSize: 14,
    lineHeight: 20,
    flex: 1,
    color: colors.textEspresso,
  },
  nonMedicalNote: {
    ...typography.caption,
    textAlign: 'center',
    paddingHorizontal: spacing.sm,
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
