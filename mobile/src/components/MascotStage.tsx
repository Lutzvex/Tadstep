import { Image, type ImageSource } from 'expo-image';
import LottieView, { type AnimationObject } from 'lottie-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { AcornIcon } from '@/components/AcornIcon';
import {
  MASCOT_SEGMENTS,
  MASCOT_TOTAL_FRAMES,
  type MascotMood,
} from '@/constants/lottieSegments';
import type { MascotId } from '@/store/useCompanionStore';
import { colors, radii, spacing, typography } from '@/theme/tokens';
import { useEffectiveReducedMotion } from '@/utils/motion';

export type { MascotMood };

export type MascotStageSize = 'sm' | 'md' | 'lg';

export interface MascotStageProps {
  mascotId: MascotId;
  mood?: MascotMood;
  size?: MascotStageSize;
  showShadow?: boolean;
  celebrateBadgeText?: string;
  onMoodAnimationComplete?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

interface MascotAssetConfig {
  lottie: AnimationObject;
  fallbackImage: ImageSource;
  defaultLabel: string;
}

const MASCOT_ASSETS: Record<MascotId, MascotAssetConfig> = {
  squirrel: {
    lottie: require('@/assets/lottie/squirrel-master.json') as AnimationObject,
    fallbackImage: require('@/assets/images/mascot-squirrel.jpeg') as ImageSource,
    defaultLabel: 'Hazel the Focused Squirrel sitting at a cozy wooden desk with a sage laptop',
  },
  capybara: {
    lottie: require('@/assets/lottie/capybara-master.json') as AnimationObject,
    fallbackImage: require('@/assets/images/mascot-capybara.jpeg') as ImageSource,
    defaultLabel: 'Bara the Chill Capybara sitting at a cozy wooden desk with a tea mug and notebook',
  },
};

const STAGE_DIMENSIONS: Record<MascotStageSize, { canvas: number; shadowW: number; shadowH: number }> = {
  sm: { canvas: 118, shadowW: 84, shadowH: 14 },
  md: { canvas: 184, shadowW: 132, shadowH: 20 },
  lg: { canvas: 224, shadowW: 162, shadowH: 24 },
};

export function MascotStage({
  mascotId,
  mood = 'idle',
  size = 'md',
  showShadow = true,
  celebrateBadgeText,
  onMoodAnimationComplete,
  accessibilityLabel,
  style,
}: MascotStageProps) {
  const reducedMotion = useEffectiveReducedMotion();
  const lottieRef = useRef<LottieView>(null);
  const [fallbackToStatic, setFallbackToStatic] = useState(Platform.OS === 'web');

  const asset = MASCOT_ASSETS[mascotId];
  const dims = STAGE_DIMENSIONS[size];
  const segment = MASCOT_SEGMENTS[mood];

  const syncSegmentPlayback = useCallback(() => {
    if (fallbackToStatic || reducedMotion) {
      return;
    }
    lottieRef.current?.play(segment.start, segment.end);
  }, [fallbackToStatic, reducedMotion, segment.end, segment.start]);

  useEffect(() => {
    syncSegmentPlayback();
  }, [mascotId, mood, reducedMotion, syncSegmentPlayback]);

  const handleAnimationFinish = useCallback(
    (isCancelled: boolean) => {
      if (isCancelled || segment.loop || reducedMotion) {
        return;
      }
      onMoodAnimationComplete?.();
    },
    [onMoodAnimationComplete, reducedMotion, segment.loop]
  );

  const staticProgress = reducedMotion
    ? segment.staticFrame / MASCOT_TOTAL_FRAMES
    : undefined;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel ?? asset.defaultLabel}
      style={[
        styles.stage,
        {
          width: dims.canvas,
          height: dims.canvas,
        },
        style,
      ]}
    >
      {showShadow ? (
        <View
          pointerEvents="none"
          style={[
            styles.floorAura,
            {
              width: dims.shadowW,
              height: dims.shadowH,
            },
          ]}
        />
      ) : null}

      {fallbackToStatic ? (
        <Image
          source={asset.fallbackImage}
          contentFit="cover"
          priority="high"
          transition={160}
          style={{
            width: Math.round(dims.canvas * 0.86),
            height: Math.round(dims.canvas * 0.86),
            borderRadius: radii.sheet,
          }}
        />
      ) : (
        <LottieView
          key={mascotId}
          ref={lottieRef}
          source={asset.lottie}
          autoPlay={false}
          loop={reducedMotion ? false : segment.loop}
          progress={staticProgress}
          onAnimationLoaded={syncSegmentPlayback}
          onAnimationFinish={handleAnimationFinish}
          onAnimationFailure={() => setFallbackToStatic(true)}
          style={{
            width: dims.canvas,
            height: dims.canvas,
          }}
        />
      )}

      {mood === 'celebrating' && celebrateBadgeText ? (
        <View pointerEvents="none" style={styles.celebrateBadge}>
          <AcornIcon size={15} color={colors.textOnTerracotta} />
          <Text style={styles.celebrateBadgeText} maxFontSizeMultiplier={1.25}>
            {celebrateBadgeText}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  floorAura: {
    position: 'absolute',
    bottom: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
  },
  celebrateBadge: {
    position: 'absolute',
    bottom: -8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.terracotta,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
  },
  celebrateBadgeText: {
    ...typography.caption,
    color: colors.textOnTerracotta,
  },
});
