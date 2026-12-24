import { useReducedMotion } from 'react-native-reanimated';

import { useCompanionStore } from '@/store/useCompanionStore';

export function useEffectiveReducedMotion(): boolean {
  const osReducedMotion = useReducedMotion();
  const reduceMotionOverride = useCompanionStore(
    (state) => state.reduceMotionOverride
  );
  return Boolean(osReducedMotion || reduceMotionOverride);
}
