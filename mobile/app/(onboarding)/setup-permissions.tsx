import { Bell, Check, Settings } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { MascotWidgetPreviewCard } from '@/components/MascotWidgetPreviewCard';
import { TadstepLogo } from '@/components/TadstepLogo';
import {
  getNotificationPermissionStatus,
  type NotificationPermissionState,
  requestGentleNotificationPermission,
  syncScheduledReminders,
} from '@/services/notifications';
import { useCompanionStore } from '@/store/useCompanionStore';
import { colors, layout, radii, shadows, spacing, typography } from '@/theme/tokens';
import {
  triggerLightHaptic,
  triggerSelectionHaptic,
  triggerSuccessHaptic,
} from '@/utils/haptics';

export default function SetupPermissionsScreen() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const mascotId = useCompanionStore((state) => state.mascotId);
  const mascotName = useCompanionStore((state) => state.mascotName);
  const dailyReminderTime = useCompanionStore((state) => state.dailyReminderTime);
  const trialReminderEnabled = useCompanionStore((state) => state.trialReminderEnabled);
  const trialStartedAt = useCompanionStore((state) => state.trialStartedAt);
  const setDailyReminderEnabled = useCompanionStore(
    (state) => state.setDailyReminderEnabled
  );
  const completeOnboarding = useCompanionStore((state) => state.completeOnboarding);

  const [permission, setPermission] =
    useState<NotificationPermissionState>('undetermined');
  const [isRequesting, setIsRequesting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const horizontalPadding =
    width >= layout.tabletBreakpoint ? layout.tabletGutter : layout.screenGutter;

  useEffect(() => {
    let active = true;
    const refreshPermission = () => {
      getNotificationPermissionStatus()
        .then((status) => {
          if (active) setPermission(status);
        })
        .catch(() => {});
    };

    refreshPermission();
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        refreshPermission();
      }
    });

    return () => {
      active = false;
      sub.remove();
    };
  }, []);

  const handleAllowReminders = async () => {
    if (isRequesting) return;
    triggerSelectionHaptic();
    setIsRequesting(true);
    setNotice(null);

    const status = await requestGentleNotificationPermission();
    setPermission(status);

    if (status === 'granted') {
      setDailyReminderEnabled(true);
      await syncScheduledReminders({
        dailyEnabled: true,
        dailyTime: dailyReminderTime,
        trialEnabled: trialReminderEnabled,
        companionName: mascotName,
        trialStartedAt,
      });
      setIsRequesting(false);
      triggerSuccessHaptic();
      return;
    }

    setIsRequesting(false);
    triggerLightHaptic();
    setNotice(
      'Notifications are turned off in device settings. You can still enter Tadstep now or turn them on anytime.'
    );
  };

  const handleOpenDeviceSettings = async () => {
    triggerSelectionHaptic();
    try {
      await Linking.openSettings();
    } catch {
      setNotice('Open your device Settings app and allow notifications for Tadstep.');
    }
  };

  const handleEnterTadstep = () => {
    triggerSuccessHaptic();
    completeOnboarding();
  };

  const remindersActive = permission === 'granted';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={[styles.topBar, { paddingHorizontal: horizontalPadding }]}>
        <View style={styles.brandGroup}>
          <TadstepLogo size={28} />
          <Text style={styles.brandWordmark}>Tadstep</Text>
        </View>
      </View>

      <ScrollView
        style={styles.flex}
        contentInsetAdjustmentBehavior="automatic"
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
          <View style={styles.headerBlock}>
            <Text style={[typography.display, styles.centeredText]}>
              Set up calm nudges
            </Text>
            <Text style={styles.subtitle}>
              Optional reminders and a desk buddy widget so {mascotName} is always one tap
              away.
            </Text>
          </View>

          <View style={[styles.card, remindersActive ? styles.cardActive : null]}>
            <View style={styles.cardTopRow}>
              <View style={styles.cardTitleGroup}>
                <View style={styles.iconCircle}>
                  <Bell size={18} color={colors.sageCta} strokeWidth={1.9} />
                </View>
                <Text style={typography.sectionTitle}>Gentle Reminders</Text>
              </View>

              <View
                style={[
                  styles.badge,
                  remindersActive ? styles.badgeActive : styles.badgeNeutral,
                ]}
              >
                {remindersActive ? (
                  <Check size={13} color={colors.textOnSage} strokeWidth={2.25} />
                ) : null}
                <Text
                  style={[
                    styles.badgeText,
                    remindersActive ? styles.badgeTextActive : null,
                  ]}
                  maxFontSizeMultiplier={1.2}
                >
                  {remindersActive ? 'Reminders active' : 'Optional'}
                </Text>
              </View>
            </View>

            <Text style={styles.cardBody}>
              Get one quiet daily check-in when you want a gentle start, plus a Day-12 heads-up
              before any free trial ends. Zero noisy spam.
            </Text>

            {remindersActive ? (
              <View style={styles.activeNoteCard}>
                <Text style={styles.activeNoteText}>
                  Daily gentle reminder scheduled for {dailyReminderTime}. You can adjust the
                  time anytime in Settings.
                </Text>
              </View>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Allow gentle reminders"
                accessibilityState={{ busy: isRequesting, disabled: isRequesting }}
                disabled={isRequesting}
                onPress={handleAllowReminders}
                style={({ pressed }) => [
                  styles.secondaryCta,
                  pressed ? styles.pressedOpacity : null,
                  isRequesting ? styles.buttonDisabled : null,
                ]}
              >
                {isRequesting ? (
                  <ActivityIndicator size="small" color={colors.sageCta} />
                ) : (
                  <Text style={styles.secondaryCtaText} maxFontSizeMultiplier={1.3}>
                    Allow gentle reminders
                  </Text>
                )}
              </Pressable>
            )}

            {notice ? (
              <View accessibilityLiveRegion="polite" style={styles.warmNoticeCard}>
                <Text style={styles.warmNoticeText}>{notice}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Open device Settings"
                  onPress={handleOpenDeviceSettings}
                  style={({ pressed }) => [
                    styles.settingsFallbackButton,
                    pressed ? styles.pressedOpacity : null,
                  ]}
                >
                  <Settings size={15} color={colors.sageCta} strokeWidth={1.85} />
                  <Text style={styles.settingsFallbackText} maxFontSizeMultiplier={1.25}>
                    Open device Settings
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </View>

          <MascotWidgetPreviewCard mascotId={mascotId} mascotName={mascotName} />

          <View style={styles.bottomActionBlock}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Enter Tadstep"
              onPress={handleEnterTadstep}
              style={({ pressed }) => [
                styles.primaryButton,
                pressed ? styles.primaryButtonPressed : null,
              ]}
            >
              <Text style={typography.button} maxFontSizeMultiplier={1.35}>
                Enter Tadstep
              </Text>
            </Pressable>

            <Text style={styles.skipCaption}>
              You can change reminders or widget instructions anytime in Settings.
            </Text>
          </View>
        </View>
      </ScrollView>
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
    paddingTop: spacing.base,
    paddingBottom: spacing.xs,
    alignItems: 'center',
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  brandWordmark: {
    ...typography.screenTitle,
    fontSize: 20,
    lineHeight: 26,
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
  headerBlock: {
    alignItems: 'center',
    gap: spacing.xs + 2,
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
  card: {
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.composer,
    borderCurve: 'continuous',
    padding: spacing.gutter,
    gap: spacing.md,
    boxShadow: shadows.elevated,
  },
  cardActive: {
    borderColor: colors.sageAccent,
    borderWidth: 1.5,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  cardTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
  },
  badgeNeutral: {
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
  },
  badgeActive: {
    backgroundColor: colors.sageCta,
  },
  badgeText: {
    ...typography.caption,
    color: colors.textEspresso,
  },
  badgeTextActive: {
    color: colors.textOnSage,
  },
  cardBody: {
    ...typography.body,
    fontSize: 14,
    lineHeight: 21,
    color: colors.textCocoa,
  },
  secondaryCta: {
    minHeight: layout.minTouchTarget,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.sageCta,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  secondaryCtaText: {
    ...typography.button,
    fontSize: 15,
    color: colors.sageCta,
  },
  activeNoteCard: {
    backgroundColor: colors.surfaceSand,
    borderColor: colors.sageAccent,
    borderWidth: 1,
    borderRadius: radii.input,
    borderCurve: 'continuous',
    padding: spacing.md,
  },
  activeNoteText: {
    ...typography.caption,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textEspresso,
  },
  warmNoticeCard: {
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.input,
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
  settingsFallbackButton: {
    minHeight: 44,
    borderRadius: radii.pill,
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    paddingHorizontal: spacing.base,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  settingsFallbackText: {
    ...typography.caption,
    fontSize: 14,
    color: colors.sageCta,
  },
  bottomActionBlock: {
    gap: spacing.sm,
    paddingTop: spacing.xs,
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
  pressedOpacity: {
    opacity: 0.78,
  },
  skipCaption: {
    ...typography.caption,
    textAlign: 'center',
  },
});
