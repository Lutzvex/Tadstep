import { router } from 'expo-router';
import { useState } from 'react';

import { FocusCheckInFlow } from '@/components/FocusCheckInFlow';
import { FocusProfileReveal } from '@/components/FocusProfileReveal';
import { useCompanionStore } from '@/store/useCompanionStore';
import type { FocusProfile } from '@/utils/focusProfile';

// Authenticated Check-In route so signed-in users retake safely without triggering onboarding guards.
export default function AuthenticatedFocusCheckInScreen() {
  const mascotId = useCompanionStore((state) => state.mascotId);
  const mascotName = useCompanionStore((state) => state.mascotName);
  const focusProfile = useCompanionStore((state) => state.focusProfile);
  const setFocusProfile = useCompanionStore((state) => state.setFocusProfile);

  const [updatedProfile, setUpdatedProfile] = useState<FocusProfile | null>(null);

  const handleExitToSettings = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/settings');
  };

  if (updatedProfile) {
    return (
      <FocusProfileReveal
        profile={updatedProfile}
        mascotId={mascotId}
        mascotName={mascotName}
        primaryCtaLabel="Save & return to Settings"
        onBack={() => setUpdatedProfile(null)}
        onPrimaryAction={handleExitToSettings}
      />
    );
  }

  return (
    <FocusCheckInFlow
      mascotId={mascotId}
      mascotName={mascotName}
      initialProfile={focusProfile}
      completeCtaLabel="Update my Focus Rhythm"
      onExitBack={handleExitToSettings}
      onComplete={(nextProfile) => {
        setFocusProfile(nextProfile);
        setUpdatedProfile(nextProfile);
      }}
    />
  );
}
