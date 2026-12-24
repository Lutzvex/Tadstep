import { router } from 'expo-router';

import { FocusCheckInFlow } from '@/components/FocusCheckInFlow';
import { useCompanionStore } from '@/store/useCompanionStore';
import type { FocusProfile } from '@/utils/focusProfile';

export default function PersonalizationQuizScreen() {
  const mascotId = useCompanionStore((state) => state.mascotId);
  const mascotName = useCompanionStore((state) => state.mascotName);
  const focusProfile = useCompanionStore((state) => state.focusProfile);
  const onboardingEntry = useCompanionStore((state) => state.onboardingEntry);
  const setFocusProfile = useCompanionStore((state) => state.setFocusProfile);
  const completeOnboarding = useCompanionStore((state) => state.completeOnboarding);

  const handleExitBack = () => {
    if (onboardingEntry === 'quiz') {
      completeOnboarding();
      return;
    }

    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace('/(onboarding)/companion');
  };

  const handleComplete = (nextProfile: FocusProfile) => {
    setFocusProfile(nextProfile);
    router.push('/(onboarding)/analysis');
  };

  return (
    <FocusCheckInFlow
      mascotId={mascotId}
      mascotName={mascotName}
      initialProfile={focusProfile}
      completeCtaLabel="See my Focus Rhythm"
      onExitBack={handleExitBack}
      onComplete={handleComplete}
    />
  );
}
