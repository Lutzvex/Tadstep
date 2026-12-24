import { router } from 'expo-router';
import { Bell, CalendarCheck, Check, ShieldCheck } from 'lucide-react-native';
import { useState } from 'react';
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

import { MascotStage } from '@/components/MascotStage';
import { TadstepLogo } from '@/components/TadstepLogo';
import {
  presentProPaywall,
  restoreProPurchases,
  useIsPro,
} from '@/services/purchases';
import { useCompanionStore } from '@/store/useCompanionStore';
import { colors, layout, radii, shadows, spacing, typography } from '@/theme/tokens';
import { triggerSelectionHaptic, triggerSuccessHaptic } from '@/utils/haptics';

type PlanChoice = 'annual' | 'monthly';

interface TimelineMilestone {
  id: string;
  dayLabel: string;
  title: string;
  detail: string;
  icon: 'today' | 'reminder' | 'billing';
}

const TRIAL_TIMELINE: readonly TimelineMilestone[] = [
  {
    id: 'today',
    dayLabel: 'Today · $0',
    title: 'Full Tadstep Pro unlocked',
    detail: 'Unlimited body doubling sessions, AI micro-steps, and your full Cozy Room.',
    icon: 'today',
  },
  {
    id: 'day-12',
    dayLabel: 'Day 12 · Reminder',
    title: 'Friendly two-day heads-up',
    detail: 'We notify you before anything bills so you never forget an active trial.',
    icon: 'reminder',
  },
  {
    id: 'day-14',
    dayLabel: 'Day 14 · Billing starts',
    title: 'Continue only if it helps',
    detail: 'Cancel in one tap anytime before Day 14 and pay nothing.',
    icon: 'billing',
  },
];

export default function OnboardingPaywallScreen() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const mascotId = useCompanionStore((state) => state.mascotId);
  const mascotName = useCompanionStore((state) => state.mascotName);
  const markTrialStartedIfUnset = useCompanionStore(
    (state) => state.markTrialStartedIfUnset
  );
  const isPro = useIsPro();

  const [selectedPlan, setSelectedPlan] = useState<PlanChoice>('annual');
  const [isBusy, setIsBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const horizontalPadding =
    width >= layout.tabletBreakpoint ? layout.tabletGutter : layout.screenGutter;

  const handleSelectPlan = (plan: PlanChoice) => {
    triggerSelectionHaptic();
    setSelectedPlan(plan);
    setStatusMessage(null);
  };

  const handleContinueFree = () => {
    triggerSelectionHaptic();
    router.push('/(onboarding)/setup-permissions');
  };

  const handlePrimaryAction = async () => {
    if (isBusy) return;

    if (isPro) {
      markTrialStartedIfUnset();
      triggerSuccessHaptic();
      router.push('/(onboarding)/setup-permissions');
      return;
    }

    setIsBusy(true);
    setStatusMessage(null);

    const outcome = await presentProPaywall();
    setIsBusy(false);

    if (outcome === 'purchased' || outcome === 'restored') {
      markTrialStartedIfUnset();
      triggerSuccessHaptic();
      router.push('/(onboarding)/setup-permissions');
      return;
    }

    if (outcome === 'cancelled') {
      setStatusMessage('No rush. You can continue with the free plan anytime.');
      return;
    }

    setStatusMessage(
      'Store checkout is unavailable right now. You can continue with the free plan or try again shortly.'
    );
  };

  const handleRestore = async () => {
    if (isBusy) return;
    setIsBusy(true);
    setStatusMessage(null);
    const result = await restoreProPurchases();
    setIsBusy(false);

    if (result.isPro) {
      markTrialStartedIfUnset();
      triggerSuccessHaptic();
      router.push('/(onboarding)/setup-permissions');
      return;
    }

    setStatusMessage(result.message);
  };

  const primaryLabel = isPro
    ? 'Continue with Tadstep Pro'
    : 'Start 14-day free trial';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[
          styles.scrollContent,
          { paddingHorizontal: horizontalPadding },
        ]}
      >
        <View style={styles.contentColumn}>
          <View style={styles.heroBlock}>
            <View style={styles.brandRow}>
              <TadstepLogo size={30} />
              <Text style={styles.brandWordmark}>Tadstep Pro</Text>
            </View>
            <MascotStage mascotId={mascotId} mood="celebrating" size="sm" />
            <Text style={[typography.display, styles.centeredText]}>
              Try Tadstep Pro free for 14 days
            </Text>
            <Text style={styles.subtitle}>
              Keep {mascotName} beside you every day, with zero surprise charges.
            </Text>
          </View>

          <View style={styles.timelineCard}>
            {TRIAL_TIMELINE.map((item, index) => {
              const isLast = index === TRIAL_TIMELINE.length - 1;
              return (
                <View key={item.id} style={styles.timelineRow}>
                  <View style={styles.timelineRail}>
                    <View
                      style={[
                        styles.timelineDot,
                        item.icon === 'today'
                          ? styles.timelineDotPrimary
                          : item.icon === 'reminder'
                            ? styles.timelineDotWarm
                            : styles.timelineDotCalm,
                      ]}
                    >
                      {item.icon === 'today' ? (
                        <ShieldCheck size={16} color={colors.textOnSage} strokeWidth={1.9} />
                      ) : item.icon === 'reminder' ? (
                        <Bell size={16} color={colors.textOnTerracotta} strokeWidth={1.9} />
                      ) : (
                        <CalendarCheck size={16} color={colors.textEspresso} strokeWidth={1.9} />
                      )}
                    </View>
                    {!isLast ? <View style={styles.timelineLine} /> : null}
                  </View>

                  <View style={[styles.timelineCopy, !isLast ? styles.timelineCopySpaced : null]}>
                    <Text style={styles.timelineDay}>{item.dayLabel}</Text>
                    <Text style={styles.timelineTitle}>{item.title}</Text>
                    <Text style={styles.timelineDetail}>{item.detail}</Text>
                  </View>
                </View>
              );
            })}
          </View>

          <View style={styles.planList}>
            <Pressable
              accessibilityRole="radio"
              accessibilityLabel="Annual plan, 29 dollars and 99 cents per year, best value, save 50 percent"
              accessibilityState={{ checked: selectedPlan === 'annual' }}
              onPress={() => handleSelectPlan('annual')}
              style={({ pressed }) => [
                styles.planCard,
                selectedPlan === 'annual' ? styles.planCardSelected : null,
                pressed ? styles.planCardPressed : null,
              ]}
            >
              <View style={styles.planTopRow}>
                <View style={styles.planTitleWrap}>
                  <Text style={typography.cardTitle}>Annual</Text>
                  <View style={styles.bestValueBadge}>
                    <Text style={styles.bestValueText} maxFontSizeMultiplier={1.25}>
                      Best value · Save 50%
                    </Text>
                  </View>
                </View>

                <View
                  style={[
                    styles.radioRing,
                    selectedPlan === 'annual' ? styles.radioRingSelected : null,
                  ]}
                >
                  {selectedPlan === 'annual' ? (
                    <Check size={14} color={colors.textOnSage} strokeWidth={2.25} />
                  ) : null}
                </View>
              </View>

              <Text style={styles.planPrice}>$29.99 / year</Text>
              <Text style={typography.caption}>
                About $2.50 per month after your 14-day free trial.
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="radio"
              accessibilityLabel="Monthly plan, 4 dollars and 99 cents per month"
              accessibilityState={{ checked: selectedPlan === 'monthly' }}
              onPress={() => handleSelectPlan('monthly')}
              style={({ pressed }) => [
                styles.planCard,
                selectedPlan === 'monthly' ? styles.planCardSelected : null,
                pressed ? styles.planCardPressed : null,
              ]}
            >
              <View style={styles.planTopRow}>
                <Text style={typography.cardTitle}>Monthly</Text>

                <View
                  style={[
                    styles.radioRing,
                    selectedPlan === 'monthly' ? styles.radioRingSelected : null,
                  ]}
                >
                  {selectedPlan === 'monthly' ? (
                    <Check size={14} color={colors.textOnSage} strokeWidth={2.25} />
                  ) : null}
                </View>
              </View>

              <Text style={styles.planPrice}>$4.99 / month</Text>
              <Text style={typography.caption}>
                Flexible month-to-month after your 14-day free trial.
              </Text>
            </Pressable>
          </View>

          {statusMessage ? (
            <Text accessibilityRole="alert" style={styles.statusNotice}>
              {statusMessage}
            </Text>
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
            accessibilityLabel={primaryLabel}
            accessibilityState={{ busy: isBusy, disabled: isBusy }}
            disabled={isBusy}
            onPress={handlePrimaryAction}
            style={({ pressed }) => [
              styles.primaryButton,
              pressed ? styles.primaryButtonPressed : null,
              isBusy ? styles.buttonDisabled : null,
            ]}
          >
            {isBusy ? (
              <ActivityIndicator size="small" color={colors.textOnSage} />
            ) : (
              <Text style={typography.button} maxFontSizeMultiplier={1.35}>
                {primaryLabel}
              </Text>
            )}
          </Pressable>

          <View style={styles.secondaryLinksRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Continue with free plan"
              disabled={isBusy}
              onPress={handleContinueFree}
              style={({ pressed }) => [
                styles.secondaryLink,
                pressed ? styles.planCardPressed : null,
              ]}
            >
              <Text style={styles.secondaryLinkText} maxFontSizeMultiplier={1.3}>
                Continue free
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Restore previous purchases"
              disabled={isBusy}
              onPress={handleRestore}
              style={({ pressed }) => [
                styles.secondaryLink,
                pressed ? styles.planCardPressed : null,
              ]}
            >
              <Text style={styles.secondaryLinkText} maxFontSizeMultiplier={1.3}>
                Restore purchases
              </Text>
            </Pressable>
          </View>

          <Text style={styles.footerNote}>
            Cancel anytime in your store settings before Day 14. Zero surprise charges.
          </Text>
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
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
  },
  contentColumn: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    gap: spacing.lg,
  },
  heroBlock: {
    alignItems: 'center',
    gap: spacing.md,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  brandWordmark: {
    ...typography.screenTitle,
    fontSize: 20,
    lineHeight: 26,
  },
  centeredText: {
    textAlign: 'center',
  },
  subtitle: {
    ...typography.body,
    color: colors.textCocoa,
    textAlign: 'center',
  },
  timelineCard: {
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    padding: spacing.gutter,
  },
  timelineRow: {
    flexDirection: 'row',
    gap: spacing.base,
  },
  timelineRail: {
    alignItems: 'center',
    width: 34,
  },
  timelineDot: {
    width: 34,
    height: 34,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineDotPrimary: {
    backgroundColor: colors.sageCta,
  },
  timelineDotWarm: {
    backgroundColor: colors.terracotta,
  },
  timelineDotCalm: {
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    minHeight: 24,
    backgroundColor: colors.sageAccent,
    marginVertical: spacing.xs,
  },
  timelineCopy: {
    flex: 1,
    gap: 2,
  },
  timelineCopySpaced: {
    paddingBottom: spacing.base,
  },
  timelineDay: {
    ...typography.caption,
    color: colors.sageCta,
  },
  timelineTitle: {
    ...typography.cardTitle,
    fontSize: 16,
    lineHeight: 22,
  },
  timelineDetail: {
    ...typography.body,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textCocoa,
  },
  planList: {
    gap: spacing.md,
  },
  planCard: {
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    padding: spacing.base,
    gap: spacing.xs,
  },
  planCardSelected: {
    borderColor: colors.sageAccent,
    borderWidth: 2,
    boxShadow: shadows.elevated,
  },
  planCardPressed: {
    opacity: 0.86,
  },
  planTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  planTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  bestValueBadge: {
    backgroundColor: colors.terracotta,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
  },
  bestValueText: {
    ...typography.caption,
    color: colors.textOnTerracotta,
  },
  radioRing: {
    width: 26,
    height: 26,
    borderRadius: radii.pill,
    borderColor: colors.borderLinen,
    borderWidth: 1.5,
    backgroundColor: colors.surfaceSand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioRingSelected: {
    borderColor: colors.sageCta,
    backgroundColor: colors.sageCta,
  },
  planPrice: {
    ...typography.screenTitle,
    fontSize: 22,
    lineHeight: 28,
  },
  statusNotice: {
    ...typography.caption,
    color: colors.textEspresso,
    textAlign: 'center',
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
    gap: spacing.sm,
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
  buttonDisabled: {
    opacity: 0.65,
  },
  secondaryLinksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  secondaryLink: {
    minHeight: 44,
    paddingHorizontal: spacing.sm,
    justifyContent: 'center',
  },
  secondaryLinkText: {
    ...typography.caption,
    fontSize: 14,
    color: colors.sageCta,
  },
  footerNote: {
    ...typography.caption,
    textAlign: 'center',
  },
});
