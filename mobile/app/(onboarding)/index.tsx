import { Redirect, router } from 'expo-router';
import {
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
import { useCompanionStore } from '@/store/useCompanionStore';
import { colors, layout, radii, shadows, spacing, typography } from '@/theme/tokens';
import { triggerSelectionHaptic } from '@/utils/haptics';

export default function WelcomeScreen() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const mascotId = useCompanionStore((state) => state.mascotId);
  const onboardingEntry = useCompanionStore((state) => state.onboardingEntry);

  if (onboardingEntry === 'quiz') {
    return <Redirect href="/(onboarding)/quiz" />;
  }

  const horizontalPadding =
    width >= layout.tabletBreakpoint ? layout.tabletGutter : layout.screenGutter;
  const isCompactHeight = height < 720;

  const handleGetStarted = () => {
    triggerSelectionHaptic();
    router.push('/(onboarding)/companion');
  };

  const handleOpenLogin = () => {
    triggerSelectionHaptic();
    router.push('/(onboarding)/login');
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={[styles.topBar, { paddingHorizontal: horizontalPadding }]}>
        <View style={styles.brandGroup}>
          <TadstepLogo size={32} />
          <Text style={styles.brandWordmark}>Tadstep</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
        contentContainerStyle={[
          styles.heroContainer,
          { paddingHorizontal: horizontalPadding },
        ]}
      >
        <View style={styles.heroColumn}>
          <MascotStage
            mascotId={mascotId}
            mood="idle"
            size={isCompactHeight ? 'md' : 'lg'}
          />

          <View style={styles.copyBlock}>
            <Text style={[typography.display, styles.centeredText]}>
              Quiet company for hard-to-start days.
            </Text>
            <Text style={styles.subtitle}>
              Zero cameras and zero broken streaks, just one gentle step beside a desk
              buddy.
            </Text>
          </View>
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
            accessibilityLabel="Get started"
            onPress={handleGetStarted}
            style={({ pressed }) => [
              styles.primaryButton,
              pressed ? styles.primaryButtonPressed : null,
            ]}
          >
            <Text style={typography.button} maxFontSizeMultiplier={1.2}>
              Get started
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Already have an account? Log in"
            onPress={handleOpenLogin}
            style={({ pressed }) => [
              styles.secondaryLink,
              pressed ? styles.linkPressed : null,
            ]}
          >
            <Text style={styles.secondaryLinkText} maxFontSizeMultiplier={1.3}>
              Already have an account? Log in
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
    paddingTop: spacing.base,
    alignItems: 'center',
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  brandWordmark: {
    ...typography.screenTitle,
    fontSize: 22,
    lineHeight: 28,
  },
  scrollView: {
    flex: 1,
  },
  heroContainer: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
  },
  heroColumn: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignItems: 'center',
    gap: spacing.lg,
  },
  copyBlock: {
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.xs,
  },
  centeredText: {
    textAlign: 'center',
  },
  subtitle: {
    ...typography.body,
    color: colors.textCocoa,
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
  secondaryLink: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.base,
  },
  linkPressed: {
    opacity: 0.78,
  },
  secondaryLinkText: {
    ...typography.button,
    fontSize: 15,
    color: colors.sageCta,
  },
});
