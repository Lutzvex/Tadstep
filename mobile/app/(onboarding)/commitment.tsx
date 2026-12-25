import { router } from 'expo-router';
import { Check, ChevronLeft, Fingerprint } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { MascotStage, type MascotMood } from '@/components/MascotStage';
import { TactileLottie } from '../../components/TactileLottie';
import { useCompanionStore } from '@/store/useCompanionStore';
import { colors, layout, radii, shadows, spacing, typography } from '@/theme/tokens';
import {
  triggerLightHaptic,
  triggerSelectionHaptic,
  triggerSuccessHaptic,
} from '@/utils/haptics';
import { useEffectiveReducedMotion } from '@/utils/motion';

const HOLD_DURATION_MS = 1600;
const ADVANCE_DELAY_MS = 900;

const COMMITMENT_PROMISES: readonly string[] = [
  'I will start with 2 minutes, not perfection.',
  'I will let my desk buddy keep me company.',
  'I will be kind to myself on low-energy days.',
  'Small steps still count.',
];

export default function CommitmentPactScreen() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reducedMotion = useEffectiveReducedMotion();

  const mascotId = useCompanionStore((state) => state.mascotId);
  const mascotName = useCompanionStore((state) => state.mascotName);
  const authUser = useCompanionStore((state) => state.authUser);
  const setFocusProfileCommittedAt = useCompanionStore(
    (state) => state.setFocusProfileCommittedAt
  );

  const [isHolding, setIsHolding] = useState(false);
  const [committed, setCommitted] = useState(false);
  const [commitBurstKey, setCommitBurstKey] = useState<number | null>(null);

  const holdProgress = useSharedValue(0);
  const completedRef = useRef(false);
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const horizontalPadding =
    width >= layout.tabletBreakpoint ? layout.tabletGutter : layout.screenGutter;
  const safeName = mascotName.trim() || (mascotId === 'capybara' ? 'Bara' : 'Hazel');

  useEffect(() => {
    return () => {
      if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
      cancelAnimation(holdProgress);
    };
  }, [holdProgress]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${Math.round(holdProgress.get() * 1000) / 10}%`,
  }));

  const handleBack = () => {
    if (completedRef.current) return;
    triggerSelectionHaptic();
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    holdProgress.set(0);
    setIsHolding(false);
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/(onboarding)/aha');
  };

  useEffect(() => {
    if (commitBurstKey === null) return;
    const timeout = setTimeout(() => {
      setCommitBurstKey((current) =>
        current === commitBurstKey ? null : current
      );
    }, 1600);
    return () => clearTimeout(timeout);
  }, [commitBurstKey]);

  const handleCommitComplete = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    holdTimerRef.current = null;
    holdProgress.set(1);
    setIsHolding(false);
    setCommitted(true);
    setCommitBurstKey(Date.now());
    triggerSuccessHaptic();
    setFocusProfileCommittedAt(new Date().toISOString());

    advanceTimerRef.current = setTimeout(() => {
      if (authUser?.email) {
        router.push('/(onboarding)/paywall');
        return;
      }
      router.push('/(onboarding)/signup');
    }, ADVANCE_DELAY_MS);
  };

  const handleHoldPressIn = () => {
    if (completedRef.current) return;
    setIsHolding(true);
    triggerLightHaptic();

    if (reducedMotion) {
      holdProgress.set(1);
    } else {
      holdProgress.set(
        withTiming(1, {
          duration: HOLD_DURATION_MS,
          easing: Easing.linear,
        })
      );
    }

    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
    }
    holdTimerRef.current = setTimeout(handleCommitComplete, HOLD_DURATION_MS);
  };

  const handleHoldPressOut = () => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (completedRef.current) return;

    setIsHolding(false);
    if (reducedMotion) {
      holdProgress.set(0);
    } else {
      holdProgress.set(withTiming(0, { duration: 180, easing: Easing.out(Easing.quad) }));
    }
  };

  const mascotMood: MascotMood = committed
    ? 'celebrating'
    : isHolding
      ? 'petted'
      : 'idle';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      {commitBurstKey !== null ? (
        <View pointerEvents="none" style={styles.commitBurstOverlay}>
          <TactileLottie
            key={commitBurstKey}
            preset="acorn-celebrate"
            size={168}
            hideWhenReducedMotion
            onFinish={() => setCommitBurstKey(null)}
          />
        </View>
      ) : null}
      <View style={[styles.topBar, { paddingHorizontal: horizontalPadding }]}>
        <View style={styles.topBarInner}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            disabled={committed}
            hitSlop={layout.hitSlop}
            onPress={handleBack}
            style={({ pressed }) => [
              styles.backButton,
              pressed ? styles.pressedOpacity : null,
            ]}
          >
            <ChevronLeft size={22} color={colors.textEspresso} strokeWidth={1.85} />
          </Pressable>
          <Text style={typography.caption}>Gentle pact</Text>
          <View style={styles.topBarSpacer} />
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
            <MascotStage mascotId={mascotId} mood={mascotMood} size="md" />
            <Text style={[typography.display, styles.centeredText]}>
              {committed ? 'You are committed!' : `A gentle pact with ${safeName}`}
            </Text>
            <Text style={styles.subtitle}>
              {committed
                ? `${safeName} is proud to sit at the desk beside you.`
                : 'No perfection required. Just four quiet promises to keep starting light.'}
            </Text>
          </View>

          <View style={[styles.pactCard, committed ? styles.pactCardCommitted : null]}>
            {COMMITMENT_PROMISES.map((promise, index) => (
              <View
                key={promise}
                style={[
                  styles.promiseRow,
                  index > 0 ? styles.promiseRowDivider : null,
                ]}
              >
                <View style={styles.checkBadge}>
                  <Check size={14} color={colors.textOnSage} strokeWidth={2.35} />
                </View>
                <Text style={styles.promiseText}>{promise}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Keep Tap-and-Hold pinned outside ScrollView so Android ScrollView never steals the hold gesture. */}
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
            accessibilityLabel={
              committed ? 'You are committed' : 'Tap and hold to commit'
            }
            accessibilityHint="Press and hold for 1.6 seconds to seal your gentle pact"
            disabled={committed}
            onPressIn={handleHoldPressIn}
            onPressOut={handleHoldPressOut}
            style={styles.holdButton}
          >
            <Animated.View
              pointerEvents="none"
              style={[styles.holdButtonFill, fillStyle]}
            />
            <View style={styles.holdButtonContent}>
              {committed ? (
                <Check size={20} color={colors.textOnSage} strokeWidth={2.4} />
              ) : (
                <Fingerprint size={20} color={colors.textOnSage} strokeWidth={1.9} />
              )}
              <Text style={typography.button} maxFontSizeMultiplier={1.2}>
                {committed
                  ? 'You are committed!'
                  : isHolding
                    ? 'Keep holding...'
                    : 'Tap & hold to commit'}
              </Text>
            </View>
          </Pressable>

          <Text style={styles.holdCaption}>
            {committed
              ? 'Saving your pact now...'
              : 'Hold for 1.6 seconds to seal your commitment.'}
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
  commitBurstOverlay: {
    position: 'absolute',
    top: 72,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 20,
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: spacing.xs,
    paddingBottom: spacing.lg,
  },
  contentColumn: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    gap: spacing.lg,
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
    fontSize: 15,
    lineHeight: 22,
    color: colors.textCocoa,
    textAlign: 'center',
  },
  pactCard: {
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.composer,
    borderCurve: 'continuous',
    padding: spacing.gutter,
    gap: spacing.sm + 2,
    boxShadow: shadows.elevated,
  },
  pactCardCommitted: {
    borderColor: colors.sageAccent,
    borderWidth: 1.5,
  },
  promiseRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  promiseRowDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.borderLinen,
    paddingTop: spacing.sm + 2,
  },
  checkBadge: {
    width: 24,
    height: 24,
    borderRadius: radii.pill,
    backgroundColor: colors.sageCta,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  promiseText: {
    ...typography.body,
    fontSize: 15,
    lineHeight: 22,
    flex: 1,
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
    gap: spacing.xs + 2,
  },
  holdButton: {
    minHeight: 56,
    borderRadius: radii.pill,
    backgroundColor: colors.sageCta,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    boxShadow: shadows.elevated,
  },
  holdButtonFill: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    backgroundColor: colors.sageCtaPressed,
  },
  holdButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  holdCaption: {
    ...typography.caption,
    textAlign: 'center',
  },
});
