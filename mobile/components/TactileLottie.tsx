import LottieView, { type AnimationObject } from 'lottie-react-native';
import { useEffect, useRef, useState } from 'react';
import { Platform, View, type StyleProp, type ViewStyle } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { useCompanionStore } from '@/store/useCompanionStore';

export type TactileLottiePreset = 'acorn-celebrate' | 'companion-sparkle';

type LottieSource = AnimationObject | { uri: string } | number;

interface PresetMeta {
  source: AnimationObject;
  staticProgress: number;
}

const TACTILE_LOTTIE_PRESETS: Record<TactileLottiePreset, PresetMeta> = {
  'acorn-celebrate': {
    source: require('../assets/lottie/acorn-celebrate.json') as AnimationObject,
    staticProgress: 0.48,
  },
  'companion-sparkle': {
    source: require('../assets/lottie/companion-sparkle.json') as AnimationObject,
    staticProgress: 0.46,
  },
};

interface TactileLottieBaseProps {
  size?: number;
  width?: number;
  height?: number;
  playing?: boolean;
  loop?: boolean;
  speed?: number;
  staticProgress?: number;
  hideWhenReducedMotion?: boolean;
  pointerEvents?: 'auto' | 'none' | 'box-none' | 'box-only';
  onFinish?: () => void;
  style?: StyleProp<ViewStyle>;
}

export type TactileLottieProps =
  | (TactileLottieBaseProps & {
      preset: TactileLottiePreset;
      source?: LottieSource;
    })
  | (TactileLottieBaseProps & {
      preset?: TactileLottiePreset;
      source: LottieSource;
    });

export function TactileLottie({
  preset,
  source,
  size = 120,
  width,
  height,
  playing = true,
  loop = false,
  speed = 1,
  staticProgress,
  hideWhenReducedMotion = false,
  pointerEvents = 'none',
  onFinish,
  style,
}: TactileLottieProps) {
  const osReducedMotion = useReducedMotion();
  const reduceMotionOverride = useCompanionStore(
    (state) => state.reduceMotionOverride
  );
  const reducedMotion = Boolean(osReducedMotion || reduceMotionOverride);

  const lottieRef = useRef<LottieView>(null);
  const isMountedRef = useRef(true);
  const [failed, setFailed] = useState(Platform.OS === 'web');

  const presetMeta = preset ? TACTILE_LOTTIE_PRESETS[preset] : null;
  const resolvedSource: LottieSource | null = source ?? presetMeta?.source ?? null;
  const resolvedStaticProgress = staticProgress ?? presetMeta?.staticProgress ?? 0.5;
  const resolvedWidth = width ?? size;
  const resolvedHeight = height ?? size;

  // Pause and reset safely on unmount so native playback never leaks.
  useEffect(() => {
    isMountedRef.current = true;
    const ref = lottieRef;
    return () => {
      isMountedRef.current = false;
      try {
        ref.current?.pause();
        ref.current?.reset();
      } catch {
        // Native view may already be detached during unmount.
      }
    };
  }, []);

  useEffect(() => {
    if (failed || reducedMotion || !resolvedSource) {
      return;
    }

    try {
      if (playing) {
        lottieRef.current?.play();
      } else {
        lottieRef.current?.pause();
      }
    } catch {
      // Ignore transient playback errors if view is detaching.
    }
  }, [failed, playing, preset, reducedMotion, resolvedSource]);

  if (!resolvedSource || failed || (reducedMotion && hideWhenReducedMotion)) {
    return null;
  }

  return (
    <View pointerEvents={pointerEvents} style={style}>
      <LottieView
        ref={lottieRef}
        source={resolvedSource}
        autoPlay={!reducedMotion && playing}
        loop={!reducedMotion && loop}
        speed={speed}
        progress={reducedMotion ? resolvedStaticProgress : undefined}
        onAnimationFinish={(isCancelled) => {
          if (!isMountedRef.current) return;
          if (!isCancelled && !loop && !reducedMotion) {
            onFinish?.();
          }
        }}
        onAnimationFailure={() => {
          if (!isMountedRef.current) return;
          setFailed(true);
        }}
        style={{ width: resolvedWidth, height: resolvedHeight }}
      />
    </View>
  );
}

export default TactileLottie;
