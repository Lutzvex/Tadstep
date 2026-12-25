import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MascotStage, type MascotMood } from '@/components/MascotStage';
import { SignUpFlow, type SignUpStage } from '@/components/SignUpFlow';
import { TadstepLogo } from '@/components/TadstepLogo';
import { useCompanionStore } from '@/store/useCompanionStore';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';
import { triggerSelectionHaptic } from '@/utils/haptics';
import { useEffectiveReducedMotion } from '@/utils/motion';

export default function SignUpScreen() {
  const { width } = useWindowDimensions();
  const reducedMotion = useEffectiveReducedMotion();

  const mascotId = useCompanionStore((state) => state.mascotId);
  const mascotName = useCompanionStore((state) => state.mascotName);

  const [mascotMood, setMascotMood] = useState<MascotMood>('petted');
  const [stage, setStage] = useState<SignUpStage>('details');

  const horizontalPadding =
    width >= layout.tabletBreakpoint ? layout.tabletGutter : layout.screenGutter;

  useEffect(() => {
    if (mascotMood !== 'petted' || !reducedMotion) return;
    const timeout = setTimeout(() => setMascotMood('idle'), 1400);
    return () => clearTimeout(timeout);
  }, [mascotMood, reducedMotion]);

  const handleBack = () => {
    triggerSelectionHaptic();
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/(onboarding)/commitment');
  };

  const handleOpenLogin = () => {
    triggerSelectionHaptic();
    router.replace('/(onboarding)/login');
  };

  const handleSignUpSuccess = () => {
    router.push('/(onboarding)/paywall');
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={[styles.topBar, { paddingHorizontal: horizontalPadding }]}>
        <View style={styles.topBarInner}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={layout.hitSlop}
            onPress={handleBack}
            style={({ pressed }) => [
              styles.backButton,
              pressed ? styles.pressedOpacity : null,
            ]}
          >
            <ChevronLeft size={22} color={colors.textEspresso} strokeWidth={1.75} />
          </Pressable>

          <View style={styles.brandGroup}>
            <TadstepLogo size={26} />
            <Text style={styles.brandWordmark}>Tadstep</Text>
          </View>
        </View>
      </View>

      <SignUpFlow
        variant="screen"
        horizontalPadding={horizontalPadding}
        onStageChange={(nextStage) => {
          setStage(nextStage);
          setMascotMood(nextStage === 'otp' ? 'thinking' : 'idle');
        }}
        onSuccess={handleSignUpSuccess}
        headerContent={
          <View style={styles.heroBlock}>
            <MascotStage
              mascotId={mascotId}
              mood={mascotMood}
              size="sm"
              onMoodAnimationComplete={() => {
                if (mascotMood === 'petted') {
                  setMascotMood('idle');
                }
              }}
            />
            <Text style={[typography.screenTitle, styles.centeredText]}>
              {stage === 'details'
                ? `Save your plan & keep ${mascotName} safe.`
                : 'Check your email'}
            </Text>
            <Text style={styles.subtitle}>
              {stage === 'details'
                ? 'Sync your focus plan, tasks, and acorns across devices.'
                : 'One quick 6-digit code confirms your Tadstep account.'}
            </Text>
          </View>
        }
        footerSlot={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Already have an account? Log in"
            onPress={handleOpenLogin}
            style={({ pressed }) => [
              styles.secondaryLink,
              pressed ? styles.pressedOpacity : null,
            ]}
          >
            <Text style={styles.secondaryLinkText} maxFontSizeMultiplier={1.3}>
              Already have an account? Log in
            </Text>
          </Pressable>
        }
      />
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
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  brandWordmark: {
    ...typography.screenTitle,
    fontSize: 19,
    lineHeight: 24,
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
    opacity: 0.78,
  },
  heroBlock: {
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  centeredText: {
    textAlign: 'center',
  },
  subtitle: {
    ...typography.body,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textCocoa,
    textAlign: 'center',
  },
  secondaryLink: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.base,
  },
  secondaryLinkText: {
    ...typography.button,
    fontSize: 15,
    color: colors.sageCta,
  },
});
