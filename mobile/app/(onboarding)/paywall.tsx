import { router } from 'expo-router';
import { Bell, CalendarCheck, Check, ShieldCheck, X } from 'lucide-react-native';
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
  getNotificationPermissionStatus,
  syncScheduledReminders,
} from '@/services/notifications';
import {
  PRO_PAYWALL_UNAVAILABLE_MESSAGE,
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
  detail: string;
  icon: 'today' | 'reminder' | 'billing';
}

const TRIAL_TIMELINE: readonly TimelineMilestone[] = [
  {
    id: 'today',
    dayLabel: 'Today',
    detail: 'Full Pro access · $0 due now',
    icon: 'today',
  },
  {
    id: 'day-12',
    dayLabel: 'Day 12',
    detail: 'Friendly reminder before your trial ends',
    icon: 'reminder',
  },
  {
    id: 'day-14',
    dayLabel: 'Day 14',
    detail: 'Subscription starts · Cancel anytime',
    icon: 'billing',
  },
];

const UNLOCK_ITEMS: readonly string[] = [
  'Unlimited AI Voice Brain Dump & Micro-Steps',
  'All ADHD Focus Templates & Ambient Soundscapes',
  'Full Cozy Room Collection & Home Screen Widget',
];

export default function OnboardingPaywallScreen() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const mascotId = useCompanionStore((state) => state.mascotId);
  const mascotName = useCompanionStore((state) => state.mascotName);
  const focusProfile = useCompanionStore((state) => state.focusProfile);
  const firstWinTitle = useCompanionStore((state) => state.firstWinTitle);
  const dailyReminderEnabled = useCompanionStore((state) => state.dailyReminderEnabled);
  const dailyReminderTime = useCompanionStore((state) => state.dailyReminderTime);
  const trialReminderEnabled = useCompanionStore((state) => state.trialReminderEnabled);
  const markTrialStartedIfUnset = useCompanionStore(
    (state) => state.markTrialStartedIfUnset
  );
  const isPro = useIsPro();

  const [selectedPlan, setSelectedPlan] = useState<PlanChoice>('annual');
  const [isBusy, setIsBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const horizontalPadding =
    width >= layout.tabletBreakpoint ? layout.tabletGutter : layout.screenGutter;
  const safeName = mascotName.trim() || (mascotId === 'capybara' ? 'Bara' : 'Hazel');

  const shortFirstWin =
    firstWinTitle && firstWinTitle.length > 34
      ? `${firstWinTitle.slice(0, 31).trim()}...`
      : firstWinTitle;

  const scheduleDay12ReminderIfAllowed = async (startedAtIso: string) => {
    try {
      const permission = await getNotificationPermissionStatus();
      if (permission === 'granted' && trialReminderEnabled) {
        await syncScheduledReminders({
          dailyEnabled: dailyReminderEnabled,
          dailyTime: dailyReminderTime,
          trialEnabled: trialReminderEnabled,
          companionName: safeName,
          trialStartedAt: startedAtIso,
        });
      }
    } catch {
      // Keep onboarding navigation smooth if notification scheduling fails.
    }
  };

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
      const startedIso = markTrialStartedIfUnset();
      void scheduleDay12ReminderIfAllowed(startedIso);
      triggerSuccessHaptic();
      router.push('/(onboarding)/setup-permissions');
      return;
    }

    setIsBusy(true);
    setStatusMessage(null);

    const outcome = await presentProPaywall();
    setIsBusy(false);

    if (outcome === 'purchased' || outcome === 'restored') {
      const startedIso = markTrialStartedIfUnset();
      void scheduleDay12ReminderIfAllowed(startedIso);
      triggerSuccessHaptic();
      router.push('/(onboarding)/setup-permissions');
      return;
    }

    if (outcome === 'cancelled') {
      setStatusMessage('No rush. You can continue with the free version anytime.');
      return;
    }

    setStatusMessage(PRO_PAYWALL_UNAVAILABLE_MESSAGE);
  };

  const handleRestore = async () => {
    if (isBusy) return;
    setIsBusy(true);
    setStatusMessage(null);
    const result = await restoreProPurchases();
    setIsBusy(false);

    if (result.isPro) {
      const startedIso = markTrialStartedIfUnset();
      void scheduleDay12ReminderIfAllowed(startedIso);
      triggerSuccessHaptic();
      router.push('/(onboarding)/setup-permissions');
      return;
    }

    setStatusMessage(result.message);
  };

  const primaryLabel = isPro
    ? 'Continue with Tadstep Pro'
    : 'Start 14-day free trial';

  const heroSubtitle = shortFirstWin
    ? `Your first win ("${shortFirstWin}") is ready. Try Tadstep Pro free for 14 days beside ${safeName}.`
    : focusProfile?.archetypeTitle
      ? `Built for ${focusProfile.archetypeTitle}. Keep ${safeName} beside you free for 14 days.`
      : `Keep ${safeName} beside you every day, with zero surprise charges.`;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={[styles.topBar, { paddingHorizontal: horizontalPadding }]}>
        <View style={styles.topBarInner}>
          <View style={styles.brandRow}>
            <TadstepLogo size={28} />
            <Text style={styles.brandWordmark}>Tadstep Pro</Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close and continue with free version"
            disabled={isBusy}
            hitSlop={layout.hitSlop}
            onPress={handleContinueFree}
            style={({ pressed }) => [
              styles.closeButton,
              pressed ? styles.planCardPressed : null,
            ]}
          >
            <X size={20} color={colors.textCocoa} strokeWidth={1.9} />
          </Pressable>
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
        <View style={styles.contentColumn}>
          <View style={styles.heroBlock}>
            <MascotStage mascotId={mascotId} mood="celebrating" size="sm" />
            {focusProfile?.archetypeTitle ? (
              <View style={styles.archetypePill}>
                <Text style={styles.archetypePillText} maxFontSizeMultiplier={1.2}>
                  {focusProfile.archetypeTitle}
                </Text>
              </View>
            ) : null}
            <Text style={[typography.display, styles.centeredText]}>
              Your gentle plan is ready
            </Text>
            <Text style={styles.subtitle}>{heroSubtitle}</Text>
          </View>

          <View style={styles.timelineCard}>
            <Text style={styles.cardSectionTitle}>How your 14-day free trial works</Text>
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
                    <Text style={styles.timelineDetail}>{item.detail}</Text>
                  </View>
                </View>
              );
            })}
          </View>

          <View style={styles.sectionBlock}>
            <Text style={styles.sectionHeading}>What you unlock</Text>
            <View style={styles.unlockCard}>
              <View style={styles.unlockList}>
                {UNLOCK_ITEMS.map((item) => (
                  <View key={item} style={styles.unlockRow}>
                    <View style={styles.unlockCheck}>
                      <Check size={13} color={colors.textOnSage} strokeWidth={2.4} />
                    </View>
                    <Text style={styles.unlockText}>{item}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>

          <View style={styles.sectionBlock}>
            <Text style={styles.sectionHeading}>Choose your plan</Text>
            <View style={styles.planList}>
              <Pressable
                accessibilityRole="radio"
                accessibilityLabel="Annual plan, 29.99 per year, best value, save 50 percent, 14-day free trial"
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
                      <Text style={styles.bestValueText} maxFontSizeMultiplier={1.2}>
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

                <Text style={styles.planPrice}>$29.99/yr</Text>
                <Text style={typography.caption}>
                  ~$2.50/mo, less than a cup of coffee · 14-day free trial
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="radio"
                accessibilityLabel="Monthly plan, 4.99 per month, 14-day free trial"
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

                <Text style={styles.planPrice}>$4.99/mo</Text>
                <Text style={typography.caption}>
                  Flexible month-to-month · 14-day free trial
                </Text>
              </Pressable>
            </View>
          </View>

          {statusMessage ? (
            <View accessibilityLiveRegion="polite" style={styles.statusNoticeCard}>
              <Text style={styles.statusNotice}>{statusMessage}</Text>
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
              <Text style={typography.button} maxFontSizeMultiplier={1.2}>
                {primaryLabel}
              </Text>
            )}
          </Pressable>

          <View style={styles.secondaryLinksRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Continue with free version"
              disabled={isBusy}
              onPress={handleContinueFree}
              style={({ pressed }) => [
                styles.secondaryLink,
                pressed ? styles.planCardPressed : null,
              ]}
            >
              <Text style={styles.secondaryLinkText} maxFontSizeMultiplier={1.2}>
                Continue with free version
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Restore purchases"
              disabled={isBusy}
              onPress={handleRestore}
              style={({ pressed }) => [
                styles.secondaryLink,
                pressed ? styles.planCardPressed : null,
              ]}
            >
              <Text style={styles.secondaryLinkText} maxFontSizeMultiplier={1.2}>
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
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  brandWordmark: {
    ...typography.screenTitle,
    fontSize: 19,
    lineHeight: 24,
  },
  closeButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingTop: spacing.xs,
    paddingBottom: spacing.xxl,
  },
  contentColumn: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    gap: spacing.lg,
  },
  heroBlock: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  archetypePill: {
    backgroundColor: colors.terracotta,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
  },
  archetypePillText: {
    ...typography.caption,
    fontSize: 13,
    color: colors.textOnTerracotta,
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
  sectionBlock: {
    gap: spacing.sm + 2,
  },
  sectionHeading: {
    ...typography.sectionTitle,
    paddingHorizontal: spacing.xs,
  },
  cardSectionTitle: {
    ...typography.sectionTitle,
    marginBottom: spacing.xs,
  },
  timelineCard: {
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.composer,
    borderCurve: 'continuous',
    padding: spacing.gutter,
    gap: spacing.xs,
    boxShadow: shadows.elevated,
  },
  timelineRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  timelineRail: {
    alignItems: 'center',
    width: 32,
  },
  timelineDot: {
    width: 32,
    height: 32,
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
    minHeight: 16,
    backgroundColor: colors.sageAccent,
    marginVertical: 3,
  },
  timelineCopy: {
    flex: 1,
    justifyContent: 'center',
    gap: 2,
  },
  timelineCopySpaced: {
    paddingBottom: spacing.md,
  },
  timelineDay: {
    ...typography.cardTitle,
    fontSize: 15,
    lineHeight: 20,
    color: colors.textEspresso,
  },
  timelineDetail: {
    ...typography.body,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textCocoa,
  },
  unlockCard: {
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    padding: spacing.base + 2,
    gap: spacing.sm,
  },
  unlockList: {
    gap: spacing.sm + 2,
  },
  unlockRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm + 2,
  },
  unlockCheck: {
    width: 22,
    height: 22,
    borderRadius: radii.pill,
    backgroundColor: colors.sageCta,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  unlockText: {
    ...typography.body,
    fontSize: 14,
    lineHeight: 20,
    flex: 1,
    color: colors.textEspresso,
  },
  planList: {
    gap: spacing.md,
  },
  planCard: {
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    padding: spacing.base + 2,
    gap: spacing.xs,
  },
  planCardSelected: {
    backgroundColor: colors.mascotStage,
    borderColor: colors.sageCta,
    borderWidth: 2,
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
    backgroundColor: colors.canvas,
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
    fontVariant: ['tabular-nums'],
  },
  statusNoticeCard: {
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.input,
    borderCurve: 'continuous',
    padding: spacing.md,
  },
  statusNotice: {
    ...typography.caption,
    fontSize: 14,
    lineHeight: 20,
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
    gap: spacing.xs + 2,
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
    opacity: 0.65,
  },
  secondaryLinksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  secondaryLink: {
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.xs,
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
