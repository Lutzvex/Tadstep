import Constants from 'expo-constants';
import { router } from 'expo-router';
import {
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Trash2,
  X,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { MascotWidgetPreviewCard } from '@/components/MascotWidgetPreviewCard';
import { SignUpFlow } from '@/components/SignUpFlow';
import { TadstepLogo } from '@/components/TadstepLogo';
import { clearAllLocalData } from '@/db/schema';
import {
  deleteCurrentAccount,
  signInWithEmail,
  signOutUser,
} from '@/services/auth';
import {
  getNotificationPermissionStatus,
  type NotificationPermissionState,
  requestGentleNotificationPermission,
  syncScheduledReminders,
} from '@/services/notifications';
import {
  PRO_PAYWALL_UNAVAILABLE_MESSAGE,
  presentProPaywall,
  restoreProPurchases,
  useProStatus,
} from '@/services/purchases';
import { isProSoundscape, SOUNDSCAPE_OPTIONS } from '@/services/soundscapes';
import {
  resolveCurrentWidgetMood,
  syncDeskBuddyWidget,
  type WidgetMascotMood,
} from '@/services/widgetSync';
import {
  type DailyReminderTime,
  DEFAULT_MASCOT_NAMES,
  type DefaultFocusMinutes,
  type MascotId,
  type SoundscapeId,
  useCompanionStore,
} from '@/store/useCompanionStore';
import { colors, layout, radii, shadows, spacing, typography } from '@/theme/tokens';
import {
  triggerLightHaptic,
  triggerSelectionHaptic,
  triggerSuccessHaptic,
} from '@/utils/haptics';

const REMINDER_TIMES: readonly DailyReminderTime[] = ['08:00', '09:00', '13:00', '19:00'];
const FOCUS_WINDOWS: readonly DefaultFocusMinutes[] = [5, 15, 25];
const DAILY_GOALS: readonly number[] = [1, 3, 5];

interface FaqEntry {
  id: string;
  question: string;
  answer: string;
}

const FAQ_ENTRIES: readonly FaqEntry[] = [
  {
    id: 'rollover',
    question: 'What is No-Guilt Rollover?',
    answer:
      'Any unfinished tasks in Today Top 3 move gently back to Brain Dump the next morning. You always get a fresh slate with zero red overdue badges.',
  },
  {
    id: 'acorn-rule',
    question: 'How does the 1-minute Acorn rule work?',
    answer:
      'Showing up always counts. Staying in a focus session for at least 60 seconds logs your minutes and awards 1 Acorn for 1 to 9 minutes, 2 Acorns for 10 to 20 minutes, and 3 Acorns for 21 or more minutes.',
  },
  {
    id: 'offline',
    question: 'Does Tadstep work offline?',
    answer:
      'Yes. Your timer, Tasks, Cozy Room, Brown Noise soundscape, and offline micro-step starters all run locally on your device without an internet connection.',
  },
  {
    id: 'trial',
    question: 'How do I cancel a free trial?',
    answer:
      'You can cancel anytime inside your Apple App Store or Google Play subscription settings before Day 14 and pay nothing.',
  },
  {
    id: 'privacy',
    question: 'Where is my focus data stored?',
    answer:
      'Your focus sessions, tasks, and preferences are stored locally in on-device SQLite storage. Optional cloud sign-in only handles account sync when enabled.',
  },
];

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export default function SettingsScreen() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { isPro: isProEntitlement, refresh: refreshProStatus } = useProStatus();

  const mascotId = useCompanionStore((state) => state.mascotId);
  const mascotName = useCompanionStore((state) => state.mascotName);
  const authUser = useCompanionStore((state) => state.authUser);
  const focusProfile = useCompanionStore((state) => state.focusProfile);
  const defaultFocusMinutes = useCompanionStore((state) => state.defaultFocusMinutes);
  const dailyGoal = useCompanionStore((state) => state.dailyGoal);
  const selectedSoundscape = useCompanionStore((state) => state.selectedSoundscape);
  const hapticsEnabled = useCompanionStore((state) => state.hapticsEnabled);
  const reduceMotionOverride = useCompanionStore((state) => state.reduceMotionOverride);
  const dailyReminderEnabled = useCompanionStore((state) => state.dailyReminderEnabled);
  const dailyReminderTime = useCompanionStore((state) => state.dailyReminderTime);
  const trialReminderEnabled = useCompanionStore((state) => state.trialReminderEnabled);
  const trialStartedAt = useCompanionStore((state) => state.trialStartedAt);

  const setMascot = useCompanionStore((state) => state.setMascot);
  const setMascotName = useCompanionStore((state) => state.setMascotName);
  const setAuthUser = useCompanionStore((state) => state.setAuthUser);
  const setDefaultFocusMinutes = useCompanionStore(
    (state) => state.setDefaultFocusMinutes
  );
  const setDailyGoal = useCompanionStore((state) => state.setDailyGoal);
  const setSelectedSoundscape = useCompanionStore((state) => state.setSelectedSoundscape);
  const setHapticsEnabled = useCompanionStore((state) => state.setHapticsEnabled);
  const setReduceMotionOverride = useCompanionStore(
    (state) => state.setReduceMotionOverride
  );
  const setDailyReminderEnabled = useCompanionStore(
    (state) => state.setDailyReminderEnabled
  );
  const setDailyReminderTime = useCompanionStore((state) => state.setDailyReminderTime);
  const setTrialReminderEnabled = useCompanionStore(
    (state) => state.setTrialReminderEnabled
  );
  const markTrialStartedIfUnset = useCompanionStore(
    (state) => state.markTrialStartedIfUnset
  );
  const resetAllState = useCompanionStore((state) => state.resetAllState);

  const [nicknameDraft, setNicknameDraft] = useState(mascotName);
  const [accountNotice, setAccountNotice] = useState<string | null>(null);
  const [subscriptionNotice, setSubscriptionNotice] = useState<string | null>(null);
  const [sensoryNotice, setSensoryNotice] = useState<string | null>(null);
  const [reminderNotice, setReminderNotice] = useState<string | null>(null);
  const [reminderDenied, setReminderDenied] = useState(false);
  const [notificationPermission, setNotificationPermission] =
    useState<NotificationPermissionState>('undetermined');
  const [widgetModalOpen, setWidgetModalOpen] = useState(false);
  const [widgetMood, setWidgetMood] = useState<WidgetMascotMood>('ready');
  const [supportNotice, setSupportNotice] = useState<string | null>(null);
  const [unlockedProLocally, setUnlockedProLocally] = useState(false);
  const [billingBusy, setBillingBusy] = useState(false);
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [showAuthPassword, setShowAuthPassword] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authModalNotice, setAuthModalNotice] = useState<string | null>(null);

  const [legalDoc, setLegalDoc] = useState<'privacy' | 'terms' | null>(null);
  const [legalNotice, setLegalNotice] = useState<string | null>(null);
  const [deleteStep, setDeleteStep] = useState<0 | 1 | 2>(0);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const isPro = isProEntitlement || unlockedProLocally;
  const isSignedIn = Boolean(authUser?.email);
  const appVersion = Constants.expoConfig?.version ?? '1.0.0';

  const horizontalPadding =
    width >= layout.tabletBreakpoint ? layout.tabletGutter : layout.screenGutter;

  useEffect(() => {
    let active = true;
    const refreshPermission = () => {
      getNotificationPermissionStatus()
        .then((status) => {
          if (!active) return;
          setNotificationPermission(status);
          if (status === 'granted') {
            setReminderDenied(false);
          }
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

  useEffect(() => {
    if (!widgetModalOpen) return;
    let active = true;
    resolveCurrentWidgetMood()
      .then((nextMood) => {
        if (active) setWidgetMood(nextMood);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [widgetModalOpen]);

  const handleOpenDeviceSettings = async () => {
    triggerSelectionHaptic();
    try {
      await Linking.openSettings();
    } catch {
      setReminderNotice(
        'Open your device Settings app and enable notifications for Tadstep.'
      );
    }
  };

  const applyReminderChange = async (next: {
    dailyEnabled: boolean;
    dailyTime: DailyReminderTime;
    trialEnabled: boolean;
    companionName?: string;
    nextTrialStartedAt?: string | null;
  }) => {
    setReminderNotice(null);

    const needsPermission = next.dailyEnabled || next.trialEnabled;
    if (needsPermission) {
      let permission = await getNotificationPermissionStatus();
      if (permission !== 'granted') {
        permission = await requestGentleNotificationPermission();
      }
      setNotificationPermission(permission);

      if (permission !== 'granted') {
        setReminderDenied(true);
        setReminderNotice(
          'Notifications are currently turned off in device settings. Open Settings to enable gentle reminders.'
        );
        return false;
      }
      setReminderDenied(false);
    }

    setDailyReminderEnabled(next.dailyEnabled);
    setDailyReminderTime(next.dailyTime);
    setTrialReminderEnabled(next.trialEnabled);

    await syncScheduledReminders({
      dailyEnabled: next.dailyEnabled,
      dailyTime: next.dailyTime,
      trialEnabled: next.trialEnabled,
      companionName: next.companionName ?? mascotName,
      trialStartedAt:
        next.nextTrialStartedAt !== undefined ? next.nextTrialStartedAt : trialStartedAt,
    });

    return true;
  };

  const handleToggleDailyReminder = async (nextEnabled: boolean) => {
    triggerSelectionHaptic();
    const applied = await applyReminderChange({
      dailyEnabled: nextEnabled,
      dailyTime: dailyReminderTime,
      trialEnabled: trialReminderEnabled,
    });
    if (applied && nextEnabled) {
      setReminderNotice(`Gentle daily check-in scheduled for ${dailyReminderTime}.`);
    }
  };

  const handleSelectReminderTime = async (nextTime: DailyReminderTime) => {
    triggerSelectionHaptic();
    const applied = await applyReminderChange({
      dailyEnabled: true,
      dailyTime: nextTime,
      trialEnabled: trialReminderEnabled,
    });
    if (applied) {
      setReminderNotice(`Gentle daily check-in scheduled for ${nextTime}.`);
    }
  };

  const handleToggleTrialReminder = async (nextEnabled: boolean) => {
    triggerSelectionHaptic();
    const applied = await applyReminderChange({
      dailyEnabled: dailyReminderEnabled,
      dailyTime: dailyReminderTime,
      trialEnabled: nextEnabled,
    });
    if (applied && nextEnabled) {
      setReminderNotice(
        trialStartedAt
          ? 'Day-12 trial heads-up is scheduled on this device.'
          : 'Day-12 trial heads-up will schedule automatically if you start a trial.'
      );
    }
  };

  const handleBack = () => {
    triggerSelectionHaptic();
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/(tabs)/room');
  };

  const handleSwitchCompanion = (nextId: MascotId) => {
    triggerSelectionHaptic();
    setMascot(nextId);
    const updatedName = useCompanionStore.getState().mascotName;
    setNicknameDraft(updatedName);
    setAccountNotice(`Switched coworker to ${updatedName}. Your Acorns and history stay intact.`);
    void syncDeskBuddyWidget();
    if ((dailyReminderEnabled || trialReminderEnabled) && notificationPermission === 'granted') {
      syncScheduledReminders({
        dailyEnabled: dailyReminderEnabled,
        dailyTime: dailyReminderTime,
        trialEnabled: trialReminderEnabled,
        companionName: updatedName,
        trialStartedAt,
      }).catch(() => {});
    }
  };

  const handleSaveNickname = () => {
    Keyboard.dismiss();
    const trimmed = nicknameDraft.trim();
    const finalName = trimmed.length > 0 ? trimmed : DEFAULT_MASCOT_NAMES[mascotId];
    setMascotName(finalName);
    setNicknameDraft(finalName);
    triggerSelectionHaptic();
    setAccountNotice(`Coworker nickname updated to ${finalName}.`);
    void syncDeskBuddyWidget();
    if ((dailyReminderEnabled || trialReminderEnabled) && notificationPermission === 'granted') {
      syncScheduledReminders({
        dailyEnabled: dailyReminderEnabled,
        dailyTime: dailyReminderTime,
        trialEnabled: trialReminderEnabled,
        companionName: finalName,
        trialStartedAt,
      }).catch(() => {});
    }
  };

  const handleSignOut = async () => {
    triggerSelectionHaptic();
    const result = await signOutUser();
    setAuthUser(null);
    setAccountNotice(
      result.ok
        ? 'Signed out. Your sessions and Acorns remain on this device.'
        : result.message ?? 'Signed out on this device.'
    );
  };

  const handleOpenAuthModal = () => {
    triggerSelectionHaptic();
    setAuthModalNotice(null);
    setAuthPassword('');
    setAuthModalOpen(true);
  };

  const handleCloseAuthModal = () => {
    Keyboard.dismiss();
    setAuthModalNotice(null);
    setAuthModalOpen(false);
  };

  const handleSubmitInlineLogin = async () => {
    if (authBusy) return;
    Keyboard.dismiss();
    setAuthModalNotice(null);

    if (!isValidEmail(authEmail)) {
      triggerLightHaptic();
      setAuthModalNotice('Enter a valid email address.');
      return;
    }

    if (authPassword.length < 6) {
      triggerLightHaptic();
      setAuthModalNotice('Enter your password (at least 6 characters).');
      return;
    }

    setAuthBusy(true);
    const result = await signInWithEmail(authEmail, authPassword);
    setAuthBusy(false);

    if (result.ok && result.user) {
      triggerSuccessHaptic();
      setAuthUser(result.user);
      setAuthModalOpen(false);
      setAuthPassword('');
      setAccountNotice(
        result.user.fullName
          ? `Signed in as ${result.user.fullName} (${result.user.email}).`
          : `Signed in as ${result.user.email}.`
      );
      return;
    }

    triggerLightHaptic();
    setAuthModalNotice(
      result.message ?? 'Unable to reach Tadstep servers right now. Please try again.'
    );
  };

  const handleRetakeCheckIn = () => {
    triggerSelectionHaptic();
    router.push('/focus-checkin');
  };

  const handleOpenPaywall = async () => {
    if (billingBusy) return;
    triggerSelectionHaptic();
    setBillingBusy(true);
    setSubscriptionNotice(null);

    const outcome = await presentProPaywall();
    setBillingBusy(false);

    if (outcome === 'purchased' || outcome === 'restored') {
      triggerSuccessHaptic();
      setUnlockedProLocally(true);
      const startedIso = markTrialStartedIfUnset();
      refreshProStatus().catch(() => {});
      if (trialReminderEnabled && notificationPermission === 'granted') {
        syncScheduledReminders({
          dailyEnabled: dailyReminderEnabled,
          dailyTime: dailyReminderTime,
          trialEnabled: trialReminderEnabled,
          companionName: mascotName,
          trialStartedAt: startedIso,
        }).catch(() => {});
      }
      setSubscriptionNotice('Tadstep Pro is now active on this device.');
      return;
    }

    if (outcome === 'cancelled') {
      setSubscriptionNotice('No changes made. You can upgrade anytime.');
      return;
    }

    setSubscriptionNotice(
      isPro
        ? 'Manage or cancel your subscription anytime in your App Store or Google Play settings.'
        : PRO_PAYWALL_UNAVAILABLE_MESSAGE
    );
  };

  const handleRestorePurchases = async () => {
    if (billingBusy) return;
    triggerSelectionHaptic();
    setBillingBusy(true);
    setSubscriptionNotice(null);

    const result = await restoreProPurchases();
    setBillingBusy(false);

    if (result.isPro) {
      triggerSuccessHaptic();
      setUnlockedProLocally(true);
      markTrialStartedIfUnset();
      refreshProStatus().catch(() => {});
    }
    setSubscriptionNotice(result.message);
  };

  const handleSelectDefaultSoundscape = async (nextSound: SoundscapeId) => {
    if (billingBusy) return;
    triggerSelectionHaptic();
    setSensoryNotice(null);

    if (isProSoundscape(nextSound) && !isPro) {
      setBillingBusy(true);
      const outcome = await presentProPaywall();
      setBillingBusy(false);

      if (outcome === 'purchased' || outcome === 'restored') {
        triggerSuccessHaptic();
        setUnlockedProLocally(true);
        setSelectedSoundscape(nextSound);
        return;
      }

      setSensoryNotice(
        outcome === 'cancelled'
          ? 'No rush. Brown Noise is always free.'
          : PRO_PAYWALL_UNAVAILABLE_MESSAGE
      );
      return;
    }

    setSelectedSoundscape(nextSound);
  };

  const handleToggleHaptics = (nextEnabled: boolean) => {
    setHapticsEnabled(nextEnabled);
    if (nextEnabled) {
      triggerLightHaptic();
    }
  };

  const handleToggleReduceMotion = (nextEnabled: boolean) => {
    triggerSelectionHaptic();
    setReduceMotionOverride(nextEnabled);
  };

  const handleContactSupport = async () => {
    triggerSelectionHaptic();
    setSupportNotice(null);
    const mailtoUrl = 'mailto:support@tadstep.app?subject=Tadstep%20Support';
    try {
      const supported = await Linking.canOpenURL(mailtoUrl);
      if (supported) {
        await Linking.openURL(mailtoUrl);
        return;
      }
      setSupportNotice('Reach us anytime at support@tadstep.app.');
    } catch {
      setSupportNotice('Reach us anytime at support@tadstep.app.');
    }
  };

  const handleOpenOnlineLegal = async (doc: 'privacy' | 'terms') => {
    triggerSelectionHaptic();
    setLegalNotice(null);
    const targetUrl =
      doc === 'privacy'
        ? 'https://tadstep.app/privacy'
        : 'https://tadstep.app/terms';
    try {
      await Linking.openURL(targetUrl);
    } catch {
      setLegalNotice(`Open ${targetUrl} in your browser anytime.`);
    }
  };

  const handleConfirmFullDelete = async () => {
    if (deleteBusy) return;
    setDeleteBusy(true);
    setDeleteError(null);

    if (isSignedIn) {
      const result = await deleteCurrentAccount();
      if (!result.ok) {
        setDeleteBusy(false);
        triggerLightHaptic();
        setDeleteError(
          result.error ?? 'Unable to delete account right now. Please try again.'
        );
        return;
      }
    }

    try {
      await clearAllLocalData();
    } catch {
      // Continue resetting local store even if SQLite was not yet initialized.
    }

    setDeleteBusy(false);
    setDeleteStep(0);
    setDeleteError(null);
    resetAllState();
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={[styles.topBar, { paddingHorizontal: horizontalPadding }]}>
        <View style={styles.topBarInner}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to Cozy Room"
            hitSlop={layout.hitSlop}
            onPress={handleBack}
            style={({ pressed }) => [
              styles.backButton,
              pressed ? styles.pressedOpacity : null,
            ]}
          >
            <ChevronLeft size={22} color={colors.textEspresso} strokeWidth={1.75} />
          </Pressable>

          <Text style={styles.headerTitle}>Settings</Text>
          <View style={styles.headerBrandSlot}>
            <TadstepLogo size={28} />
          </View>
        </View>
      </View>

      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingHorizontal: horizontalPadding,
            paddingBottom: Math.max(insets.bottom, spacing.lg) + spacing.lg,
          },
        ]}
      >
        <View style={styles.contentColumn}>
          <View style={styles.sectionGroup}>
            <Text style={styles.sectionHeading}>Account & Companion</Text>

            <View style={styles.sectionWell}>
              <View style={styles.accountStatusRow}>
                <View style={styles.flexCopy}>
                  <Text style={styles.rowTitle}>
                    {isSignedIn
                      ? authUser?.fullName || authUser?.email
                      : 'Not signed in'}
                  </Text>
                  <Text style={typography.caption}>
                    {isSignedIn
                      ? authUser?.fullName
                        ? authUser.email
                        : 'Signed in with email sync.'
                      : 'Sign in to sync your account across devices.'}
                  </Text>
                </View>

                {isSignedIn ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Sign out"
                    onPress={handleSignOut}
                    style={({ pressed }) => [
                      styles.compactOutlinePill,
                      pressed ? styles.pressedOpacity : null,
                    ]}
                  >
                    <Text style={styles.compactOutlineText} maxFontSizeMultiplier={1.25}>
                      Sign out
                    </Text>
                  </Pressable>
                ) : null}
              </View>

              {!isSignedIn ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Sign in or create account"
                  onPress={handleOpenAuthModal}
                  style={({ pressed }) => [
                    styles.navRow,
                    pressed ? styles.pressedOpacity : null,
                  ]}
                >
                  <Text style={styles.navRowLabel}>Sign in or create account</Text>
                  <ChevronRight size={18} color={colors.textCocoa} strokeWidth={1.8} />
                </Pressable>
              ) : null}

              <View style={styles.divider} />

              <View style={styles.subBlock}>
                <Text style={styles.subLabel}>Desk coworker</Text>
                <View style={styles.pillRow}>
                  {(
                    [
                      { id: 'squirrel', label: 'Hazel · Squirrel' },
                      { id: 'capybara', label: 'Bara · Capybara' },
                    ] as const
                  ).map((option) => {
                    const isSelected = mascotId === option.id;
                    return (
                      <Pressable
                        key={option.id}
                        accessibilityRole="radio"
                        accessibilityLabel={`Choose ${option.label}`}
                        accessibilityState={{ checked: isSelected }}
                        onPress={() => handleSwitchCompanion(option.id)}
                        style={({ pressed }) => [
                          styles.choicePill,
                          isSelected ? styles.choicePillActive : null,
                          pressed ? styles.pressedOpacity : null,
                        ]}
                      >
                        <Text
                          style={[
                            styles.choicePillText,
                            isSelected ? styles.choicePillTextActive : null,
                          ]}
                          maxFontSizeMultiplier={1.2}
                        >
                          {option.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.subBlock}>
                <Text style={styles.subLabel}>Coworker nickname</Text>
                <View style={styles.nicknameRow}>
                  <TextInput
                    accessibilityLabel="Coworker nickname"
                    value={nicknameDraft}
                    onChangeText={setNicknameDraft}
                    onSubmitEditing={handleSaveNickname}
                    placeholder={DEFAULT_MASCOT_NAMES[mascotId]}
                    placeholderTextColor={colors.textCocoa}
                    maxLength={24}
                    returnKeyType="done"
                    style={styles.nicknameInput}
                  />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Save coworker nickname"
                    onPress={handleSaveNickname}
                    style={({ pressed }) => [
                      styles.compactSagePill,
                      pressed ? styles.primaryPressed : null,
                    ]}
                  >
                    <Text style={styles.compactSageText} maxFontSizeMultiplier={1.25}>
                      Save
                    </Text>
                  </Pressable>
                </View>
              </View>

              <View style={styles.divider} />

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Retake Focus Check-In"
                onPress={handleRetakeCheckIn}
                style={({ pressed }) => [
                  styles.navRow,
                  pressed ? styles.pressedOpacity : null,
                ]}
              >
                <View style={styles.flexCopy}>
                  <Text style={styles.navRowLabel}>Retake Focus Check-In</Text>
                  <Text style={typography.caption}>
                    {focusProfile?.archetypeTitle
                      ? `Current rhythm: ${focusProfile.archetypeTitle}`
                      : 'Update your Focus Rhythm Profile anytime.'}
                  </Text>
                </View>
                <ChevronRight size={18} color={colors.textCocoa} strokeWidth={1.8} />
              </Pressable>

              {accountNotice ? (
                <View style={styles.warmNotice}>
                  <Text style={styles.warmNoticeText}>{accountNotice}</Text>
                </View>
              ) : null}
            </View>
          </View>

          <View
            style={[
              styles.subscriptionHeroCard,
              isPro ? styles.subscriptionHeroPro : null,
            ]}
          >
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.heroCardHeading}>Subscription</Text>
              <View
                style={[
                  styles.statusBadge,
                  isPro ? styles.statusBadgePro : styles.statusBadgeFree,
                ]}
              >
                <Text
                  style={[
                    styles.statusBadgeText,
                    isPro ? styles.statusBadgeTextPro : null,
                  ]}
                  maxFontSizeMultiplier={1.2}
                >
                  {isPro ? 'Pro Active' : 'Free'}
                </Text>
              </View>
            </View>

            <Text style={typography.caption}>
              {isPro
                ? 'Full access to soundscapes, guided routines, and focus templates.'
                : 'Try all soundscapes, guided routines, and templates free for 14 days.'}
            </Text>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                isPro ? 'Manage subscription' : 'Upgrade to Pro, 29.99 per year'
              }
              disabled={billingBusy}
              onPress={handleOpenPaywall}
              style={({ pressed }) => [
                styles.upgradePrimaryButton,
                pressed ? styles.primaryPressed : null,
              ]}
            >
              {billingBusy ? (
                <ActivityIndicator size="small" color={colors.textOnSage} />
              ) : (
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                  maxFontSizeMultiplier={1.15}
                  style={styles.upgradeButtonText}
                >
                  {isPro ? 'Manage subscription' : 'Upgrade to Pro · $29.99/yr'}
                </Text>
              )}
            </Pressable>

            <View style={styles.divider} />

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Restore purchases"
              disabled={billingBusy}
              onPress={handleRestorePurchases}
              style={({ pressed }) => [
                styles.navRow,
                pressed ? styles.pressedOpacity : null,
              ]}
            >
              <Text style={styles.navRowLabel}>Restore purchases</Text>
              <ChevronRight size={18} color={colors.textCocoa} strokeWidth={1.8} />
            </Pressable>

            {subscriptionNotice ? (
              <View style={styles.warmNoticeOnPaper}>
                <Text style={styles.warmNoticeText}>{subscriptionNotice}</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.sectionGroup}>
            <Text style={styles.sectionHeading}>Notifications & Reminders</Text>

            <View style={styles.sectionWell}>
              <View style={styles.switchRow}>
                <View style={styles.flexCopy}>
                  <Text style={styles.rowTitle}>Gentle daily check-in</Text>
                  <Text style={typography.caption}>
                    A calm reminder to sit beside {mascotName}.
                  </Text>
                </View>
                <Switch
                  accessibilityLabel="Gentle daily check-in"
                  value={dailyReminderEnabled}
                  onValueChange={(next) => {
                    handleToggleDailyReminder(next);
                  }}
                  trackColor={{ false: colors.borderLinen, true: colors.sageCta }}
                  thumbColor={colors.surfacePaper}
                />
              </View>

              <View style={styles.timeRow}>
                {REMINDER_TIMES.map((time) => {
                  const isSelected = dailyReminderTime === time && dailyReminderEnabled;
                  return (
                    <Pressable
                      key={time}
                      accessibilityRole="radio"
                      accessibilityLabel={`Daily check-in at ${time}`}
                      accessibilityState={{ checked: isSelected }}
                      onPress={() => {
                        handleSelectReminderTime(time);
                      }}
                      style={({ pressed }) => [
                        styles.timePill,
                        isSelected ? styles.choicePillActive : null,
                        pressed ? styles.pressedOpacity : null,
                      ]}
                    >
                      <Text
                        style={[
                          styles.choicePillText,
                          isSelected ? styles.choicePillTextActive : null,
                        ]}
                        maxFontSizeMultiplier={1.2}
                      >
                        {time}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.divider} />

              <View style={styles.switchRow}>
                <View style={styles.flexCopy}>
                  <Text style={styles.rowTitle}>Day-12 trial heads-up</Text>
                  <Text style={typography.caption}>
                    We remind you 2 days before any trial converts.
                  </Text>
                </View>
                <Switch
                  accessibilityLabel="Day-12 trial heads-up"
                  value={trialReminderEnabled}
                  onValueChange={(next) => {
                    handleToggleTrialReminder(next);
                  }}
                  trackColor={{ false: colors.borderLinen, true: colors.sageCta }}
                  thumbColor={colors.surfacePaper}
                />
              </View>

              {reminderNotice ? (
                <View accessibilityLiveRegion="polite" style={styles.warmNotice}>
                  <Text style={styles.warmNoticeText}>{reminderNotice}</Text>
                  {reminderDenied ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Open device Settings"
                      onPress={handleOpenDeviceSettings}
                      style={({ pressed }) => [
                        styles.inlineSettingsPill,
                        pressed ? styles.pressedOpacity : null,
                      ]}
                    >
                      <Text style={styles.inlineSettingsText} maxFontSizeMultiplier={1.25}>
                        Open device Settings
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}

              <View style={styles.divider} />

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open Widget and Permissions Setup"
                onPress={() => {
                  triggerSelectionHaptic();
                  setWidgetModalOpen(true);
                }}
                style={({ pressed }) => [
                  styles.navRow,
                  pressed ? styles.pressedOpacity : null,
                ]}
              >
                <View style={styles.flexCopy}>
                  <Text style={styles.navRowLabel}>Widget & Permissions Setup</Text>
                  <Text style={typography.caption}>
                    Check reminder status and view the Home Screen widget guide.
                  </Text>
                </View>
                <ChevronRight size={18} color={colors.textCocoa} strokeWidth={1.8} />
              </Pressable>
            </View>
          </View>

          <View style={styles.sectionGroup}>
            <Text style={styles.sectionHeading}>Sensory & Focus Preferences</Text>

            <View style={styles.sectionWell}>
              <View style={styles.subBlock}>
                <Text style={styles.subLabel}>Default focus window</Text>
                <View style={styles.pillRow}>
                  {FOCUS_WINDOWS.map((minutes) => {
                    const isSelected = defaultFocusMinutes === minutes;
                    return (
                      <Pressable
                        key={minutes}
                        accessibilityRole="radio"
                        accessibilityLabel={`Default ${minutes} minute focus window`}
                        accessibilityState={{ checked: isSelected }}
                        onPress={() => {
                          triggerSelectionHaptic();
                          setDefaultFocusMinutes(minutes);
                        }}
                        style={({ pressed }) => [
                          styles.choicePill,
                          isSelected ? styles.choicePillActive : null,
                          pressed ? styles.pressedOpacity : null,
                        ]}
                      >
                        <Text
                          style={[
                            styles.choicePillText,
                            isSelected ? styles.choicePillTextActive : null,
                          ]}
                          maxFontSizeMultiplier={1.25}
                        >
                          {minutes}m
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.subBlock}>
                <Text style={styles.subLabel}>Daily goal (sessions)</Text>
                <View style={styles.pillRow}>
                  {DAILY_GOALS.map((goal) => {
                    const isSelected = dailyGoal === goal;
                    return (
                      <Pressable
                        key={goal}
                        accessibilityRole="radio"
                        accessibilityLabel={`Daily goal of ${goal} focus sessions`}
                        accessibilityState={{ checked: isSelected }}
                        onPress={() => {
                          triggerSelectionHaptic();
                          setDailyGoal(goal);
                        }}
                        style={({ pressed }) => [
                          styles.choicePill,
                          isSelected ? styles.choicePillActive : null,
                          pressed ? styles.pressedOpacity : null,
                        ]}
                      >
                        <Text
                          style={[
                            styles.choicePillText,
                            isSelected ? styles.choicePillTextActive : null,
                          ]}
                          maxFontSizeMultiplier={1.25}
                        >
                          {goal} {goal === 1 ? 'session' : 'sessions'}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.subBlock}>
                <Text style={styles.subLabel}>Default soundscape</Text>
                <View style={styles.soundWrap}>
                  {SOUNDSCAPE_OPTIONS.map((option) => {
                    const isLocked = option.requiresPro && !isPro;
                    const isSelected = selectedSoundscape === option.id && !isLocked;
                    return (
                      <Pressable
                        key={option.id}
                        accessibilityRole="radio"
                        accessibilityLabel={
                          isLocked
                            ? `${option.label}, Tadstep Pro soundscape`
                            : `Default soundscape ${option.label}`
                        }
                        accessibilityState={{ checked: isSelected }}
                        onPress={() => handleSelectDefaultSoundscape(option.id)}
                        style={({ pressed }) => [
                          styles.soundOptionPill,
                          isSelected ? styles.choicePillActive : null,
                          pressed ? styles.pressedOpacity : null,
                        ]}
                      >
                        {isLocked ? (
                          <Lock size={13} color={colors.textCocoa} strokeWidth={1.9} />
                        ) : null}
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.choicePillText,
                            isSelected ? styles.choicePillTextActive : null,
                          ]}
                          maxFontSizeMultiplier={1.2}
                        >
                          {option.label}
                        </Text>
                        {isLocked ? (
                          <View style={styles.proTag}>
                            <Text style={styles.proTagText}>Pro</Text>
                          </View>
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>
                {sensoryNotice ? (
                  <View accessibilityLiveRegion="polite" style={styles.warmNotice}>
                    <Text style={styles.warmNoticeText}>{sensoryNotice}</Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.divider} />

              <View style={styles.switchRow}>
                <View style={styles.flexCopy}>
                  <Text style={styles.rowTitle}>Tactile haptics</Text>
                  <Text style={typography.caption}>
                    Subtle taps on duration chips, petting, and finishes.
                  </Text>
                </View>
                <Switch
                  accessibilityLabel="Tactile haptics"
                  value={hapticsEnabled}
                  onValueChange={handleToggleHaptics}
                  trackColor={{ false: colors.borderLinen, true: colors.sageCta }}
                  thumbColor={colors.surfacePaper}
                />
              </View>

              <View style={styles.switchRow}>
                <View style={styles.flexCopy}>
                  <Text style={styles.rowTitle}>Reduce animations</Text>
                  <Text style={typography.caption}>
                    Hold mascots on calm still frames and skip extra motion.
                  </Text>
                </View>
                <Switch
                  accessibilityLabel="Reduce animations"
                  value={reduceMotionOverride}
                  onValueChange={handleToggleReduceMotion}
                  trackColor={{ false: colors.borderLinen, true: colors.sageCta }}
                  thumbColor={colors.surfacePaper}
                />
              </View>
            </View>
          </View>

          <View style={styles.sectionGroup}>
            <Text style={styles.sectionHeading}>Support, Legal & Data</Text>

            <View style={styles.sectionWell}>
              <View style={styles.faqList}>
                <Text style={styles.subLabel}>Help & FAQ</Text>
                {FAQ_ENTRIES.map((faq) => {
                  const expanded = openFaqId === faq.id;
                  return (
                    <View key={faq.id} style={styles.faqItem}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={faq.question}
                        accessibilityState={{ expanded }}
                        onPress={() => {
                          triggerSelectionHaptic();
                          setOpenFaqId((prev) => (prev === faq.id ? null : faq.id));
                        }}
                        style={({ pressed }) => [
                          styles.faqTrigger,
                          pressed ? styles.pressedOpacity : null,
                        ]}
                      >
                        <Text style={styles.faqQuestion}>{faq.question}</Text>
                        {expanded ? (
                          <ChevronUp size={18} color={colors.textCocoa} strokeWidth={1.85} />
                        ) : (
                          <ChevronDown size={18} color={colors.textCocoa} strokeWidth={1.85} />
                        )}
                      </Pressable>
                      {expanded ? <Text style={styles.faqAnswer}>{faq.answer}</Text> : null}
                    </View>
                  );
                })}
              </View>

              <View style={styles.divider} />

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Contact support by email"
                onPress={handleContactSupport}
                style={({ pressed }) => [
                  styles.navRow,
                  pressed ? styles.pressedOpacity : null,
                ]}
              >
                <View style={styles.iconRowLabel}>
                  <Mail size={17} color={colors.sageCta} strokeWidth={1.85} />
                  <Text style={styles.navRowLabel}>Contact support</Text>
                </View>
                <ChevronRight size={18} color={colors.textCocoa} strokeWidth={1.8} />
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Read Privacy Policy"
                onPress={() => {
                  triggerSelectionHaptic();
                  setLegalNotice(null);
                  setLegalDoc('privacy');
                }}
                style={({ pressed }) => [
                  styles.navRow,
                  pressed ? styles.pressedOpacity : null,
                ]}
              >
                <Text style={styles.navRowLabel}>Privacy Policy</Text>
                <ChevronRight size={18} color={colors.textCocoa} strokeWidth={1.8} />
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Read Terms of Service"
                onPress={() => {
                  triggerSelectionHaptic();
                  setLegalNotice(null);
                  setLegalDoc('terms');
                }}
                style={({ pressed }) => [
                  styles.navRow,
                  pressed ? styles.pressedOpacity : null,
                ]}
              >
                <Text style={styles.navRowLabel}>Terms of Service</Text>
                <ChevronRight size={18} color={colors.textCocoa} strokeWidth={1.8} />
              </Pressable>

              {supportNotice ? (
                <View style={styles.warmNotice}>
                  <Text style={styles.warmNoticeText}>{supportNotice}</Text>
                </View>
              ) : null}

              <View style={styles.divider} />

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Delete account and local data"
                onPress={() => {
                  triggerLightHaptic();
                  setDeleteError(null);
                  setDeleteStep(1);
                }}
                style={({ pressed }) => [
                  styles.dangerButton,
                  pressed ? styles.pressedOpacity : null,
                ]}
              >
                <Trash2 size={17} color={colors.errorClay} strokeWidth={1.85} />
                <Text style={styles.dangerButtonText} maxFontSizeMultiplier={1.25}>
                  Delete account & local data
                </Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.versionFooterRow}>
            <TadstepLogo size={24} />
            <Text style={styles.versionFooter}>Tadstep v{appVersion}</Text>
          </View>
        </View>
      </ScrollView>

      <Modal
        transparent
        animationType="fade"
        visible={authModalOpen}
        onRequestClose={handleCloseAuthModal}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Pressable
            accessibilityLabel="Close sign in sheet"
            onPress={handleCloseAuthModal}
            style={[StyleSheet.absoluteFill, styles.modalBackdrop]}
          />
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {authMode === 'login' ? 'Sign in to Tadstep' : 'Create an account'}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                hitSlop={layout.hitSlop}
                onPress={handleCloseAuthModal}
                style={styles.modalCloseButton}
              >
                <X size={19} color={colors.textEspresso} strokeWidth={1.85} />
              </Pressable>
            </View>

            <View style={styles.pillRow}>
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: authMode === 'login' }}
                onPress={() => {
                  triggerSelectionHaptic();
                  setAuthMode('login');
                  setAuthModalNotice(null);
                }}
                style={[
                  styles.modalTabPill,
                  authMode === 'login' ? styles.choicePillActive : null,
                ]}
              >
                <Text
                  style={[
                    styles.choicePillText,
                    authMode === 'login' ? styles.choicePillTextActive : null,
                  ]}
                >
                  Log in
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: authMode === 'signup' }}
                onPress={() => {
                  triggerSelectionHaptic();
                  setAuthMode('signup');
                  setAuthModalNotice(null);
                }}
                style={[
                  styles.modalTabPill,
                  authMode === 'signup' ? styles.choicePillActive : null,
                ]}
              >
                <Text
                  style={[
                    styles.choicePillText,
                    authMode === 'signup' ? styles.choicePillTextActive : null,
                  ]}
                >
                  Sign up
                </Text>
              </Pressable>
            </View>

            {authMode === 'login' ? (
              <ScrollView
                style={styles.modalLoginScroll}
                contentContainerStyle={styles.modalLoginScrollContent}
                keyboardShouldPersistTaps="handled"
                automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
                showsVerticalScrollIndicator={false}
              >
                <TextInput
                  accessibilityLabel="Email address"
                  value={authEmail}
                  onChangeText={(text) => {
                    setAuthEmail(text);
                    if (authModalNotice) setAuthModalNotice(null);
                  }}
                  placeholder="you@example.com"
                  placeholderTextColor={colors.textCocoa}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={styles.modalInput}
                />

                <View style={styles.modalPasswordShell}>
                  <TextInput
                    accessibilityLabel="Password"
                    value={authPassword}
                    onChangeText={(text) => {
                      setAuthPassword(text);
                      if (authModalNotice) setAuthModalNotice(null);
                    }}
                    onSubmitEditing={handleSubmitInlineLogin}
                    placeholder="Your password"
                    placeholderTextColor={colors.textCocoa}
                    secureTextEntry={!showAuthPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    style={styles.modalPasswordInput}
                  />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={showAuthPassword ? 'Hide password' : 'Show password'}
                    hitSlop={layout.hitSlop}
                    onPress={() => setShowAuthPassword((prev) => !prev)}
                    style={styles.eyeButton}
                  >
                    {showAuthPassword ? (
                      <EyeOff size={18} color={colors.textCocoa} strokeWidth={1.75} />
                    ) : (
                      <Eye size={18} color={colors.textCocoa} strokeWidth={1.75} />
                    )}
                  </Pressable>
                </View>

                {authModalNotice ? (
                  <View style={styles.warmNotice}>
                    <Text style={styles.warmNoticeText}>{authModalNotice}</Text>
                  </View>
                ) : null}

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Log in"
                  disabled={authBusy}
                  onPress={handleSubmitInlineLogin}
                  style={({ pressed }) => [
                    styles.primaryButton,
                    pressed ? styles.primaryPressed : null,
                  ]}
                >
                  {authBusy ? (
                    <ActivityIndicator size="small" color={colors.textOnSage} />
                  ) : (
                    <Text style={typography.button}>Log in</Text>
                  )}
                </Pressable>
              </ScrollView>
            ) : (
              <SignUpFlow
                variant="modal"
                onSuccess={(user) => {
                  setAuthModalOpen(false);
                  setAuthPassword('');
                  setAccountNotice(
                    user.fullName
                      ? `Signed in as ${user.fullName} (${user.email}).`
                      : `Signed in as ${user.email}.`
                  );
                }}
              />
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        transparent
        animationType="fade"
        visible={widgetModalOpen}
        onRequestClose={() => setWidgetModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            accessibilityLabel="Close widget and permissions sheet"
            onPress={() => setWidgetModalOpen(false)}
            style={[StyleSheet.absoluteFill, styles.modalBackdrop]}
          />
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Widget & Permissions</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                hitSlop={layout.hitSlop}
                onPress={() => setWidgetModalOpen(false)}
                style={styles.modalCloseButton}
              >
                <X size={19} color={colors.textEspresso} strokeWidth={1.85} />
              </Pressable>
            </View>

            <ScrollView
              style={styles.widgetModalScroll}
              contentContainerStyle={styles.widgetModalContent}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.permissionStatusCard}>
                <View style={styles.permissionStatusTop}>
                  <View style={styles.iconRowLabel}>
                    <Bell size={16} color={colors.sageCta} strokeWidth={1.9} />
                    <Text style={styles.rowTitle}>Reminder permission</Text>
                  </View>
                  <View
                    style={[
                      styles.statusBadge,
                      notificationPermission === 'granted'
                        ? styles.statusBadgeGranted
                        : styles.statusBadgeFree,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusBadgeText,
                        notificationPermission === 'granted'
                          ? styles.statusBadgeTextLight
                          : null,
                      ]}
                      maxFontSizeMultiplier={1.2}
                    >
                      {notificationPermission === 'granted'
                        ? 'Reminders active'
                        : notificationPermission === 'denied'
                          ? 'Off in Settings'
                          : 'Not set up'}
                    </Text>
                  </View>
                </View>

                {notificationPermission === 'granted' ? (
                  <Text style={typography.caption}>
                    Local reminders are allowed on this device. Adjust daily check-in times in
                    Settings anytime.
                  </Text>
                ) : notificationPermission === 'denied' ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Open device Settings"
                    onPress={handleOpenDeviceSettings}
                    style={({ pressed }) => [
                      styles.inlineSettingsPill,
                      pressed ? styles.pressedOpacity : null,
                    ]}
                  >
                    <Text style={styles.inlineSettingsText} maxFontSizeMultiplier={1.25}>
                      Open device Settings
                    </Text>
                  </Pressable>
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Allow gentle reminders"
                    onPress={() => handleToggleDailyReminder(true)}
                    style={({ pressed }) => [
                      styles.primaryButton,
                      pressed ? styles.primaryPressed : null,
                    ]}
                  >
                    <Text style={typography.button} maxFontSizeMultiplier={1.25}>
                      Allow gentle reminders
                    </Text>
                  </Pressable>
                )}
              </View>

              <MascotWidgetPreviewCard
                mascotId={mascotId}
                mascotName={mascotName}
                mood={widgetMood}
                defaultExpanded
              />
            </ScrollView>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Done"
              onPress={() => setWidgetModalOpen(false)}
              style={({ pressed }) => [
                styles.primaryButton,
                pressed ? styles.primaryPressed : null,
              ]}
            >
              <Text style={typography.button}>Done</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal
        transparent
        animationType="fade"
        visible={legalDoc !== null}
        onRequestClose={() => setLegalDoc(null)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            accessibilityLabel="Close legal notice"
            onPress={() => setLegalDoc(null)}
            style={[StyleSheet.absoluteFill, styles.modalBackdrop]}
          />
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {legalDoc === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                hitSlop={layout.hitSlop}
                onPress={() => setLegalDoc(null)}
                style={styles.modalCloseButton}
              >
                <X size={19} color={colors.textEspresso} strokeWidth={1.85} />
              </Pressable>
            </View>

            <ScrollView style={styles.legalScroll}>
              {legalDoc === 'privacy' ? (
                <Text style={styles.legalText}>
                  Tadstep is built local-first. Your focus sessions, tasks, Acorns, and sensory
                  preferences are stored directly on your device in SQLite storage.{'\n\n'}
                  When you use optional micro-step breakdowns online, only the single task
                  title you enter is sent to generate short action steps. We never sell your
                  personal data, never run behavioral ad trackers, and never access your
                  camera or microphone.{'\n\n'}
                  You can erase all local sessions, tasks, and account sign-in state anytime
                  using Delete account & local data in Settings.
                </Text>
              ) : (
                <Text style={styles.legalText}>
                  Tadstep is a personal productivity and focus-habit companion designed for
                  gentle task initiation. It is not a medical device and does not provide
                  clinical advice or diagnosis.{'\n\n'}
                  Optional Tadstep Pro subscriptions include a 14-day free trial and auto-renew
                  unless cancelled at least 24 hours before the end of the current period in
                  your Apple App Store or Google Play settings.{'\n\n'}
                  Questions or feedback are always welcome at support@tadstep.app.
                </Text>
              )}
            </ScrollView>

            {legalNotice ? (
              <View style={styles.warmNotice}>
                <Text style={styles.warmNoticeText}>{legalNotice}</Text>
              </View>
            ) : null}

            <View style={styles.legalActionsBlock}>
              {legalDoc ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    legalDoc === 'privacy'
                      ? 'View Privacy Policy online'
                      : 'View Terms of Service online'
                  }
                  onPress={() => handleOpenOnlineLegal(legalDoc)}
                  style={({ pressed }) => [
                    styles.onlineLegalButton,
                    pressed ? styles.pressedOpacity : null,
                  ]}
                >
                  <ExternalLink size={15} color={colors.sageCta} strokeWidth={1.85} />
                  <Text style={styles.onlineLegalText} maxFontSizeMultiplier={1.25}>
                    View online
                  </Text>
                </Pressable>
              ) : null}

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close legal document"
                onPress={() => {
                  setLegalNotice(null);
                  setLegalDoc(null);
                }}
                style={({ pressed }) => [
                  styles.primaryButton,
                  pressed ? styles.primaryPressed : null,
                ]}
              >
                <Text style={typography.button}>Close</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        transparent
        animationType="fade"
        visible={deleteStep > 0}
        onRequestClose={() => {
          if (!deleteBusy) {
            setDeleteError(null);
            setDeleteStep(0);
          }
        }}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            accessibilityLabel="Dismiss delete confirmation"
            onPress={() => {
              if (!deleteBusy) {
                setDeleteError(null);
                setDeleteStep(0);
              }
            }}
            style={[StyleSheet.absoluteFill, styles.modalBackdrop]}
          />
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>
              {deleteStep === 1
                ? 'Delete account & local data?'
                : 'Final confirmation'}
            </Text>
            <Text style={styles.legalText}>
              {deleteStep === 1
                ? 'Deleting permanently removes your Tadstep account, focus history, tasks, and Acorn progress. Active App Store or Google Play subscriptions must be canceled separately in your device subscription settings.'
                : 'This cannot be undone. Your Tadstep account, local sessions, tasks, Cozy Room unlocks, and Acorn progress will be permanently deleted. Remember to cancel any active App Store or Google Play subscription in device settings.'}
            </Text>

            {deleteError ? (
              <View accessibilityLiveRegion="polite" style={styles.warmNotice}>
                <Text style={styles.deleteErrorText}>{deleteError}</Text>
              </View>
            ) : null}

            <View style={styles.modalActionRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cancel deletion"
                disabled={deleteBusy}
                onPress={() => {
                  triggerSelectionHaptic();
                  setDeleteError(null);
                  setDeleteStep(0);
                }}
                style={({ pressed }) => [
                  styles.modalCancelButton,
                  pressed ? styles.pressedOpacity : null,
                ]}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </Pressable>

              {deleteStep === 1 ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Continue to final delete confirmation"
                  onPress={() => {
                    triggerLightHaptic();
                    setDeleteError(null);
                    setDeleteStep(2);
                  }}
                  style={({ pressed }) => [
                    styles.modalDangerButton,
                    pressed ? styles.pressedOpacity : null,
                  ]}
                >
                  <Text style={styles.modalDangerText}>Continue</Text>
                </Pressable>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Confirm delete everything"
                  disabled={deleteBusy}
                  onPress={handleConfirmFullDelete}
                  style={({ pressed }) => [
                    styles.modalDangerButton,
                    pressed ? styles.pressedOpacity : null,
                  ]}
                >
                  {deleteBusy ? (
                    <ActivityIndicator size="small" color={colors.textOnSage} />
                  ) : (
                    <Text style={styles.modalDangerText}>Delete everything</Text>
                  )}
                </Pressable>
              )}
            </View>
          </View>
        </View>
      </Modal>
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
  headerTitle: {
    ...typography.screenTitle,
  },
  headerBrandSlot: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingTop: spacing.sm,
  },
  contentColumn: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    gap: spacing.lg,
  },
  sectionGroup: {
    gap: spacing.sm + 2,
  },
  sectionWell: {
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    padding: spacing.gutter,
    gap: spacing.md,
  },
  subscriptionHeroCard: {
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.composer,
    borderCurve: 'continuous',
    padding: spacing.gutter,
    gap: spacing.md,
    boxShadow: shadows.elevated,
  },
  subscriptionHeroPro: {
    borderColor: colors.sageAccent,
    borderWidth: 1.5,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  sectionHeading: {
    ...typography.sectionTitle,
    paddingHorizontal: spacing.xs,
  },
  heroCardHeading: {
    ...typography.sectionTitle,
  },
  accountStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  flexCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  rowTitle: {
    ...typography.body,
    fontSize: 15,
    lineHeight: 21,
    color: colors.textEspresso,
  },
  compactSagePill: {
    minHeight: 44,
    paddingHorizontal: spacing.base,
    borderRadius: radii.pill,
    backgroundColor: colors.sageCta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactSageText: {
    ...typography.button,
    fontSize: 14,
    color: colors.textOnSage,
  },
  compactOutlinePill: {
    minHeight: 44,
    paddingHorizontal: spacing.base,
    borderRadius: radii.pill,
    backgroundColor: colors.canvas,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactOutlineText: {
    ...typography.button,
    fontSize: 14,
    color: colors.textEspresso,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderLinen,
  },
  subBlock: {
    gap: spacing.sm,
  },
  subLabel: {
    ...typography.caption,
    color: colors.textCocoa,
  },
  pillRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  choicePill: {
    flex: 1,
    minHeight: 44,
    borderRadius: radii.pill,
    backgroundColor: colors.canvas,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  modalTabPill: {
    flex: 1,
    minHeight: 44,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  choicePillActive: {
    backgroundColor: colors.sageCta,
    borderColor: colors.sageCta,
  },
  choicePillText: {
    ...typography.caption,
    fontSize: 13,
    color: colors.textEspresso,
  },
  choicePillTextActive: {
    color: colors.textOnSage,
  },
  nicknameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  nicknameInput: {
    ...typography.body,
    flex: 1,
    minHeight: 48,
    backgroundColor: colors.canvas,
    borderColor: colors.borderLinen,
    borderWidth: 1.5,
    borderRadius: radii.input,
    borderCurve: 'continuous',
    paddingHorizontal: spacing.base,
    color: colors.textEspresso,
  },
  navRow: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  navRowLabel: {
    ...typography.body,
    fontSize: 15,
    color: colors.textEspresso,
  },
  iconRowLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  statusBadge: {
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
  },
  statusBadgeFree: {
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
  },
  statusBadgePro: {
    backgroundColor: colors.terracotta,
  },
  statusBadgeGranted: {
    backgroundColor: colors.sageCta,
  },
  statusBadgeText: {
    ...typography.caption,
    color: colors.textEspresso,
  },
  statusBadgeTextPro: {
    color: colors.textOnTerracotta,
  },
  statusBadgeTextLight: {
    color: colors.textOnSage,
  },
  primaryButton: {
    minHeight: 50,
    borderRadius: radii.pill,
    backgroundColor: colors.sageCta,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.base,
  },
  upgradePrimaryButton: {
    minHeight: 54,
    borderRadius: radii.pill,
    backgroundColor: colors.sageCta,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  upgradeButtonText: {
    ...typography.button,
    fontSize: 15,
    lineHeight: 20,
    color: colors.textOnSage,
    textAlign: 'center',
  },
  primaryPressed: {
    backgroundColor: colors.sageCtaPressed,
  },
  switchRow: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  timeRow: {
    flexDirection: 'row',
    gap: spacing.xs + 2,
  },
  timePill: {
    flex: 1,
    minHeight: 44,
    borderRadius: radii.pill,
    backgroundColor: colors.canvas,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  soundWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  soundOptionPill: {
    flexBasis: '47%',
    flexGrow: 1,
    minHeight: 44,
    borderRadius: radii.pill,
    backgroundColor: colors.canvas,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: spacing.sm,
  },
  proTag: {
    backgroundColor: colors.terracotta,
    borderRadius: radii.pill,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  proTagText: {
    ...typography.caption,
    fontSize: 11,
    lineHeight: 14,
    color: colors.textOnTerracotta,
  },
  faqList: {
    gap: spacing.xs,
  },
  faqItem: {
    borderBottomColor: colors.borderLinen,
    borderBottomWidth: 1,
    paddingBottom: spacing.xs,
  },
  faqTrigger: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  faqQuestion: {
    ...typography.body,
    fontSize: 15,
    flex: 1,
    color: colors.textEspresso,
  },
  faqAnswer: {
    ...typography.caption,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textCocoa,
    paddingBottom: spacing.sm,
  },
  warmNotice: {
    backgroundColor: colors.canvas,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.input,
    borderCurve: 'continuous',
    padding: spacing.md,
  },
  warmNoticeOnPaper: {
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.input,
    borderCurve: 'continuous',
    padding: spacing.md,
  },
  warmNoticeText: {
    ...typography.caption,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textEspresso,
  },
  inlineSettingsPill: {
    marginTop: spacing.sm,
    minHeight: 44,
    alignSelf: 'flex-start',
    borderRadius: radii.pill,
    backgroundColor: colors.surfacePaper,
    borderColor: colors.sageCta,
    borderWidth: 1.5,
    paddingHorizontal: spacing.base,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineSettingsText: {
    ...typography.caption,
    fontSize: 14,
    color: colors.sageCta,
  },
  widgetModalScroll: {
    flexShrink: 1,
  },
  widgetModalContent: {
    gap: spacing.md,
    paddingBottom: spacing.sm,
  },
  permissionStatusCard: {
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.input,
    borderCurve: 'continuous',
    padding: spacing.base,
    gap: spacing.sm,
  },
  permissionStatusTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  dangerButton: {
    minHeight: layout.minTouchTarget,
    borderRadius: radii.pill,
    backgroundColor: colors.canvas,
    borderColor: colors.errorClay,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.base,
  },
  dangerButtonText: {
    ...typography.button,
    fontSize: 15,
    color: colors.errorClay,
  },
  versionFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
    paddingTop: spacing.xs,
  },
  versionFooter: {
    ...typography.caption,
  },
  pressedOpacity: {
    opacity: 0.78,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: layout.screenGutter,
  },
  modalBackdrop: {
    backgroundColor: 'rgba(46, 38, 32, 0.40)',
  },
  modalSheet: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    maxHeight: '88%',
    flexShrink: 1,
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.sheet,
    borderCurve: 'continuous',
    padding: spacing.lg,
    gap: spacing.md,
    boxShadow: shadows.elevated,
  },
  modalLoginScroll: {
    flexShrink: 1,
  },
  modalLoginScrollContent: {
    flexGrow: 1,
    gap: spacing.md,
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    ...typography.sectionTitle,
    fontSize: 20,
    lineHeight: 26,
  },
  modalCloseButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    marginRight: -12,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalInput: {
    ...typography.body,
    minHeight: 50,
    backgroundColor: colors.canvas,
    borderColor: colors.borderLinen,
    borderWidth: 1.5,
    borderRadius: radii.input,
    borderCurve: 'continuous',
    paddingHorizontal: spacing.base,
    color: colors.textEspresso,
  },
  modalPasswordShell: {
    minHeight: 50,
    backgroundColor: colors.canvas,
    borderColor: colors.borderLinen,
    borderWidth: 1.5,
    borderRadius: radii.input,
    borderCurve: 'continuous',
    paddingLeft: spacing.base,
    paddingRight: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
  },
  modalPasswordInput: {
    ...typography.body,
    flex: 1,
    color: colors.textEspresso,
  },
  eyeButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legalScroll: {
    maxHeight: 280,
  },
  legalText: {
    ...typography.body,
    fontSize: 14,
    lineHeight: 21,
    color: colors.textCocoa,
  },
  legalActionsBlock: {
    gap: spacing.xs,
  },
  onlineLegalButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.base,
  },
  onlineLegalText: {
    ...typography.button,
    fontSize: 14,
    color: colors.sageCta,
  },
  deleteErrorText: {
    ...typography.caption,
    fontSize: 14,
    lineHeight: 20,
    color: colors.errorClay,
  },
  modalActionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  modalCancelButton: {
    flex: 1,
    minHeight: layout.minTouchTarget,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    ...typography.button,
    fontSize: 15,
    color: colors.textEspresso,
  },
  modalDangerButton: {
    flex: 1,
    minHeight: layout.minTouchTarget,
    borderRadius: radii.pill,
    backgroundColor: colors.errorClay,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  modalDangerText: {
    ...typography.button,
    fontSize: 15,
    color: colors.textOnSage,
  },
});
