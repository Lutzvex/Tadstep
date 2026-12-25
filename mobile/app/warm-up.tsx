import { useRouter } from 'expo-router';
import {
  Check,
  Cloud,
  Leaf,
  Sparkles,
  TreePine,
  X,
} from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AcornIcon } from '@/components/AcornIcon';
import { MascotStage } from '@/components/MascotStage';
import { useCompanionStore } from '@/store/useCompanionStore';
import { colors, layout, radii, shadows, spacing, typography } from '@/theme/tokens';
import {
  triggerLightHaptic,
  triggerSelectionHaptic,
  triggerSuccessHaptic,
  triggerWarningHaptic,
} from '@/utils/haptics';
import { useEffectiveReducedMotion } from '@/utils/motion';

type WarmUpGameId = 'acorn_sort' | 'firefly_sequence';
type ForestItemKind = 'acorn' | 'pinecone' | 'leaf';
type FireflyPhase = 'ready' | 'showing' | 'input' | 'round_clear';

interface SortQueueItem {
  uid: number;
  kind: ForestItemKind;
}

interface FireflyCue {
  tileIndex: number;
  isDistractor: boolean;
}

interface CompletionSummary {
  game: WarmUpGameId;
  headlineStat: string;
  awardedAcorns: number;
  awardedBondXp: number;
  harmonyBonusAwarded: boolean;
  dailyCapReached: boolean;
}

const SORT_DURATION_MS = 45_000;
const FIREFLY_GRID_INDICES = [0, 1, 2, 3, 4, 5, 6, 7, 8] as const;

const FOREST_ITEMS: readonly {
  kind: ForestItemKind;
  label: string;
  accentBg: string;
  accentBorder: string;
  iconColor: string;
}[] = [
  {
    kind: 'acorn',
    label: 'Acorn',
    accentBg: '#F4E1D0',
    accentBorder: colors.terracotta,
    iconColor: '#8A4A24',
  },
  {
    kind: 'pinecone',
    label: 'Pinecone',
    accentBg: '#EDE3D5',
    accentBorder: '#8A6240',
    iconColor: '#5F4128',
  },
  {
    kind: 'leaf',
    label: 'Leaf',
    accentBg: '#E3EFE7',
    accentBorder: colors.sageCta,
    iconColor: colors.sageCta,
  },
];

const FIREFLY_ROUNDS: readonly {
  round: number;
  goldCount: number;
  distractorCount: number;
}[] = [
  { round: 1, goldCount: 3, distractorCount: 0 },
  { round: 2, goldCount: 3, distractorCount: 1 },
  { round: 3, goldCount: 4, distractorCount: 1 },
];

function pickRandomForestKind(): ForestItemKind {
  const index = Math.floor(Math.random() * FOREST_ITEMS.length);
  return FOREST_ITEMS[index]?.kind ?? 'acorn';
}

function generateInitialQueue(startUid: number): SortQueueItem[] {
  return [
    { uid: startUid, kind: pickRandomForestKind() },
    { uid: startUid + 1, kind: pickRandomForestKind() },
    { uid: startUid + 2, kind: pickRandomForestKind() },
  ];
}

function buildFireflyRound(
  goldCount: number,
  distractorCount: number
): { cues: FireflyCue[]; targets: number[] } {
  const pool = [...FIREFLY_GRID_INDICES];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }

  const targets = pool.slice(0, goldCount);
  const distractors = pool.slice(goldCount, goldCount + distractorCount);
  const cues: FireflyCue[] = targets.map((tileIndex) => ({
    tileIndex,
    isDistractor: false,
  }));

  for (const distractorTile of distractors) {
    const insertAt = Math.max(1, Math.min(cues.length, Math.floor(Math.random() * cues.length) + 1));
    cues.splice(insertAt, 0, { tileIndex: distractorTile, isDistractor: true });
  }

  return { cues, targets };
}

function formatSecondsClock(ms: number): string {
  const seconds = Math.ceil(Math.max(0, ms) / 1000);
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function renderForestIcon(kind: ForestItemKind, size: number, color: string) {
  if (kind === 'acorn') {
    return <AcornIcon size={size} color={color} />;
  }
  if (kind === 'pinecone') {
    return <TreePine size={size} color={color} strokeWidth={2} />;
  }
  return <Leaf size={size} color={color} strokeWidth={2} />;
}

export default function FocusWarmUpScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reducedMotion = useEffectiveReducedMotion();

  const mascotId = useCompanionStore((state) => state.mascotId);
  const mascotName = useCompanionStore((state) => state.mascotName);
  const recordWarmUpCompletion = useCompanionStore(
    (state) => state.recordWarmUpCompletion
  );

  const safeName = mascotName.trim() || (mascotId === 'capybara' ? 'Bara' : 'Hazel');
  const horizontalPadding =
    width >= layout.tabletBreakpoint ? layout.tabletGutter : layout.screenGutter;

  const isMountedRef = useRef(true);
  const hasAwardedRef = useRef(false);
  const uidCounterRef = useRef(4);
  const timeoutsRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
  const sortIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const sortEndsAtMsRef = useRef<number | null>(null);
  const sortedCountRef = useRef(0);
  const bestStreakRef = useRef(0);
  const currentStreakRef = useRef(0);

  const nextUid = useCallback(() => {
    uidCounterRef.current += 1;
    return uidCounterRef.current;
  }, []);

  const [selectedGame, setSelectedGame] = useState<WarmUpGameId>('acorn_sort');
  const [completion, setCompletion] = useState<CompletionSummary | null>(null);

  // Acorn Sort state
  const [sortStarted, setSortStarted] = useState(false);
  const [sortRemainingMs, setSortRemainingMs] = useState(SORT_DURATION_MS);
  const [sortQueue, setSortQueue] = useState<SortQueueItem[]>(() =>
    generateInitialQueue(1)
  );
  const [sortedCount, setSortedCount] = useState(0);
  const [sortStreak, setSortStreak] = useState(0);
  const [sortFeedback, setSortFeedback] = useState<'match' | 'miss' | null>(null);

  // Firefly Sequence state
  const [fireflyRoundIndex, setFireflyRoundIndex] = useState(0);
  const [fireflyPhase, setFireflyPhase] = useState<FireflyPhase>('ready');
  const [litTile, setLitTile] = useState<{ index: number; type: 'gold' | 'mist' } | null>(
    null
  );
  const [fireflyTargets, setFireflyTargets] = useState<number[]>([]);
  const [tappedTargets, setTappedTargets] = useState<number[]>([]);
  const [fireflyStatus, setFireflyStatus] = useState<string>(
    'Watch the warm honey-gold fireflies glow, then tap them in order.'
  );

  const shakeX = useSharedValue(0);

  const clearAllTimers = useCallback(() => {
    if (sortIntervalRef.current) {
      clearInterval(sortIntervalRef.current);
      sortIntervalRef.current = null;
    }
    for (const handle of timeoutsRef.current) {
      clearTimeout(handle);
    }
    timeoutsRef.current.clear();
  }, []);

  const scheduleTimeout = useCallback((fn: () => void, delayMs: number) => {
    const handle = setTimeout(() => {
      timeoutsRef.current.delete(handle);
      if (isMountedRef.current) {
        fn();
      }
    }, delayMs);
    timeoutsRef.current.add(handle);
    return handle;
  }, []);

  const finishWarmUp = useCallback(
    (game: WarmUpGameId, headlineStat: string) => {
      if (hasAwardedRef.current || !isMountedRef.current) return;
      hasAwardedRef.current = true;
      clearAllTimers();
      sortEndsAtMsRef.current = null;

      const reward = recordWarmUpCompletion();
      triggerSuccessHaptic();

      setCompletion({
        game,
        headlineStat,
        awardedAcorns: reward.awardedAcorns,
        awardedBondXp: reward.awardedBondXp,
        harmonyBonusAwarded: reward.harmonyBonusAwarded,
        dailyCapReached: reward.dailyCapReached,
      });
    },
    [clearAllTimers, recordWarmUpCompletion]
  );

  const handleClose = useCallback(() => {
    triggerSelectionHaptic();
    clearAllTimers();
    cancelAnimation(shakeX);
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/(tabs)');
  }, [clearAllTimers, router, shakeX]);

  useEffect(() => {
    isMountedRef.current = true;
    const backSub = BackHandler.addEventListener('hardwareBackPress', () => {
      handleClose();
      return true;
    });

    return () => {
      isMountedRef.current = false;
      backSub.remove();
      clearAllTimers();
      cancelAnimation(shakeX);
    };
  }, [clearAllTimers, handleClose, shakeX]);

  const cardShakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.get() }],
  }));

  const triggerGentleShake = () => {
    if (reducedMotion) return;
    shakeX.set(
      withSequence(
        withTiming(-8, { duration: 45 }),
        withTiming(8, { duration: 45 }),
        withTiming(-5, { duration: 45 }),
        withTiming(0, { duration: 45 })
      )
    );
  };

  const resetAcornSort = useCallback(() => {
    clearAllTimers();
    sortEndsAtMsRef.current = null;
    sortedCountRef.current = 0;
    bestStreakRef.current = 0;
    currentStreakRef.current = 0;
    setSortStarted(false);
    setSortRemainingMs(SORT_DURATION_MS);
    setSortedCount(0);
    setSortStreak(0);
    setSortFeedback(null);
    const startUid = nextUid();
    uidCounterRef.current = startUid + 2;
    setSortQueue(generateInitialQueue(startUid));
  }, [clearAllTimers, nextUid]);

  const resetFirefly = useCallback(() => {
    clearAllTimers();
    setFireflyRoundIndex(0);
    setFireflyPhase('ready');
    setLitTile(null);
    setFireflyTargets([]);
    setTappedTargets([]);
    setFireflyStatus('Watch the warm honey-gold fireflies glow, then tap them in order.');
  }, [clearAllTimers]);

  const handleSwitchGame = (nextGame: WarmUpGameId) => {
    if (nextGame === selectedGame || completion) return;
    triggerSelectionHaptic();
    clearAllTimers();
    setSelectedGame(nextGame);
    if (nextGame === 'acorn_sort') {
      resetAcornSort();
    } else {
      resetFirefly();
    }
  };

  const startAcornSortTimer = useCallback(() => {
    if (sortEndsAtMsRef.current !== null) return;
    const endsAt = Date.now() + SORT_DURATION_MS;
    sortEndsAtMsRef.current = endsAt;
    setSortStarted(true);

    sortIntervalRef.current = setInterval(() => {
      if (!isMountedRef.current || sortEndsAtMsRef.current === null) return;
      const remaining = Math.max(0, sortEndsAtMsRef.current - Date.now());
      setSortRemainingMs(remaining);

      if (remaining <= 0) {
        const total = sortedCountRef.current;
        const best = bestStreakRef.current;
        finishWarmUp(
          'acorn_sort',
          `Sorted ${total} forest ${total === 1 ? 'item' : 'items'} · Best streak ${best}`
        );
      }
    }, 150);
  }, [finishWarmUp]);

  const handleSortBasketTap = (basketKind: ForestItemKind) => {
    if (completion) return;
    if (!sortStarted) {
      startAcornSortTimer();
    }

    const activeItem = sortQueue[0];
    if (!activeItem) return;

    if (activeItem.kind === basketKind) {
      triggerLightHaptic();
      sortedCountRef.current += 1;
      currentStreakRef.current += 1;
      if (currentStreakRef.current > bestStreakRef.current) {
        bestStreakRef.current = currentStreakRef.current;
      }

      setSortedCount(sortedCountRef.current);
      setSortStreak(currentStreakRef.current);
      setSortFeedback('match');
      setSortQueue((prev) => [
        ...prev.slice(1),
        { uid: nextUid(), kind: pickRandomForestKind() },
      ]);
      scheduleTimeout(() => setSortFeedback(null), 180);
      return;
    }

    triggerWarningHaptic();
    triggerGentleShake();
    currentStreakRef.current = 0;
    setSortStreak(0);
    setSortFeedback('miss');
    scheduleTimeout(() => setSortFeedback(null), 260);
  };

  const playFireflyCues = useCallback(
    (cues: FireflyCue[], targets: number[], roundIdx: number) => {
      clearAllTimers();
      setFireflyPhase('showing');
      setFireflyTargets(targets);
      setTappedTargets([]);
      setLitTile(null);

      const hasDistractor = cues.some((cue) => cue.isDistractor);
      setFireflyStatus(
        hasDistractor
          ? `Round ${roundIdx + 1} of 3: Watch only the gold fireflies. Ignore cool mist.`
          : `Round ${roundIdx + 1} of 3: Watch the warm honey-gold fireflies...`
      );

      const stepGapMs = reducedMotion ? 620 : 760;
      const litDurationMs = reducedMotion ? 480 : 540;

      cues.forEach((cue, idx) => {
        const startDelay = 380 + idx * stepGapMs;
        scheduleTimeout(() => {
          setLitTile({
            index: cue.tileIndex,
            type: cue.isDistractor ? 'mist' : 'gold',
          });
          triggerSelectionHaptic();
        }, startDelay);

        scheduleTimeout(() => {
          setLitTile(null);
        }, startDelay + litDurationMs);
      });

      const finishShowAt = 380 + cues.length * stepGapMs + 140;
      scheduleTimeout(() => {
        setLitTile(null);
        setFireflyPhase('input');
        setFireflyStatus('Your turn: tap the gold fireflies in order.');
      }, finishShowAt);
    },
    [clearAllTimers, reducedMotion, scheduleTimeout]
  );

  const launchFireflyRound = useCallback(
    (roundIdx: number) => {
      const spec = FIREFLY_ROUNDS[roundIdx];
      if (!spec) {
        finishWarmUp('firefly_sequence', 'Completed all 3 Firefly Sequence rounds');
        return;
      }
      setFireflyRoundIndex(roundIdx);
      const { cues, targets } = buildFireflyRound(spec.goldCount, spec.distractorCount);
      playFireflyCues(cues, targets, roundIdx);
    },
    [finishWarmUp, playFireflyCues]
  );

  const handleFireflyTileTap = (tileIndex: number) => {
    // Strictly block taps while sequence is playing or transitioning.
    if (fireflyPhase !== 'input' || completion) return;

    const expectedTile = fireflyTargets[tappedTargets.length];
    if (tileIndex === expectedTile) {
      triggerLightHaptic();
      const nextTapped = [...tappedTargets, tileIndex];
      setTappedTargets(nextTapped);

      if (nextTapped.length >= fireflyTargets.length) {
        setFireflyPhase('round_clear');
        triggerSuccessHaptic();

        const nextRound = fireflyRoundIndex + 1;
        if (nextRound >= FIREFLY_ROUNDS.length) {
          setFireflyStatus('All 3 rounds complete!');
          scheduleTimeout(() => {
            finishWarmUp('firefly_sequence', 'Completed all 3 Firefly Sequence rounds');
          }, 550);
          return;
        }

        setFireflyStatus(`Nice! Getting Round ${nextRound + 1} ready...`);
        scheduleTimeout(() => {
          launchFireflyRound(nextRound);
        }, 720);
      }
      return;
    }

    triggerWarningHaptic();
    triggerGentleShake();
    setFireflyPhase('showing');
    setTappedTargets([]);
    setFireflyStatus('Almost! Replaying this round gently...');

    const spec = FIREFLY_ROUNDS[fireflyRoundIndex] ?? FIREFLY_ROUNDS[0];
    scheduleTimeout(() => {
      const { cues, targets } = buildFireflyRound(spec.goldCount, spec.distractorCount);
      playFireflyCues(cues, targets, fireflyRoundIndex);
    }, 650);
  };

  if (completion) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <View style={[styles.topBar, { paddingHorizontal: horizontalPadding }]}>
          <View style={styles.topBarInner}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close warm-up"
              hitSlop={layout.hitSlop}
              onPress={handleClose}
              style={({ pressed }) => [
                styles.closeButton,
                pressed ? styles.pressedOpacity : null,
              ]}
            >
              <X size={20} color={colors.textEspresso} strokeWidth={1.9} />
            </Pressable>
            <Text style={typography.caption}>Warm-up complete</Text>
            <View style={styles.topBarSpacer} />
          </View>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentInsetAdjustmentBehavior="automatic"
          showsVerticalScrollIndicator={false}
          overScrollMode="never"
          contentContainerStyle={[
            styles.completeScrollContent,
            { paddingHorizontal: horizontalPadding },
          ]}
        >
          <View style={styles.contentColumn}>
            <View style={styles.completeCard}>
              <MascotStage mascotId={mascotId} mood="celebrating" size="md" />

              {!completion.dailyCapReached ? (
                <View style={styles.rewardBadge}>
                  <AcornIcon size={16} color={colors.textOnTerracotta} />
                  <Text style={styles.rewardBadgeText} maxFontSizeMultiplier={1.2}>
                    +{completion.awardedAcorns} Acorns · +{completion.awardedBondXp} Bond XP
                  </Text>
                </View>
              ) : (
                <View style={styles.capNoteBadge}>
                  <Text style={styles.capNoteText} maxFontSizeMultiplier={1.2}>
                    Daily warm-up bonus already claimed · Ready to focus!
                  </Text>
                </View>
              )}

              {completion.harmonyBonusAwarded ? (
                <View style={styles.harmonyBonusPill}>
                  <Check size={14} color={colors.textOnSage} strokeWidth={2.4} />
                  <Text style={styles.harmonyBonusText} maxFontSizeMultiplier={1.2}>
                    Daily Harmony Bonus: +10 Acorns · +15 Bond XP
                  </Text>
                </View>
              ) : null}

              <Text style={[typography.display, styles.centeredText]}>
                Your focus spark is awake
              </Text>
              <Text style={styles.completeStatText}>{completion.headlineStat}</Text>
              <Text style={styles.completeSubcopy}>
                Use this gentle momentum right now. {safeName} is already set up at your
                desk.
              </Text>
            </View>
          </View>
        </ScrollView>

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
              accessibilityLabel={`Start 5-min focus with ${safeName}`}
              onPress={() => {
                triggerSuccessHaptic();
                router.replace({
                  pathname: '/session',
                  params: { minutes: '5' },
                });
              }}
              style={({ pressed }) => [
                styles.primaryButton,
                pressed ? styles.primaryButtonPressed : null,
              ]}
            >
              <Text style={typography.button} maxFontSizeMultiplier={1.2}>
                Start 5-min focus with {safeName}
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back to Home"
              onPress={() => {
                triggerSelectionHaptic();
                router.replace('/(tabs)');
              }}
              style={({ pressed }) => [
                styles.secondaryButton,
                pressed ? styles.secondaryButtonPressed : null,
              ]}
            >
              <Text style={styles.secondaryButtonText} maxFontSizeMultiplier={1.2}>
                Back to Home
              </Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const activeItemSpec =
    FOREST_ITEMS.find((item) => item.kind === sortQueue[0]?.kind) ?? FOREST_ITEMS[0];
  const nextItemSpec =
    FOREST_ITEMS.find((item) => item.kind === sortQueue[1]?.kind) ?? FOREST_ITEMS[1];
  const thirdItemSpec =
    FOREST_ITEMS.find((item) => item.kind === sortQueue[2]?.kind) ?? FOREST_ITEMS[2];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={[styles.topBar, { paddingHorizontal: horizontalPadding }]}>
        <View style={styles.topBarInner}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close warm-up"
            hitSlop={layout.hitSlop}
            onPress={handleClose}
            style={({ pressed }) => [
              styles.closeButton,
              pressed ? styles.pressedOpacity : null,
            ]}
          >
            <X size={20} color={colors.textEspresso} strokeWidth={1.9} />
          </Pressable>

          <Text style={styles.headerTitle}>60-Second Warm-Up</Text>
          <View style={styles.topBarSpacer} />
        </View>

        <View style={styles.tabRow}>
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: selectedGame === 'acorn_sort' }}
            onPress={() => handleSwitchGame('acorn_sort')}
            style={({ pressed }) => [
              styles.gameTab,
              selectedGame === 'acorn_sort' ? styles.gameTabActive : null,
              pressed ? styles.pressedOpacity : null,
            ]}
          >
            <Text
              style={[
                styles.gameTabText,
                selectedGame === 'acorn_sort' ? styles.gameTabTextActive : null,
              ]}
              maxFontSizeMultiplier={1.2}
            >
              Acorn Sort
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: selectedGame === 'firefly_sequence' }}
            onPress={() => handleSwitchGame('firefly_sequence')}
            style={({ pressed }) => [
              styles.gameTab,
              selectedGame === 'firefly_sequence' ? styles.gameTabActive : null,
              pressed ? styles.pressedOpacity : null,
            ]}
          >
            <Text
              style={[
                styles.gameTabText,
                selectedGame === 'firefly_sequence' ? styles.gameTabTextActive : null,
              ]}
              maxFontSizeMultiplier={1.2}
            >
              Firefly Sequence
            </Text>
          </Pressable>
        </View>
      </View>

      {selectedGame === 'acorn_sort' ? (
        <>
          <ScrollView
            style={styles.scrollView}
            contentInsetAdjustmentBehavior="automatic"
            showsVerticalScrollIndicator={false}
            overScrollMode="never"
            contentContainerStyle={[
              styles.gameScrollContent,
              { paddingHorizontal: horizontalPadding },
            ]}
          >
            <View style={styles.contentColumn}>
              <View style={styles.statsStrip}>
                <View style={styles.statPill}>
                  <Text style={styles.statLabel}>Time</Text>
                  <Text style={styles.statValue} maxFontSizeMultiplier={1.2}>
                    {formatSecondsClock(sortRemainingMs)}
                  </Text>
                </View>
                <View style={styles.statPill}>
                  <Text style={styles.statLabel}>Sorted</Text>
                  <Text style={styles.statValue} maxFontSizeMultiplier={1.2}>
                    {sortedCount}
                  </Text>
                </View>
                <View style={styles.statPill}>
                  <Text style={styles.statLabel}>Streak</Text>
                  <Text style={styles.statValue} maxFontSizeMultiplier={1.2}>
                    {sortStreak}
                  </Text>
                </View>
              </View>

              <Text style={styles.instructionCopy}>
                {sortStarted
                  ? 'Tap the matching basket below for the front item.'
                  : 'Tap any basket below to start your 45-second warm-up sprint.'}
              </Text>

              <View style={styles.queueStack}>
                <View style={[styles.previewQueueItem, styles.previewQueueFar]}>
                  {renderForestIcon(thirdItemSpec.kind, 18, thirdItemSpec.iconColor)}
                  <Text style={styles.previewQueueLabel}>{thirdItemSpec.label}</Text>
                </View>

                <View style={styles.previewQueueItem}>
                  {renderForestIcon(nextItemSpec.kind, 22, nextItemSpec.iconColor)}
                  <Text style={styles.previewQueueLabel}>Next: {nextItemSpec.label}</Text>
                </View>

                <Animated.View
                  style={[
                    styles.activeQueueCard,
                    {
                      backgroundColor: activeItemSpec.accentBg,
                      borderColor:
                        sortFeedback === 'miss'
                          ? colors.errorClay
                          : sortFeedback === 'match'
                            ? colors.sageCta
                            : activeItemSpec.accentBorder,
                    },
                    cardShakeStyle,
                  ]}
                >
                  {renderForestIcon(activeItemSpec.kind, 46, activeItemSpec.iconColor)}
                  <Text style={styles.activeQueueTitle}>{activeItemSpec.label}</Text>
                  <Text style={styles.activeQueueHint}>Sort into matching basket</Text>
                </Animated.View>
              </View>
            </View>
          </ScrollView>

          <View
            style={[
              styles.footer,
              {
                paddingHorizontal: horizontalPadding,
                paddingBottom: Math.max(insets.bottom, layout.thumbZoneBottomInset),
              },
            ]}
          >
            <View style={styles.basketRow}>
              {FOREST_ITEMS.map((basket) => (
                <Pressable
                  key={basket.kind}
                  accessibilityRole="button"
                  accessibilityLabel={`Sort into ${basket.label} basket`}
                  onPress={() => handleSortBasketTap(basket.kind)}
                  style={({ pressed }) => [
                    styles.basketButton,
                    {
                      backgroundColor: basket.accentBg,
                      borderColor: basket.accentBorder,
                    },
                    pressed ? styles.pressedOpacity : null,
                  ]}
                >
                  {renderForestIcon(basket.kind, 22, basket.iconColor)}
                  <Text style={styles.basketLabel} maxFontSizeMultiplier={1.2}>
                    {basket.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        </>
      ) : (
        <>
          <ScrollView
            style={styles.scrollView}
            contentInsetAdjustmentBehavior="automatic"
            showsVerticalScrollIndicator={false}
            overScrollMode="never"
            contentContainerStyle={[
              styles.gameScrollContent,
              { paddingHorizontal: horizontalPadding },
            ]}
          >
            <View style={styles.contentColumn}>
              <View style={styles.statsStrip}>
                <View style={styles.statPill}>
                  <Text style={styles.statLabel}>Round</Text>
                  <Text style={styles.statValue} maxFontSizeMultiplier={1.2}>
                    {fireflyRoundIndex + 1} / 3
                  </Text>
                </View>
                <View style={styles.statPill}>
                  <Text style={styles.statLabel}>Found</Text>
                  <Text style={styles.statValue} maxFontSizeMultiplier={1.2}>
                    {tappedTargets.length} / {fireflyTargets.length || 3}
                  </Text>
                </View>
              </View>

              <Text accessibilityLiveRegion="polite" style={styles.instructionCopy}>
                {fireflyStatus}
              </Text>

              <Animated.View style={[styles.fireflyGrid, cardShakeStyle]}>
                {FIREFLY_GRID_INDICES.map((tileIndex) => {
                  const isGoldLit =
                    litTile?.index === tileIndex && litTile.type === 'gold';
                  const isMistLit =
                    litTile?.index === tileIndex && litTile.type === 'mist';
                  const isFound = tappedTargets.includes(tileIndex);

                  return (
                    <Pressable
                      key={tileIndex}
                      accessibilityRole="button"
                      accessibilityLabel={`Lantern tile ${tileIndex + 1}`}
                      disabled={fireflyPhase !== 'input'}
                      onPress={() => handleFireflyTileTap(tileIndex)}
                      style={({ pressed }) => [
                        styles.lanternTile,
                        isGoldLit ? styles.lanternTileGold : null,
                        isMistLit ? styles.lanternTileMist : null,
                        isFound ? styles.lanternTileFound : null,
                        pressed && fireflyPhase === 'input' ? styles.pressedOpacity : null,
                      ]}
                    >
                      {isGoldLit ? (
                        <>
                          <Sparkles size={24} color={colors.textEspresso} strokeWidth={2.1} />
                          <Text style={styles.lanternTagText} maxFontSizeMultiplier={1.1}>
                            Gold
                          </Text>
                        </>
                      ) : isMistLit ? (
                        <>
                          <Cloud size={22} color={colors.textEspresso} strokeWidth={2} />
                          <Text style={styles.lanternTagText} maxFontSizeMultiplier={1.1}>
                            Skip
                          </Text>
                        </>
                      ) : isFound ? (
                        <Check size={24} color={colors.textOnSage} strokeWidth={2.5} />
                      ) : (
                        <View style={styles.lanternIdleDot} />
                      )}
                    </Pressable>
                  );
                })}
              </Animated.View>
            </View>
          </ScrollView>

          {fireflyPhase === 'ready' ? (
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
                  accessibilityLabel="Start Firefly Sequence"
                  onPress={() => {
                    triggerSelectionHaptic();
                    launchFireflyRound(0);
                  }}
                  style={({ pressed }) => [
                    styles.primaryButton,
                    pressed ? styles.primaryButtonPressed : null,
                  ]}
                >
                  <Text style={typography.button} maxFontSizeMultiplier={1.2}>
                    Start Round 1
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  topBar: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    alignItems: 'center',
    gap: spacing.sm,
  },
  topBarInner: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...typography.cardTitle,
    fontSize: 17,
    color: colors.textEspresso,
  },
  topBarSpacer: {
    width: layout.minTouchTarget,
  },
  pressedOpacity: {
    opacity: 0.8,
  },
  tabRow: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    flexDirection: 'row',
    gap: spacing.sm,
  },
  gameTab: {
    flex: 1,
    minHeight: layout.minTouchTarget,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  gameTabActive: {
    backgroundColor: colors.sageCta,
    borderColor: colors.sageCta,
  },
  gameTabText: {
    ...typography.button,
    fontSize: 14,
    color: colors.textEspresso,
  },
  gameTabTextActive: {
    color: colors.textOnSage,
  },
  scrollView: {
    flex: 1,
  },
  gameScrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: spacing.xs,
    paddingBottom: spacing.base,
  },
  completeScrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
  },
  contentColumn: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignItems: 'center',
    gap: spacing.md,
  },
  statsStrip: {
    width: '100%',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  statPill: {
    flex: 1,
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    gap: 2,
  },
  statLabel: {
    ...typography.caption,
    fontSize: 12,
    color: colors.textCocoa,
  },
  statValue: {
    ...typography.cardTitle,
    fontSize: 18,
    lineHeight: 22,
    color: colors.textEspresso,
    fontVariant: ['tabular-nums'],
  },
  instructionCopy: {
    ...typography.body,
    fontSize: 15,
    lineHeight: 21,
    color: colors.textCocoa,
    textAlign: 'center',
    paddingHorizontal: spacing.xs,
  },
  queueStack: {
    width: '100%',
    alignItems: 'center',
    gap: spacing.sm + 2,
    paddingTop: spacing.xs,
  },
  previewQueueItem: {
    minHeight: 40,
    paddingHorizontal: spacing.base,
    borderRadius: radii.pill,
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  previewQueueFar: {
    opacity: 0.65,
  },
  previewQueueLabel: {
    ...typography.caption,
    fontSize: 14,
    color: colors.textEspresso,
  },
  activeQueueCard: {
    width: '100%',
    maxWidth: 280,
    borderRadius: radii.sheet,
    borderCurve: 'continuous',
    borderWidth: 2,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.base,
    alignItems: 'center',
    gap: spacing.sm,
    boxShadow: shadows.elevated,
  },
  activeQueueTitle: {
    ...typography.screenTitle,
    fontSize: 22,
    lineHeight: 28,
    color: colors.textEspresso,
  },
  activeQueueHint: {
    ...typography.caption,
    color: colors.textCocoa,
  },
  basketRow: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    flexDirection: 'row',
    gap: spacing.sm,
  },
  basketButton: {
    flex: 1,
    minHeight: 60,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  basketLabel: {
    ...typography.button,
    fontSize: 13,
    lineHeight: 16,
    color: colors.textEspresso,
  },
  fireflyGrid: {
    width: '100%',
    maxWidth: 312,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.md,
    paddingTop: spacing.xs,
  },
  lanternTile: {
    width: '30.5%',
    aspectRatio: 1,
    minHeight: 82,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  lanternTileGold: {
    backgroundColor: '#E9B44C',
    borderColor: '#A87616',
    borderWidth: 2,
  },
  lanternTileMist: {
    backgroundColor: '#B8CDD8',
    borderColor: '#5D7B8A',
    borderWidth: 2,
  },
  lanternTileFound: {
    backgroundColor: colors.sageCta,
    borderColor: colors.sageCta,
  },
  lanternTagText: {
    ...typography.caption,
    fontSize: 11,
    lineHeight: 14,
    color: colors.textEspresso,
  },
  lanternIdleDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.borderLinen,
  },
  completeCard: {
    width: '100%',
    backgroundColor: colors.surfacePaper,
    borderColor: colors.sageAccent,
    borderWidth: 1.5,
    borderRadius: radii.sheet,
    borderCurve: 'continuous',
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.md,
    boxShadow: shadows.elevated,
  },
  rewardBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.terracotta,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.base,
    paddingVertical: 6,
  },
  rewardBadgeText: {
    ...typography.caption,
    fontSize: 14,
    color: colors.textOnTerracotta,
  },
  capNoteBadge: {
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.base,
    paddingVertical: 6,
  },
  capNoteText: {
    ...typography.caption,
    fontSize: 13,
    color: colors.textEspresso,
    textAlign: 'center',
  },
  harmonyBonusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.sageCta,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  harmonyBonusText: {
    ...typography.caption,
    fontSize: 13,
    color: colors.textOnSage,
  },
  centeredText: {
    textAlign: 'center',
  },
  completeStatText: {
    ...typography.cardTitle,
    fontSize: 16,
    color: colors.sageCta,
    textAlign: 'center',
  },
  completeSubcopy: {
    ...typography.body,
    fontSize: 15,
    lineHeight: 22,
    color: colors.textCocoa,
    textAlign: 'center',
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
    gap: spacing.sm,
  },
  primaryButton: {
    minHeight: 52,
    borderRadius: radii.pill,
    backgroundColor: colors.sageCta,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  primaryButtonPressed: {
    backgroundColor: colors.sageCtaPressed,
  },
  secondaryButton: {
    minHeight: layout.minTouchTarget,
    borderRadius: radii.pill,
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.base,
  },
  secondaryButtonPressed: {
    backgroundColor: colors.surfaceSand,
  },
  secondaryButtonText: {
    ...typography.button,
    fontSize: 15,
    color: colors.textEspresso,
  },
});
