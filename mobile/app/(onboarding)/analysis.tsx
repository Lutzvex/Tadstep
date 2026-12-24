import { router } from 'expo-router';

import { FocusProfileReveal } from '@/components/FocusProfileReveal';
import { useCompanionStore } from '@/store/useCompanionStore';
import { createFocusProfile } from '@/utils/focusProfile';

export default function FocusBlueprintAnalysisScreen() {
  const mascotId = useCompanionStore((state) => state.mascotId);
  const mascotName = useCompanionStore((state) => state.mascotName);
  const onboardingEntry = useCompanionStore((state) => state.onboardingEntry);
  const storedProfile = useCompanionStore((state) => state.focusProfile);
  const completeOnboarding = useCompanionStore((state) => state.completeOnboarding);

  const profile =
    storedProfile ??
    createFocusProfile({
      primaryFriction: 'starting',
      heavinessScore: 3,
      peakWindow: 'unpredictable',
      dailyGoalMinutes: 5,
    });

  const isLegacyQuizRetake = onboardingEntry === 'quiz';
  const primaryCtaLabel = isLegacyQuizRetake
    ? 'Save & return to Tadstep'
    : 'Empty my head now';

  const handlePrimaryAction = () => {
    if (isLegacyQuizRetake) {
      completeOnboarding();
      return;
    }

    router.push('/(onboarding)/aha');
  };

  return (
    <FocusProfileReveal
      profile={profile}
      mascotId={mascotId}
      mascotName={mascotName}
      primaryCtaLabel={primaryCtaLabel}
      onPrimaryAction={handlePrimaryAction}
    />
  );
}
