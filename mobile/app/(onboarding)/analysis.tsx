import { router } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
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
import { useCompanionStore } from '@/store/useCompanionStore';
import { colors, layout, radii, shadows, spacing, typography } from '@/theme/tokens';
import { buildFocusBlueprint } from '@/utils/focusBlueprint';
import { triggerSelectionHaptic, triggerSuccessHaptic } from '@/utils/haptics';
import { useEffectiveReducedMotion } from '@/utils/motion';

const ANALYSIS_DURATION_MS = 1500;

export default function FocusBlueprintAnalysisScreen() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reducedMotion = useEffectiveReducedMotion();

  const mascotId = useCompanionStore((state) => state.mascotId);
  const mascotName = useCompanionStore((state) => state.mascotName);
  const authUser = useCompanionStore((state) => state.authUser);
  const onboardingEntry = useCompanionStore((state) => state.onboardingEntry);
  const storedArchetype = useCompanionStore((state) => state.focusArchetype);
  const applyBlueprintDefaults = useCompanionStore(
    (state) => state.applyBlueprintDefaults
  );
  const completeOnboarding = useCompanionStore((state) => state.completeOnboarding);

  const blueprint =
    storedArchetype ??
    buildFocusBlueprint(
      {
        blocker: 'Starting tasks I already know how to do',
        energyRhythm: 'Unpredictable day to day',
        focusSweetSpot: 5,
        supportStyle: 'Tiny 2-minute first steps',
      },
      mascotName
    );

  const [isAnalyzing, setIsAnalyzing] = useState(!reducedMotion);
  const [stageMood, setStageMood] = useState<MascotMood>('celebrating');
  const hasAppliedDefaultsRef = useRef(false);

  const horizontalPadding =
    width >= layout.tabletBreakpoint ? layout.tabletGutter : layout.screenGutter;

  useEffect(() => {
    if (reducedMotion) {
      setIsAnalyzing(false);
      return;
    }

    const timer = setTimeout(() => {
      setIsAnalyzing(false);
      triggerSuccessHaptic();
    }, ANALYSIS_DURATION_MS);

    return () => clearTimeout(timer);
  }, [reducedMotion]);

  useEffect(() => {
    if (isAnalyzing || hasAppliedDefaultsRef.current) return;
    hasAppliedDefaultsRef.current = true;
    applyBlueprintDefaults(blueprint);
  }, [applyBlueprintDefaults, blueprint, isAnalyzing]);

  useEffect(() => {
    if (isAnalyzing || stageMood !== 'celebrating' || !reducedMotion) return;
    const timeout = setTimeout(() => setStageMood('idle'), 1400);
    return () => clearTimeout(timeout);
  }, [isAnalyzing, reducedMotion, stageMood]);

  const isReturningOrSignedIn =
    onboardingEntry === 'quiz' || Boolean(authUser?.email);

  const primaryCtaLabel = isReturningOrSignedIn
    ? 'Save & return to Tadstep'
    : 'Save my plan';

  const handlePrimaryAction = () => {
    triggerSelectionHaptic();

    if (isReturningOrSignedIn) {
      completeOnboarding();
      return;
    }

    router.push('/(onboarding)/signup');
  };

  const energyTagLabel =
    blueprint.recommendedEnergy === 'low'
      ? 'Low energy start'
      : blueprint.recommendedEnergy === 'high'
        ? 'High energy pace'
        : 'Steady medium pace';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      {isAnalyzing ? (
        <View style={[styles.analyzingContainer, { paddingHorizontal: horizontalPadding }]}>
          <View style={styles.analyzingCard}>
            <MascotStage mascotId={mascotId} mood="thinking" size="md" />
            <ActivityIndicator size="small" color={colors.sageCta} />
            <Text style={[typography.screenTitle, styles.centeredText]}>
              Building your calm focus plan...
            </Text>
            <Text style={styles.analyzingSubtitle}>
              {mascotName} is tuning your focus window and starting habits.
            </Text>
          </View>
        </View>
      ) : (
        <>
          <ScrollView
            contentInsetAdjustmentBehavior="automatic"
            contentContainerStyle={[
              styles.scrollContent,
              { paddingHorizontal: horizontalPadding },
            ]}
          >
            <View style={styles.contentColumn}>
              <Text style={[typography.display, styles.centeredText]}>
                Your Calm Focus Blueprint
              </Text>

              <View style={styles.summaryCard}>
                <MascotStage
                  mascotId={mascotId}
                  mood={stageMood}
                  size="sm"
                  onMoodAnimationComplete={() => setStageMood('idle')}
                />

                <View style={styles.archetypeBadge}>
                  <Text style={styles.archetypeBadgeText} maxFontSizeMultiplier={1.25}>
                    {blueprint.title}
                  </Text>
                </View>

                <Text style={styles.summaryCopy}>{blueprint.summary}</Text>

                <View style={styles.defaultsRow}>
                  <View style={styles.defaultChip}>
                    <Text style={styles.defaultChipText} maxFontSizeMultiplier={1.2}>
                      {blueprint.recommendedMinutes}m default
                    </Text>
                  </View>
                  <View style={styles.defaultChip}>
                    <Text style={styles.defaultChipText} maxFontSizeMultiplier={1.2}>
                      {energyTagLabel}
                    </Text>
                  </View>
                  {blueprint.recommendedSoundscape === 'brown_noise' ? (
                    <View style={styles.defaultChip}>
                      <Text style={styles.defaultChipText} maxFontSizeMultiplier={1.2}>
                        Brown Noise on
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>

              <View style={styles.recommendationsCard}>
                <Text style={typography.cardTitle}>Tailored for how you work</Text>
                <View style={styles.recommendationsList}>
                  {blueprint.recommendations.map((item) => (
                    <View key={item} style={styles.recommendationRow}>
                      <View style={styles.checkDot}>
                        <Check size={14} color={colors.textOnSage} strokeWidth={2.25} />
                      </View>
                      <Text style={styles.recommendationText}>{item}</Text>
                    </View>
                  ))}
                </View>
              </View>

              <Text style={styles.nonMedicalNote}>
                This habit blueprint simply tunes your Tadstep defaults and is not a
                clinical or medical assessment.
              </Text>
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
                accessibilityLabel={primaryCtaLabel}
                onPress={handlePrimaryAction}
                style={({ pressed }) => [
                  styles.primaryButton,
                  pressed ? styles.primaryButtonPressed : null,
                ]}
              >
                <Text style={typography.button} maxFontSizeMultiplier={1.35}>
                  {primaryCtaLabel}
                </Text>
              </Pressable>
            </View>
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  analyzingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  analyzingCard: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.sheet,
    borderCurve: 'continuous',
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.md,
  },
  analyzingSubtitle: {
    ...typography.body,
    color: colors.textCocoa,
    textAlign: 'center',
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },
  contentColumn: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    gap: spacing.lg,
  },
  centeredText: {
    textAlign: 'center',
  },
  summaryCard: {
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
    color: colors.textCocoa,
    textAlign: 'center',
  },
  defaultsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  defaultChip: {
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  defaultChipText: {
    ...typography.caption,
    color: colors.textEspresso,
  },
  recommendationsCard: {
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    padding: spacing.gutter,
    gap: spacing.base,
  },
  recommendationsList: {
    gap: spacing.md,
  },
  recommendationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  checkDot: {
    width: 24,
    height: 24,
    marginTop: 1,
    borderRadius: radii.pill,
    backgroundColor: colors.sageCta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recommendationText: {
    ...typography.body,
    fontSize: 15,
    lineHeight: 22,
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
