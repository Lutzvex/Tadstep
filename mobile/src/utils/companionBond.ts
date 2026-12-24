export interface BondLevelSpec {
  level: number;
  title: string;
  xpToNext: number;
}

export interface BondProgress {
  level: number;
  title: string;
  nextTitle: string | null;
  currentLevelXp: number;
  nextLevelXp: number;
  progressRatio: number;
  isMaxLevel: boolean;
}

export const BOND_LEVELS: readonly BondLevelSpec[] = [
  { level: 1, title: 'New Desk Buddy', xpToNext: 60 },
  { level: 2, title: 'Quiet Partner', xpToNext: 80 },
  { level: 3, title: 'Cozy Sidekick', xpToNext: 100 },
  { level: 4, title: 'Gentle Pacer', xpToNext: 120 },
  { level: 5, title: 'Rhythm Keeper', xpToNext: 150 },
  { level: 6, title: 'Warm Confidant', xpToNext: 180 },
  { level: 7, title: 'Steady Anchor', xpToNext: 210 },
  { level: 8, title: 'Trusted Companion', xpToNext: 250 },
  { level: 9, title: 'Kindred Spirit', xpToNext: 300 },
  { level: 10, title: 'Lifelong Desk Pal', xpToNext: 300 },
];

export function getBondProgress(totalXp: number): BondProgress {
  const safeXp = Number.isFinite(totalXp) ? Math.max(0, Math.floor(totalXp)) : 0;
  let remaining = safeXp;

  for (let i = 0; i < BOND_LEVELS.length - 1; i += 1) {
    const spec = BOND_LEVELS[i];
    if (remaining < spec.xpToNext) {
      const nextSpec = BOND_LEVELS[i + 1];
      return {
        level: spec.level,
        title: spec.title,
        nextTitle: nextSpec?.title ?? null,
        currentLevelXp: remaining,
        nextLevelXp: spec.xpToNext,
        progressRatio: Math.max(0, Math.min(1, remaining / spec.xpToNext)),
        isMaxLevel: false,
      };
    }
    remaining -= spec.xpToNext;
  }

  const maxSpec = BOND_LEVELS[BOND_LEVELS.length - 1];
  return {
    level: maxSpec.level,
    title: maxSpec.title,
    nextTitle: null,
    currentLevelXp: maxSpec.xpToNext,
    nextLevelXp: maxSpec.xpToNext,
    progressRatio: 1,
    isMaxLevel: true,
  };
}
