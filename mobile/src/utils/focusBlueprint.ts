export type FocusWindowMinutes = 5 | 15 | 25;
export type BlueprintEnergyLevel = 'low' | 'medium' | 'high';
export type BlueprintSoundscape = 'none' | 'brown_noise';

export interface QuizAnswers {
  blocker: string;
  energyRhythm: string;
  focusSweetSpot: FocusWindowMinutes;
  supportStyle: string;
}

export interface FocusArchetype {
  title: string;
  summary: string;
  recommendations: string[];
  recommendedMinutes: FocusWindowMinutes;
  recommendedEnergy: BlueprintEnergyLevel;
  recommendedSoundscape: BlueprintSoundscape;
}

function getBlockerRecommendation(blocker: string, mascotName: string): string {
  const lower = blocker.toLowerCase();
  if (lower.includes('heavy') || lower.includes('break down')) {
    return 'Use Break it into tiny steps so you only ever see Step 1 instead of the whole mountain.';
  }
  if (lower.includes('alone') || lower.includes('company')) {
    return `Start a quiet timer beside ${mascotName} whenever working solo feels weirdly hard.`;
  }
  if (lower.includes('guilt') || lower.includes('streak')) {
    return 'Track total minutes focused together in Cozy Room, where progress only moves forward.';
  }
  return 'Begin with one 2-minute micro-step so starting takes almost zero willpower.';
}

function getSweetSpotRecommendation(
  minutes: FocusWindowMinutes,
  energyRhythm: string
): string {
  const lowerRhythm = energyRhythm.toLowerCase();
  const rhythmHint = lowerRhythm.includes('morning')
    ? 'especially during slow mornings'
    : lowerRhythm.includes('afternoon')
      ? 'especially through afternoon dips'
      : lowerRhythm.includes('late')
        ? 'to channel evening momentum calmly'
        : 'no matter how your battery shifts day to day';

  if (minutes === 5) {
    return `Default to 5-minute micro bursts ${rhythmHint}, then tap +5 min only if it feels easy.`;
  }
  if (minutes === 25) {
    return `Ride 25-minute focus sprints ${rhythmHint}, and park stray thoughts without stopping the clock.`;
  }
  return `Start with 15-minute gentle blocks ${rhythmHint}, keeping pace steady without burnout.`;
}

function getSupportRecommendation(supportStyle: string, mascotName: string): string {
  const lower = supportStyle.toLowerCase();
  if (lower.includes('brown noise')) {
    return 'Keep free Brown Noise queued in Focus sessions to soften background distractions.';
  }
  if (lower.includes('2-minute') || lower.includes('first steps')) {
    return "Drop loose thoughts in Brain Dump and cap Today's Top 3 at three calm priorities.";
  }
  if (lower.includes('nudge')) {
    return 'Aim for a calm daily goal of 3 focus blocks, with zero guilt on lower-energy days.';
  }
  return `Check in on your energy beside ${mascotName} each session so the timer meets you where you are.`;
}

function resolveRecommendedEnergy(
  energyRhythm: string,
  focusSweetSpot: FocusWindowMinutes
): BlueprintEnergyLevel {
  const lower = energyRhythm.toLowerCase();
  if (lower.includes('morning') || lower.includes('unpredictable')) {
    return 'low';
  }
  if (lower.includes('late') && focusSweetSpot >= 15) {
    return 'high';
  }
  return 'medium';
}

export function buildFocusBlueprint(
  answers: QuizAnswers,
  mascotName: string
): FocusArchetype {
  const safeName = mascotName.trim() || 'Hazel';
  const recommendedMinutes = answers.focusSweetSpot;
  const recommendedEnergy = resolveRecommendedEnergy(
    answers.energyRhythm,
    recommendedMinutes
  );
  const recommendedSoundscape: BlueprintSoundscape = answers.supportStyle
    .toLowerCase()
    .includes('brown noise')
    ? 'brown_noise'
    : 'none';

  let title = 'Calm Rhythm Builder';
  let summary = `Steady 15-minute blocks fit your natural pace without draining your battery. ${safeName} sits quietly beside you while you find your groove.`;

  if (recommendedMinutes === 5) {
    title = 'Gentle Micro-Starter';
    summary = `Your momentum wakes up once starting shrinks to two easy minutes. ${safeName} keeps the first move light so getting going feels doable.`;
  } else if (recommendedMinutes === 25) {
    title = 'Quiet Deep-Sprinter';
    summary = `Once distractions step back, you thrive in focused 25-minute stretches. ${safeName} protects your flow and catches stray thoughts for later.`;
  }

  return {
    title,
    summary,
    recommendations: [
      getBlockerRecommendation(answers.blocker, safeName),
      getSweetSpotRecommendation(recommendedMinutes, answers.energyRhythm),
      getSupportRecommendation(answers.supportStyle, safeName),
    ],
    recommendedMinutes,
    recommendedEnergy,
    recommendedSoundscape,
  };
}
