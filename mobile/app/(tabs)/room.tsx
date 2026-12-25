import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import {
  Armchair,
  Check,
  Coffee,
  CupSoda,
  Disc3,
  Flame,
  Heart,
  LampDesk,
  Settings,
  Sprout,
  TreeDeciduous,
} from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AcornIcon } from '@/components/AcornIcon';
import { MascotStage, type MascotMood } from '@/components/MascotStage';
import { MicroLottie } from '@/components/MicroLottie';
import { TactileLottie } from '../../components/TactileLottie';
import { type FocusSessionRecord, listRecentFocusSessions } from '@/db/schema';
import { useCompanionStore } from '@/store/useCompanionStore';
import { colors, layout, radii, shadows, spacing, typography } from '@/theme/tokens';
import { getBondProgress } from '@/utils/companionBond';
import {
  triggerLightHaptic,
  triggerSelectionHaptic,
  triggerSuccessHaptic,
} from '@/utils/haptics';
import { useEffectiveReducedMotion } from '@/utils/motion';

type DecorIconKey =
  | 'lamp'
  | 'plant'
  | 'mug'
  | 'cushion'
  | 'tea-set'
  | 'bonsai'
  | 'candle'
  | 'vinyl';

interface CozyRoomItem {
  id: string;
  name: string;
  description: string;
  cost: number;
  icon: DecorIconKey;
  accentTint: 'sand' | 'warm' | 'sage';
}

const COZY_ROOM_ITEMS: readonly CozyRoomItem[] = [
  {
    id: 'warm-lamp',
    name: 'Warm Desk Lamp',
    description: 'Soft amber light beside your workspace.',
    cost: 0,
    icon: 'lamp',
    accentTint: 'warm',
  },
  {
    id: 'tea-mug',
    name: 'Ceramic Tea Mug',
    description: 'A quiet warm mug right next to your buddy.',
    cost: 0,
    icon: 'mug',
    accentTint: 'sand',
  },
  {
    id: 'potted-fern',
    name: 'Potted Fern',
    description: 'Calm green leaves on the corner of your desk.',
    cost: 5,
    icon: 'plant',
    accentTint: 'sage',
  },
  {
    id: 'ceramic-tea-set',
    name: 'Ceramic Tea Set',
    description: 'Hand-thrown teapot and tiny cup for unhurried focus.',
    cost: 8,
    icon: 'tea-set',
    accentTint: 'warm',
  },
  {
    id: 'linen-cushion',
    name: 'Linen Cushion',
    description: 'Extra cozy seating for steady focus blocks.',
    cost: 10,
    icon: 'cushion',
    accentTint: 'sand',
  },
  {
    id: 'mini-bonsai',
    name: 'Mini Bonsai',
    description: 'A patient miniature tree growing beside your notebook.',
    cost: 12,
    icon: 'bonsai',
    accentTint: 'sage',
  },
  {
    id: 'beeswax-candle',
    name: 'Warm Beeswax Candle',
    description: 'Gentle honey-colored glow for quiet evening sessions.',
    cost: 15,
    icon: 'candle',
    accentTint: 'warm',
  },
  {
    id: 'lofi-vinyl-player',
    name: 'Lo-Fi Vinyl Player',
    description: 'Classic wooden turntable spinning calm desk grooves.',
    cost: 18,
    icon: 'vinyl',
    accentTint: 'sage',
  },
];

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? '';
  return value ?? '';
}

function parseNonNegativeInt(raw: string, fallback: number): number {
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 0) return fallback;
  return parsed;
}

function renderDecorIcon(icon: DecorIconKey, color: string, size = 20) {
  switch (icon) {
    case 'lamp':
      return <LampDesk size={size} color={color} strokeWidth={1.75} />;
    case 'plant':
      return <Sprout size={size} color={color} strokeWidth={1.75} />;
    case 'mug':
      return <Coffee size={size} color={color} strokeWidth={1.75} />;
    case 'cushion':
      return <Armchair size={size} color={color} strokeWidth={1.75} />;
    case 'tea-set':
      return <CupSoda size={size} color={color} strokeWidth={1.75} />;
    case 'bonsai':
      return <TreeDeciduous size={size} color={color} strokeWidth={1.75} />;
    case 'candle':
      return <Flame size={size} color={color} strokeWidth={1.75} />;
    case 'vinyl':
      return <Disc3 size={size} color={color} strokeWidth={1.75} />;
  }
}

export default function CozyRoomTabScreen() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reducedMotion = useEffectiveReducedMotion();
  const params = useLocalSearchParams<{
    fromSession?: string;
    sessionId?: string;
    minutes?: string;
    elapsedSeconds?: string;
    acorns?: string;
    endedEarly?: string;
    task?: string;
  }>();

  const arrivedFromSession = readParam(params.fromSession) === '1';
  const sessionId = readParam(params.sessionId);
  const sessionMinutes = parseNonNegativeInt(readParam(params.minutes), 0);
  const sessionElapsedSeconds = parseNonNegativeInt(
    readParam(params.elapsedSeconds),
    sessionMinutes * 60
  );
  const sessionAcorns = parseNonNegativeInt(readParam(params.acorns), 0);
  const endedEarly = readParam(params.endedEarly) === '1';
  const finishedTask = readParam(params.task).trim();

  const mascotId = useCompanionStore((state) => state.mascotId);
  const mascotName = useCompanionStore((state) => state.mascotName);
  const acorns = useCompanionStore((state) => state.acorns);
  const bondXp = useCompanionStore((state) => state.bondXp);
  const totalFocusedMinutes = useCompanionStore((state) => state.totalFocusedMinutes);
  const unlockedRoomItems = useCompanionStore((state) => state.unlockedRoomItems);
  const equippedRoomItems = useCompanionStore((state) => state.equippedRoomItems);
  const unlockRoomItem = useCompanionStore((state) => state.unlockRoomItem);
  const toggleEquipRoomItem = useCompanionStore((state) => state.toggleEquipRoomItem);

  const shouldCelebrateArrival = arrivedFromSession && sessionAcorns > 0;

  const [stageMood, setStageMood] = useState<MascotMood>(
    shouldCelebrateArrival ? 'celebrating' : 'idle'
  );
  const [showConfetti, setShowConfetti] = useState(shouldCelebrateArrival);
  const [arrivalAcornKey, setArrivalAcornKey] = useState<number | null>(
    shouldCelebrateArrival ? 1 : null
  );
  const [sparkleKey, setSparkleKey] = useState<number | null>(null);
  const [recentSessions, setRecentSessions] = useState<FocusSessionRecord[]>([]);
  const [roomNote, setRoomNote] = useState<string | null>(null);

  const horizontalPadding =
    width >= layout.tabletBreakpoint ? layout.tabletGutter : layout.screenGutter;
  const useTwoColumnCatalog = width >= layout.tabletBreakpoint;
  const confettiSize = Math.min(width, 400);

  useEffect(() => {
    if (!arrivedFromSession) return;
    if (sessionAcorns > 0) {
      setStageMood('celebrating');
      setShowConfetti(true);
      setArrivalAcornKey(Date.now());
    } else {
      setStageMood('idle');
      setShowConfetti(false);
      setArrivalAcornKey(null);
    }
  }, [arrivedFromSession, sessionAcorns, sessionId]);

  useEffect(() => {
    if (arrivalAcornKey === null) return;
    const timeout = setTimeout(() => {
      setArrivalAcornKey((current) =>
        current === arrivalAcornKey ? null : current
      );
    }, 1600);
    return () => clearTimeout(timeout);
  }, [arrivalAcornKey]);

  useEffect(() => {
    if (sparkleKey === null) return;
    const timeout = setTimeout(() => {
      setSparkleKey((current) => (current === sparkleKey ? null : current));
    }, 1900);
    return () => clearTimeout(timeout);
  }, [sparkleKey]);

  useEffect(() => {
    if (stageMood === 'idle' || !reducedMotion) return;
    const timeout = setTimeout(() => setStageMood('idle'), 1600);
    return () => clearTimeout(timeout);
  }, [reducedMotion, stageMood]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      listRecentFocusSessions(5)
        .then((rows) => {
          if (active) setRecentSessions(rows);
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }, [totalFocusedMinutes])
  );

  const handleStartFocus = () => {
    triggerSelectionHaptic();
    router.navigate('/(tabs)');
  };

  const handleOpenSettings = () => {
    triggerSelectionHaptic();
    router.push('/settings');
  };

  const handlePetMascot = () => {
    triggerLightHaptic();
    setStageMood('petted');
    setSparkleKey(Date.now());
  };

  const handleItemAction = (item: CozyRoomItem) => {
    const isUnlocked = unlockedRoomItems.includes(item.id);
    if (isUnlocked) {
      const wasEquipped = equippedRoomItems.includes(item.id);
      triggerSelectionHaptic();
      toggleEquipRoomItem(item.id);
      setStageMood('petted');
      if (!wasEquipped) {
        setSparkleKey(Date.now());
      }
      setRoomNote(null);
      return;
    }

    if (acorns < item.cost) {
      triggerLightHaptic();
      const needed = item.cost - acorns;
      setRoomNote(
        `Earn ${needed} more ${needed === 1 ? 'acorn' : 'acorns'} beside ${mascotName} to unlock ${item.name}.`
      );
      return;
    }

    const unlocked = unlockRoomItem(item.id, item.cost);
    if (unlocked) {
      triggerSuccessHaptic();
      setStageMood('celebrating');
      setShowConfetti(true);
      setSparkleKey(Date.now());
      setRoomNote(`${item.name} is now placed on ${mascotName}'s desk.`);
    }
  };

  const equippedItems = COZY_ROOM_ITEMS.filter((item) =>
    equippedRoomItems.includes(item.id)
  );
  const bond = getBondProgress(bondXp);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      {showConfetti ? (
        <View pointerEvents="none" style={styles.confettiWrap}>
          <MicroLottie
            name="leaves-confetti"
            width={confettiSize}
            height={confettiSize}
            hideWhenReducedMotion
            onFinish={() => setShowConfetti(false)}
          />
        </View>
      ) : null}

      <View style={[styles.topBar, { paddingHorizontal: horizontalPadding }]}>
        <View style={styles.topBarInner}>
          <Text style={styles.headerTitle}>Cozy Room</Text>

          <View style={styles.topBarRight}>
            <View
              accessible
              accessibilityLabel={`${acorns} acorns available`}
              style={styles.acornBalancePill}
            >
              <AcornIcon size={17} color={colors.terracotta} />
              <Text style={styles.acornBalanceText} maxFontSizeMultiplier={1.25}>
                {acorns}
              </Text>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open Settings"
              hitSlop={layout.hitSlop}
              onPress={handleOpenSettings}
              style={({ pressed }) => [
                styles.settingsButton,
                pressed ? styles.pressedOpacity : null,
              ]}
            >
              <Settings size={20} color={colors.textEspresso} strokeWidth={1.85} />
            </Pressable>
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
        contentContainerStyle={[
          styles.scrollContent,
          { paddingHorizontal: horizontalPadding },
        ]}
      >
        <View style={styles.contentColumn}>
          {arrivedFromSession && sessionAcorns > 0 ? (
            <View style={styles.celebrationCard}>
              {arrivalAcornKey !== null ? (
                <View pointerEvents="none" style={styles.celebrationBurstWrap}>
                  <TactileLottie
                    key={arrivalAcornKey}
                    preset="acorn-celebrate"
                    size={76}
                    hideWhenReducedMotion
                    onFinish={() => setArrivalAcornKey(null)}
                  />
                </View>
              ) : null}
              <View style={styles.rewardBadge}>
                <AcornIcon size={17} color={colors.textOnTerracotta} />
                <Text style={styles.rewardBadgeText}>
                  +{sessionAcorns} {sessionAcorns === 1 ? 'Acorn' : 'Acorns'} earned
                </Text>
              </View>
              <Text style={typography.screenTitle}>
                {endedEarly
                  ? 'Stopping early still counts.'
                  : 'You showed up and stayed with it.'}
              </Text>
              <Text style={styles.celebrationCopy}>
                Logged {sessionMinutes} {sessionMinutes === 1 ? 'minute' : 'minutes'} beside{' '}
                {mascotName}
                {finishedTask ? ` for "${finishedTask}"` : ''}.
              </Text>
            </View>
          ) : null}

          {arrivedFromSession && sessionAcorns === 0 ? (
            <View style={styles.shortSessionCard}>
              <Text style={typography.screenTitle}>Showing up still counts.</Text>
              <Text style={styles.celebrationCopy}>
                Logged {sessionElapsedSeconds}s beside {mascotName}. Stay for at least 1
                minute next time to earn an Acorn.
              </Text>
            </View>
          ) : null}

          <View style={styles.sanctuaryCard}>
            <View style={styles.sanctuaryStage}>
              {sparkleKey !== null ? (
                <View pointerEvents="none" style={styles.sanctuarySparkleWrap}>
                  <TactileLottie
                    key={sparkleKey}
                    preset="companion-sparkle"
                    size={212}
                    hideWhenReducedMotion
                    onFinish={() => setSparkleKey(null)}
                  />
                </View>
              ) : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Pet ${mascotName}`}
                onPress={handlePetMascot}
                style={({ pressed }) => [pressed ? styles.pressedOpacity : null]}
              >
                <MascotStage
                  mascotId={mascotId}
                  mood={stageMood}
                  size="md"
                  onMoodAnimationComplete={() => setStageMood('idle')}
                />
              </Pressable>

              <Text style={styles.roomStageHeading}>{mascotName}&apos;s desk</Text>

              {equippedItems.length > 0 ? (
                <View style={styles.equippedShelfRow}>
                  {equippedItems.map((item) => (
                    <View key={item.id} style={styles.equippedChip}>
                      {renderDecorIcon(item.icon, colors.sageCta, 15)}
                      <Text style={styles.equippedChipText} maxFontSizeMultiplier={1.25}>
                        {item.name}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : (
                <Text style={styles.stageHelperText}>
                  Tap any unlocked item below to place it on {mascotName}&apos;s desk.
                </Text>
              )}
            </View>

            <View style={styles.sanctuaryBondFooter}>
              <View style={styles.bondCardHeader}>
                <View style={styles.bondTitleRow}>
                  <View style={styles.bondLevelBadge}>
                    <Heart size={13} color={colors.textOnTerracotta} strokeWidth={2.2} />
                    <Text style={styles.bondLevelText} maxFontSizeMultiplier={1.2}>
                      Lv {bond.level}
                    </Text>
                  </View>
                  <Text style={styles.bondTitleText}>{bond.title}</Text>
                </View>
                <Text style={styles.bondXpValue} maxFontSizeMultiplier={1.2}>
                  {bond.isMaxLevel
                    ? 'Max Bond'
                    : `${bond.currentLevelXp} / ${bond.nextLevelXp} XP`}
                </Text>
              </View>

              <View style={styles.bondTrack}>
                <View
                  style={[
                    styles.bondFill,
                    { width: `${Math.max(4, Math.round(bond.progressRatio * 100))}%` },
                  ]}
                />
              </View>

              <Text style={typography.caption}>
                {bond.isMaxLevel
                  ? `You and ${mascotName} reached maximum bond together.`
                  : `Next milestone: Lv ${bond.level + 1} · ${bond.nextTitle}`}
              </Text>
            </View>
          </View>

          <View style={styles.progressBand}>
            <View style={styles.progressPrimary}>
              <Text style={styles.minutesValue}>{totalFocusedMinutes}</Text>
              <Text style={styles.minutesLabel}>Total minutes focused together</Text>
            </View>
            <Text style={typography.caption}>
              {recentSessions.length > 0
                ? `${recentSessions.length} recent ${recentSessions.length === 1 ? 'session' : 'sessions'} saved locally. Your total only ever moves forward.`
                : 'Your total only ever moves forward. Zero broken streaks.'}
            </Text>
          </View>

          <View style={styles.catalogSection}>
            <View style={styles.catalogHeader}>
              <Text style={typography.sectionTitle}>Cozy desk decor</Text>
              <Text style={typography.caption}>
                {unlockedRoomItems.length} of {COZY_ROOM_ITEMS.length} unlocked
              </Text>
            </View>

            {roomNote ? <Text style={styles.roomNoteText}>{roomNote}</Text> : null}

            <View
              style={[
                styles.catalogGrid,
                useTwoColumnCatalog ? styles.catalogGridTwoCol : null,
              ]}
            >
              {COZY_ROOM_ITEMS.map((item) => {
                const isUnlocked = unlockedRoomItems.includes(item.id);
                const isEquipped = equippedRoomItems.includes(item.id);
                const canAfford = acorns >= item.cost;

                const actionLabel = isUnlocked
                  ? isEquipped
                    ? 'On desk'
                    : 'Place on desk'
                  : canAfford
                    ? `Unlock · ${item.cost}`
                    : `Need ${item.cost - acorns} more`;

                return (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${item.name}. ${actionLabel}`}
                    accessibilityState={{
                      selected: isEquipped,
                    }}
                    onPress={() => handleItemAction(item)}
                    style={({ pressed }) => [
                      styles.itemCard,
                      useTwoColumnCatalog ? styles.itemCardHalf : null,
                      isEquipped ? styles.itemCardEquipped : null,
                      pressed ? styles.pressedOpacity : null,
                    ]}
                  >
                    <View
                      style={[
                        styles.itemIconWrap,
                        item.accentTint === 'warm'
                          ? styles.itemIconWarm
                          : item.accentTint === 'sage'
                            ? styles.itemIconSage
                            : null,
                      ]}
                    >
                      {renderDecorIcon(
                        item.icon,
                        isEquipped
                          ? colors.sageCta
                          : item.accentTint === 'warm'
                            ? colors.textOnTerracotta
                            : colors.textEspresso,
                        20
                      )}
                    </View>

                    <View style={styles.itemCopy}>
                      <Text style={styles.itemTitle}>{item.name}</Text>
                      <Text numberOfLines={2} style={typography.caption}>
                        {item.description}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.itemActionPill,
                        isUnlocked && isEquipped
                          ? styles.itemActionEquipped
                          : isUnlocked
                            ? styles.itemActionPlace
                            : canAfford
                              ? styles.itemActionUnlock
                              : styles.itemActionLocked,
                      ]}
                    >
                      {isUnlocked && isEquipped ? (
                        <Check size={14} color={colors.textOnSage} strokeWidth={2.25} />
                      ) : !isUnlocked && canAfford ? (
                        <AcornIcon size={14} color={colors.textOnTerracotta} />
                      ) : null}
                      <Text
                        style={[
                          styles.itemActionText,
                          isUnlocked && isEquipped
                            ? styles.itemActionTextLight
                            : !isUnlocked && canAfford
                              ? styles.itemActionTextTerracotta
                              : !isUnlocked && !canAfford
                                ? styles.itemActionTextMuted
                                : null,
                        ]}
                        maxFontSizeMultiplier={1.25}
                      >
                        {actionLabel}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            paddingHorizontal: horizontalPadding,
            paddingBottom: Math.max(spacing.base, insets.bottom),
          },
        ]}
      >
        <View style={styles.footerInner}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Start a focus session"
            onPress={handleStartFocus}
            style={({ pressed }) => [
              styles.primaryButton,
              pressed ? styles.primaryButtonPressed : null,
            ]}
          >
            <Text style={typography.button} maxFontSizeMultiplier={1.35}>
              Start a focus session
            </Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  confettiWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 10,
  },
  topBar: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
    alignItems: 'center',
  },
  topBarInner: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    ...typography.screenTitle,
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  acornBalancePill: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  settingsButton: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  acornBalanceText: {
    ...typography.button,
    fontSize: 15,
    color: colors.textEspresso,
    fontVariant: ['tabular-nums'],
  },
  pressedOpacity: {
    opacity: 0.82,
  },
  scrollView: {
    flex: 1,
    overflow: 'hidden',
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl + spacing.xl,
  },
  contentColumn: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    gap: spacing.lg,
  },
  celebrationCard: {
    backgroundColor: colors.surfacePaper,
    borderColor: colors.sageAccent,
    borderWidth: 1.5,
    borderRadius: radii.composer,
    borderCurve: 'continuous',
    padding: spacing.gutter,
    gap: spacing.sm,
    alignItems: 'flex-start',
    boxShadow: shadows.elevated,
    position: 'relative',
  },
  celebrationBurstWrap: {
    position: 'absolute',
    top: 8,
    right: 12,
    zIndex: 2,
  },
  shortSessionCard: {
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    padding: spacing.gutter,
    gap: spacing.sm,
    alignItems: 'flex-start',
  },
  sanctuaryCard: {
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.sheet,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  sanctuaryStage: {
    backgroundColor: colors.mascotStage,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.md,
    position: 'relative',
  },
  sanctuarySparkleWrap: {
    position: 'absolute',
    top: spacing.sm,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 4,
  },
  sanctuaryBondFooter: {
    backgroundColor: colors.surfaceSand,
    borderTopColor: colors.borderLinen,
    borderTopWidth: 1,
    paddingHorizontal: spacing.gutter,
    paddingVertical: spacing.base,
    gap: spacing.sm,
  },
  bondCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  bondTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  bondLevelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.terracotta,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
  },
  bondLevelText: {
    ...typography.caption,
    fontSize: 13,
    color: colors.textOnTerracotta,
    fontVariant: ['tabular-nums'],
  },
  bondTitleText: {
    ...typography.cardTitle,
    fontSize: 16,
    lineHeight: 22,
    color: colors.textEspresso,
  },
  bondXpValue: {
    ...typography.caption,
    fontSize: 13,
    color: colors.sageCta,
    fontVariant: ['tabular-nums'],
  },
  bondTrack: {
    width: '100%',
    height: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.canvas,
    overflow: 'hidden',
  },
  bondFill: {
    height: '100%',
    borderRadius: radii.pill,
    backgroundColor: colors.sageCta,
  },
  rewardBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    backgroundColor: colors.terracotta,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  rewardBadgeText: {
    ...typography.caption,
    fontSize: 14,
    color: colors.textOnTerracotta,
  },
  celebrationCopy: {
    ...typography.body,
    color: colors.textCocoa,
  },
  roomStageHeading: {
    ...typography.sectionTitle,
    fontSize: 20,
    lineHeight: 26,
  },
  stageHelperText: {
    ...typography.caption,
    textAlign: 'center',
  },
  equippedShelfRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  equippedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
  },
  equippedChipText: {
    ...typography.caption,
    color: colors.textEspresso,
  },
  progressBand: {
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
    gap: spacing.xs + 2,
  },
  progressPrimary: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm + 2,
    flexWrap: 'wrap',
  },
  minutesValue: {
    ...typography.display,
    fontSize: 38,
    lineHeight: 42,
    fontVariant: ['tabular-nums'],
  },
  minutesLabel: {
    ...typography.cardTitle,
    fontSize: 16,
    lineHeight: 22,
    color: colors.textEspresso,
  },
  catalogSection: {
    gap: spacing.md,
  },
  catalogHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  roomNoteText: {
    ...typography.caption,
    color: colors.sageCta,
  },
  catalogGrid: {
    gap: spacing.md,
  },
  catalogGridTwoCol: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  itemCard: {
    minHeight: 76,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.input,
    borderCurve: 'continuous',
    padding: spacing.md + 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  itemCardHalf: {
    width: '48.5%',
  },
  itemCardEquipped: {
    backgroundColor: colors.surfacePaper,
    borderColor: colors.sageAccent,
    borderWidth: 1.5,
  },
  itemIconWrap: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    backgroundColor: colors.canvas,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemIconWarm: {
    backgroundColor: '#F3DFCF',
    borderColor: 'transparent',
  },
  itemIconSage: {
    backgroundColor: '#E5EFE8',
    borderColor: 'transparent',
  },
  itemCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  itemTitle: {
    ...typography.cardTitle,
    fontSize: 15,
    lineHeight: 20,
  },
  itemActionPill: {
    minHeight: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    flexShrink: 0,
  },
  itemActionEquipped: {
    backgroundColor: colors.sageCta,
  },
  itemActionPlace: {
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
  },
  itemActionUnlock: {
    backgroundColor: colors.terracotta,
  },
  itemActionLocked: {
    backgroundColor: colors.canvas,
    borderColor: colors.borderLinen,
    borderWidth: 1,
  },
  itemActionText: {
    ...typography.caption,
    color: colors.textEspresso,
  },
  itemActionTextLight: {
    color: colors.textOnSage,
  },
  itemActionTextTerracotta: {
    color: colors.textOnTerracotta,
  },
  itemActionTextMuted: {
    color: colors.textCocoa,
  },
  footer: {
    zIndex: 2,
    paddingTop: spacing.md,
    paddingBottom: spacing.base,
    backgroundColor: colors.canvas,
    borderTopColor: colors.borderLinen,
    borderTopWidth: 1,
    alignItems: 'center',
  },
  footerInner: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
  },
  primaryButton: {
    minHeight: 54,
    borderRadius: radii.pill,
    backgroundColor: colors.sageCta,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    boxShadow: shadows.elevated,
  },
  primaryButtonPressed: {
    backgroundColor: colors.sageCtaPressed,
  },
});
