import LottieView, { type AnimationObject } from 'lottie-react-native';
import { useEffect, useRef, useState } from 'react';
import { Platform, View, type StyleProp, type ViewStyle } from 'react-native';

import { useEffectiveReducedMotion } from '@/utils/motion';

export type MicroLottieName =
  | 'acorn-pop'
  | 'roulette'
  | 'sound-wave'
  | 'leaves-confetti';

interface MicroAssetMeta {
  source: AnimationObject;
  loop: boolean;
  staticProgress: number;
}

const MICRO_LOTTIE_ASSETS: Record<MicroLottieName, MicroAssetMeta> = {
  'acorn-pop': {
    source: require('@/assets/lottie/micro-acorn-pop.json') as AnimationObject,
    loop: false,
    staticProgress: 15 / 18,
  },
  roulette: {
    source: require('@/assets/lottie/micro-roulette.json') as AnimationObject,
    loop: false,
    staticProgress: 21 / 24,
  },
  'sound-wave': {
    source: require('@/assets/lottie/micro-sound-wave.json') as AnimationObject,
    loop: true,
    staticProgress: 15 / 45,
  },
  'leaves-confetti': {
    source: require('@/assets/lottie/micro-leaves-confetti.json') as AnimationObject,
    loop: false,
    staticProgress: 30 / 60,
  },
};

export interface MicroLottieProps {
  name: MicroLottieName;
  width: number;
  height: number;
  playing?: boolean;
  hideWhenReducedMotion?: boolean;
  pointerEvents?: 'auto' | 'none' | 'box-none' | 'box-only';
  onFinish?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function MicroLottie({
  name,
  width,
  height,
  playing = true,
  hideWhenReducedMotion = false,
  pointerEvents = 'none',
  onFinish,
  style,
}: MicroLottieProps) {
  const reducedMotion = useEffectiveReducedMotion();
  const ref = useRef<LottieView>(null);
  const [failed, setFailed] = useState(Platform.OS === 'web');
  const asset = MICRO_LOTTIE_ASSETS[name];

  useEffect(() => {
    if (failed || reducedMotion) {
      return;
    }
    if (playing) {
      ref.current?.play();
    } else {
      ref.current?.pause();
    }
  }, [failed, name, playing, reducedMotion]);

  if (failed || (reducedMotion && hideWhenReducedMotion)) {
    return null;
  }

  return (
    <View pointerEvents={pointerEvents} style={style}>
      <LottieView
        ref={ref}
        source={asset.source}
        autoPlay={!reducedMotion && playing}
        loop={!reducedMotion && asset.loop}
        progress={reducedMotion ? asset.staticProgress : undefined}
        onAnimationFinish={(isCancelled) => {
          if (!isCancelled && !asset.loop && !reducedMotion) {
            onFinish?.();
          }
        }}
        onAnimationFailure={() => setFailed(true)}
        style={{ width, height }}
      />
    </View>
  );
}
