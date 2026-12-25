import { router, useFocusEffect } from 'expo-router';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  Clock,
  ListTree,
  Lock,
  Mic,
  Play,
  Plus,
  RotateCcw,
  Shuffle,
  Trash2,
  X,
} from 'lucide-react-native';
import { type ComponentRef, useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AcornIcon } from '@/components/AcornIcon';
import { MascotStage } from '@/components/MascotStage';
import { MicroLottie } from '@/components/MicroLottie';
import { VoiceBrainDumpModal } from '@/components/VoiceBrainDumpModal';
import {
  getRoutineSummary,
  ROUTINE_PLAYLISTS,
  type RoutinePlaylist,
} from '@/constants/routines';
import {
  TASK_TEMPLATE_SEGMENTS,
  TASK_TEMPLATES,
  type TaskTemplate,
  type TaskTemplateSegment,
} from '@/data/taskTemplates';
import { upsertCachedTaskBreakdown } from '@/db/schema';
import {
  createTask,
  deleteTask,
  listTasks,
  moveTaskBucket,
  type TaskBucket,
  toggleTaskStatus,
  type TaskRecord,
} from '@/db/tasks';
import {
  PRO_PAYWALL_UNAVAILABLE_MESSAGE,
  presentProPaywall,
  useProStatus,
} from '@/services/purchases';
import { type EnergyLevel, useCompanionStore } from '@/store/useCompanionStore';
import { colors, layout, radii, shadows, spacing, typography } from '@/theme/tokens';
import {
  triggerLightHaptic,
  triggerSelectionHaptic,
  triggerSuccessHaptic,
} from '@/utils/haptics';
import { useEffectiveReducedMotion } from '@/utils/motion';

const TOP_3_CAP = 3;

const ENERGY_TAGS: readonly { id: EnergyLevel; label: string; shortLabel: string }[] = [
  { id: 'low', label: 'Low energy', shortLabel: 'Low' },
  { id: 'medium', label: 'Medium energy', shortLabel: 'Med' },
  { id: 'high', label: 'High energy', shortLabel: 'High' },
];

type RouletteState =
  | { status: 'idle' }
  | { status: 'spinning' }
  | { status: 'picked'; task: TaskRecord };

function getEnergyShortLabel(level: EnergyLevel): string {
  if (level === 'low') return 'Low';
  if (level === 'high') return 'High';
  return 'Med';
}

function pickRouletteTask(
  pendingTasks: readonly TaskRecord[],
  preferredEnergy: EnergyLevel,
  excludeTaskId?: string
): TaskRecord | null {
  if (pendingTasks.length === 0) return null;

  const matchingEnergy = pendingTasks.filter(
    (item) => item.energyLevel === preferredEnergy && item.id !== excludeTaskId
  );
  if (matchingEnergy.length > 0) {
    return matchingEnergy[Math.floor(Math.random() * matchingEnergy.length)];
  }

  const otherPending = pendingTasks.filter((item) => item.id !== excludeTaskId);
  if (otherPending.length > 0) {
    return otherPending[Math.floor(Math.random() * otherPending.length)];
  }

  return pendingTasks[0] ?? null;
}

export default function TasksTabScreen() {
  const { width } = useWindowDimensions();
  const reducedMotion = useEffectiveReducedMotion();
  const { isPro: isProEntitlement, refresh: refreshProStatus } = useProStatus();

  const mascotId = useCompanionStore((state) => state.mascotId);
  const energyLevel = useCompanionStore((state) => state.energyLevel);
  const routineCustomizations = useCompanionStore((state) => state.routineCustomizations);
  const addAcorns = useCompanionStore((state) => state.addAcorns);

  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [rolledOverCount, setRolledOverCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [draftTitle, setDraftTitle] = useState('');
  const [draftEnergy, setDraftEnergy] = useState<EnergyLevel>('medium');
  const [inputFocused, setInputFocused] = useState(false);
  const [captureNote, setCaptureNote] = useState<string | null>(null);
  const [top3CapNotice, setTop3CapNotice] = useState<string | null>(null);
  const [rouletteState, setRouletteState] = useState<RouletteState>({ status: 'idle' });
  const [rouletteNote, setRouletteNote] = useState<string | null>(null);
  const [acornPopKey, setAcornPopKey] = useState<number | null>(null);

  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [activeSegment, setActiveSegment] =
    useState<TaskTemplateSegment>('Study & Thesis');
  const [templateTarget, setTemplateTarget] = useState<TaskBucket>('top_3');
  const [templateNotice, setTemplateNotice] = useState<string | null>(null);
  const [templateBusy, setTemplateBusy] = useState(false);
  const [routinesOpen, setRoutinesOpen] = useState(false);
  const [routineNotice, setRoutineNotice] = useState<string | null>(null);
  const [routineBusy, setRoutineBusy] = useState(false);
  const [unlockedProLocally, setUnlockedProLocally] = useState(false);
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);

  const isPro = isProEntitlement || unlockedProLocally;

  const captureInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const rouletteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const acornPopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Prevent repeated checkbox toggles on the same task from awarding duplicate acorns.
  const rewardedTaskIdsRef = useRef<Set<string>>(new Set());

  const horizontalPadding =
    width >= layout.tabletBreakpoint ? layout.tabletGutter : layout.screenGutter;

  const defaultSessionMinutes = energyLevel === 'low' ? '5' : '15';

  useEffect(() => {
    return () => {
      if (rouletteTimerRef.current) clearTimeout(rouletteTimerRef.current);
      if (acornPopTimerRef.current) clearTimeout(acornPopTimerRef.current);
    };
  }, []);

  const loadLocalTasks = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await listTasks({ runRollover: true });
      setTasks(result.tasks);
      for (const item of result.tasks) {
        if (item.completedAt !== null) {
          rewardedTaskIdsRef.current.add(item.id);
        }
      }
      if (result.rolledOverCount > 0) {
        setRolledOverCount(result.rolledOverCount);
      }
    } catch {
      setLoadError('Could not load saved tasks right now.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadLocalTasks();
    }, [loadLocalTasks])
  );

  const pendingTop3 = tasks.filter(
    (item) => item.bucket === 'top_3' && item.status === 'pending'
  );
  const pendingBrainDump = tasks.filter(
    (item) => item.bucket === 'brain_dump' && item.status === 'pending'
  );
  const allPendingTasks = [...pendingTop3, ...pendingBrainDump];
  const doneTasks = tasks.filter((item) => item.status === 'done');

  const triggerAcornPop = () => {
    if (acornPopTimerRef.current) {
      clearTimeout(acornPopTimerRef.current);
    }
    const nextKey = Date.now();
    setAcornPopKey(nextKey);
    acornPopTimerRef.current = setTimeout(() => {
      setAcornPopKey((current) => (current === nextKey ? null : current));
    }, 1500);
  };

  const handleSaveVoiceTask = async (title: string, requestedBucket: TaskBucket) => {
    const wantsTop3 = requestedBucket === 'top_3';
    const top3IsFull = pendingTop3.length >= TOP_3_CAP;
    const assignedBucket: TaskBucket =
      wantsTop3 && !top3IsFull ? 'top_3' : 'brain_dump';

    const created = await createTask({
      title,
      bucket: assignedBucket,
      energyLevel: draftEnergy,
    });

    setTasks((prev) => [created, ...prev]);
    setTop3CapNotice(
      wantsTop3 && top3IsFull
        ? 'Your top 3 is full, so your spoken task was saved gently in Brain Dump.'
        : null
    );
    setCaptureNote(
      assignedBucket === 'top_3'
        ? `Saved "${title}" to Today's Top 3.`
        : `Saved "${title}" to Brain Dump.`
    );
  };

  const handleVoiceFallbackToTyping = () => {
    setVoiceModalOpen(false);
    setTimeout(() => {
      captureInputRef.current?.focus();
    }, 140);
  };

  const handleQuickCapture = async () => {
    const trimmed = draftTitle.trim();
    if (!trimmed) {
      triggerLightHaptic();
      setCaptureNote('Type one quick thought before adding.');
      return;
    }

    Keyboard.dismiss();
    setCaptureNote(null);
    setTop3CapNotice(null);

    try {
      const created = await createTask({
        title: trimmed,
        bucket: 'brain_dump',
        energyLevel: draftEnergy,
      });
      triggerSelectionHaptic();
      setTasks((prev) => [created, ...prev]);
      setDraftTitle('');
    } catch {
      setCaptureNote('Could not save that thought right now. Try again.');
    }
  };

  const handlePromoteToTop3 = async (task: TaskRecord) => {
    if (pendingTop3.length >= TOP_3_CAP) {
      triggerLightHaptic();
      setTop3CapNotice('Your top 3 is full. Swap one out or finish one first.');
      return;
    }

    triggerSelectionHaptic();
    setTop3CapNotice(null);

    try {
      await moveTaskBucket(task.id, 'top_3');
      setTasks((prev) =>
        prev.map((item) =>
          item.id === task.id ? { ...item, bucket: 'top_3' } : item
        )
      );
      if (rouletteState.status === 'picked' && rouletteState.task.id === task.id) {
        setRouletteState({
          status: 'picked',
          task: { ...rouletteState.task, bucket: 'top_3' },
        });
      }
    } catch {
      setLoadError('Could not move that task right now.');
    }
  };

  const handleDemoteToBrainDump = async (task: TaskRecord) => {
    triggerSelectionHaptic();
    setTop3CapNotice(null);

    try {
      await moveTaskBucket(task.id, 'brain_dump');
      setTasks((prev) =>
        prev.map((item) =>
          item.id === task.id ? { ...item, bucket: 'brain_dump' } : item
        )
      );
      if (rouletteState.status === 'picked' && rouletteState.task.id === task.id) {
        setRouletteState({
          status: 'picked',
          task: { ...rouletteState.task, bucket: 'brain_dump' },
        });
      }
    } catch {
      setLoadError('Could not move that task right now.');
    }
  };

  const handleToggleDone = async (task: TaskRecord) => {
    const nextStatus = task.status === 'done' ? 'pending' : 'done';
    setTop3CapNotice(null);

    try {
      // If restoring a done Top 3 task while Top 3 is full, place it gently in Brain Dump.
      const needsDemoteOnRestore =
        nextStatus === 'pending' &&
        task.bucket === 'top_3' &&
        pendingTop3.length >= TOP_3_CAP;

      await toggleTaskStatus(task.id, nextStatus);
      if (needsDemoteOnRestore) {
        await moveTaskBucket(task.id, 'brain_dump');
      }

      const completedAt = nextStatus === 'done' ? new Date().toISOString() : null;
      setTasks((prev) =>
        prev.map((item) =>
          item.id === task.id
            ? {
                ...item,
                status: nextStatus,
                bucket: needsDemoteOnRestore ? 'brain_dump' : item.bucket,
                completedAt,
              }
            : item
        )
      );

      if (nextStatus === 'done') {
        triggerLightHaptic();
        if (!rewardedTaskIdsRef.current.has(task.id)) {
          rewardedTaskIdsRef.current.add(task.id);
          addAcorns(1);
          triggerAcornPop();
        }
        if (rouletteState.status === 'picked' && rouletteState.task.id === task.id) {
          setRouletteState({ status: 'idle' });
        }
      } else {
        triggerSelectionHaptic();
      }
    } catch {
      setLoadError('Could not update that task right now.');
    }
  };

  const handleDeleteTask = async (task: TaskRecord) => {
    triggerSelectionHaptic();
    setTop3CapNotice(null);

    try {
      await deleteTask(task.id);
      setTasks((prev) => prev.filter((item) => item.id !== task.id));
      if (rouletteState.status === 'picked' && rouletteState.task.id === task.id) {
        setRouletteState({ status: 'idle' });
      }
    } catch {
      setLoadError('Could not remove that task right now.');
    }
  };

  const handleFocusTask = (task: TaskRecord, durationMinutes = defaultSessionMinutes) => {
    Keyboard.dismiss();
    triggerSelectionHaptic();
    router.push({
      pathname: '/session',
      params: {
        task: task.title,
        duration: durationMinutes,
      },
    });
  };

  const handleBreakDownTask = (task: TaskRecord) => {
    Keyboard.dismiss();
    triggerSelectionHaptic();
    router.push({
      pathname: '/breakdown',
      params: {
        task: task.title,
        duration: defaultSessionMinutes,
      },
    });
  };

  const handleAddTemplate = async (template: TaskTemplate) => {
    if (templateBusy) return;
    setTemplateNotice(null);

    if (template.isPro && !isPro) {
      triggerSelectionHaptic();
      setTemplateBusy(true);
      const outcome = await presentProPaywall();
      setTemplateBusy(false);

      if (outcome !== 'purchased' && outcome !== 'restored') {
        setTemplateNotice(
          outcome === 'cancelled'
            ? 'No rush. The first template in every category is always free.'
            : PRO_PAYWALL_UNAVAILABLE_MESSAGE
        );
        return;
      }

      triggerSuccessHaptic();
      setUnlockedProLocally(true);
      refreshProStatus().catch(() => {});
    }

    const wantsTop3 = templateTarget === 'top_3';
    const top3IsFull = pendingTop3.length >= TOP_3_CAP;
    const assignedBucket: TaskBucket =
      wantsTop3 && !top3IsFull ? 'top_3' : 'brain_dump';

    try {
      const created = await createTask({
        title: template.title,
        bucket: assignedBucket,
        energyLevel: template.energyLevel,
      });

      await upsertCachedTaskBreakdown({
        rawTask: template.title,
        steps: template.steps.map((step) => ({ ...step })),
        source: 'cache',
      });

      triggerSuccessHaptic();
      setTasks((prev) => [created, ...prev]);
      setTemplatesOpen(false);
      setTop3CapNotice(
        wantsTop3 && top3IsFull
          ? 'Your top 3 is full, so this template was placed gently in Brain Dump with its steps ready.'
          : null
      );
      setCaptureNote(
        `Added "${template.title}" with ${template.steps.length} tiny steps ready.`
      );
    } catch {
      setTemplateNotice('Could not add that template right now. Try again.');
    }
  };

  const handleOpenRoutineFromTasks = async (routine: RoutinePlaylist) => {
    if (routineBusy) return;
    setRoutineNotice(null);

    if (routine.isPro && !isPro) {
      triggerSelectionHaptic();
      setRoutineBusy(true);
      const outcome = await presentProPaywall();
      setRoutineBusy(false);

      if (outcome !== 'purchased' && outcome !== 'restored') {
        setRoutineNotice(
          outcome === 'cancelled'
            ? 'No rush. Morning Launch and Study Warm-Up are always free.'
            : PRO_PAYWALL_UNAVAILABLE_MESSAGE
        );
        return;
      }

      triggerSuccessHaptic();
      setUnlockedProLocally(true);
      refreshProStatus().catch(() => {});
    } else {
      triggerSelectionHaptic();
    }

    setRoutinesOpen(false);
    router.push({
      pathname: '/routine-runner',
      params: { routineId: routine.id },
    });
  };

  const handleRunRoulette = (excludeTaskId?: string) => {
    Keyboard.dismiss();
    setRouletteNote(null);

    if (allPendingTasks.length === 0) {
      return;
    }

    if (excludeTaskId && allPendingTasks.length === 1) {
      triggerLightHaptic();
      setRouletteNote('That is your only pending task right now.');
      return;
    }

    triggerLightHaptic();
    if (rouletteTimerRef.current) {
      clearTimeout(rouletteTimerRef.current);
    }

    setRouletteState({ status: 'spinning' });
    const spinDurationMs = reducedMotion ? 120 : 800;

    rouletteTimerRef.current = setTimeout(() => {
      const picked = pickRouletteTask(allPendingTasks, energyLevel, excludeTaskId);
      if (picked) {
        setRouletteState({ status: 'picked', task: picked });
      } else {
        setRouletteState({ status: 'idle' });
      }
    }, spinDurationMs);
  };

  const renderPendingTaskCard = (task: TaskRecord, isTop3: boolean) => (
    <View
      key={task.id}
      style={[styles.taskCard, isTop3 ? styles.taskCardTop3 : null]}
    >
      <View style={styles.taskCardTopRow}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel={`Complete ${task.title}`}
          accessibilityState={{ checked: false }}
          hitSlop={layout.hitSlop}
          onPress={() => handleToggleDone(task)}
          style={styles.checkTouchArea}
        >
          <View style={styles.checkCircle} />
        </Pressable>

        <View style={styles.taskTitleCol}>
          <Text style={styles.taskTitle}>{task.title}</Text>
          <View style={styles.energyMetaRow}>
            <View style={styles.energyTag}>
              <Text style={styles.energyTagText} maxFontSizeMultiplier={1.25}>
                {getEnergyShortLabel(task.energyLevel)} energy
              </Text>
            </View>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Remove ${task.title}`}
          hitSlop={layout.hitSlop}
          onPress={() => handleDeleteTask(task)}
          style={({ pressed }) => [
            styles.deleteIconButton,
            pressed ? styles.pressedOpacity : null,
          ]}
        >
          <Trash2 size={17} color={colors.textCocoa} strokeWidth={1.75} />
        </Pressable>
      </View>

      <View style={styles.taskActionsRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Focus on ${task.title} for ${defaultSessionMinutes} minutes`}
          onPress={() => handleFocusTask(task)}
          style={({ pressed }) => [
            styles.focusActionPill,
            pressed ? styles.primaryButtonPressed : null,
          ]}
        >
          <Play size={14} color={colors.textOnSage} strokeWidth={2.1} />
          <Text style={styles.focusActionText} maxFontSizeMultiplier={1.25}>
            Focus · {defaultSessionMinutes}m
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Break down ${task.title}`}
          onPress={() => handleBreakDownTask(task)}
          style={({ pressed }) => [
            styles.secondaryActionPill,
            pressed ? styles.pressedOpacity : null,
          ]}
        >
          <ListTree size={14} color={colors.textEspresso} strokeWidth={1.85} />
          <Text style={styles.secondaryActionText} maxFontSizeMultiplier={1.25}>
            Break down
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            isTop3
              ? `Move ${task.title} to Brain Dump`
              : `Promote ${task.title} to Today's Top 3`
          }
          onPress={() =>
            isTop3 ? handleDemoteToBrainDump(task) : handlePromoteToTop3(task)
          }
          style={({ pressed }) => [
            styles.bucketActionPill,
            pressed ? styles.pressedOpacity : null,
          ]}
        >
          {isTop3 ? (
            <ArrowDown size={14} color={colors.textEspresso} strokeWidth={1.85} />
          ) : (
            <ArrowUp size={14} color={colors.textEspresso} strokeWidth={1.85} />
          )}
          <Text style={styles.secondaryActionText} maxFontSizeMultiplier={1.25}>
            {isTop3 ? 'To dump' : 'Top 3'}
          </Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[styles.topBar, { paddingHorizontal: horizontalPadding }]}>
          <View style={styles.topBarInner}>
            <Text style={styles.headerTitle}>Tasks</Text>
            <View style={styles.topBarActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open guided routines"
                onPress={() => {
                  Keyboard.dismiss();
                  triggerSelectionHaptic();
                  setRoutineNotice(null);
                  setRoutinesOpen(true);
                }}
                style={({ pressed }) => [
                  styles.templatesPill,
                  pressed ? styles.pressedOpacity : null,
                ]}
              >
                <Clock size={15} color={colors.sageCta} strokeWidth={1.9} />
                <Text style={styles.templatesPillText} maxFontSizeMultiplier={1.2}>
                  Routines
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open ADHD task templates"
                onPress={() => {
                  Keyboard.dismiss();
                  triggerSelectionHaptic();
                  setTemplateNotice(null);
                  setTemplatesOpen(true);
                }}
                style={({ pressed }) => [
                  styles.templatesPill,
                  pressed ? styles.pressedOpacity : null,
                ]}
              >
                <BookOpen size={15} color={colors.sageCta} strokeWidth={1.9} />
                <Text style={styles.templatesPillText} maxFontSizeMultiplier={1.2}>
                  Templates
                </Text>
              </Pressable>
            </View>
          </View>
        </View>

        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.scrollContent,
            { paddingHorizontal: horizontalPadding },
          ]}
        >
          <View style={styles.contentColumn}>
            {acornPopKey !== null ? (
              <View
                accessibilityLiveRegion="polite"
                style={styles.acornRewardBanner}
              >
                <MicroLottie
                  key={acornPopKey}
                  name="acorn-pop"
                  width={42}
                  height={42}
                  onFinish={() => setAcornPopKey(null)}
                />
                <View style={styles.acornRewardPill}>
                  <AcornIcon size={16} color={colors.textOnTerracotta} />
                  <Text style={styles.acornRewardText}>+1 Acorn earned</Text>
                </View>
              </View>
            ) : null}

            <View style={styles.captureCard}>
              <View
                style={[
                  styles.captureInputShell,
                  inputFocused ? styles.captureInputFocused : null,
                ]}
              >
                <TextInput
                  ref={captureInputRef}
                  accessibilityLabel="Quick capture a task into Brain Dump"
                  value={draftTitle}
                  onChangeText={(text) => {
                    setDraftTitle(text);
                    if (captureNote) setCaptureNote(null);
                  }}
                  onFocus={() => setInputFocused(true)}
                  onBlur={() => setInputFocused(false)}
                  onSubmitEditing={handleQuickCapture}
                  placeholder="Drop a thought..."
                  placeholderTextColor={colors.textCocoa}
                  returnKeyType="done"
                  maxLength={120}
                  style={styles.captureInput}
                />

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Voice Brain Dump"
                  onPress={() => {
                    Keyboard.dismiss();
                    triggerSelectionHaptic();
                    setVoiceModalOpen(true);
                  }}
                  style={({ pressed }) => [
                    styles.micIconButton,
                    pressed ? styles.pressedOpacity : null,
                  ]}
                >
                  <Mic size={18} color={colors.sageCta} strokeWidth={1.9} />
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Add task to Brain Dump"
                  onPress={handleQuickCapture}
                  style={({ pressed }) => [
                    styles.addPillButton,
                    pressed ? styles.primaryButtonPressed : null,
                  ]}
                >
                  <Plus size={17} color={colors.textOnSage} strokeWidth={2.2} />
                  <Text style={styles.addPillText} maxFontSizeMultiplier={1.25}>
                    Add
                  </Text>
                </Pressable>
              </View>

              <View style={styles.captureEnergyRow}>
                <Text style={typography.caption}>Energy tag</Text>
                <View style={styles.energyChipGroup}>
                  {ENERGY_TAGS.map((tag) => {
                    const isSelected = draftEnergy === tag.id;
                    return (
                      <Pressable
                        key={tag.id}
                        accessibilityRole="radio"
                        accessibilityLabel={`Tag new task as ${tag.label}`}
                        accessibilityState={{ checked: isSelected }}
                        onPress={() => {
                          triggerSelectionHaptic();
                          setDraftEnergy(tag.id);
                        }}
                        style={({ pressed }) => [
                          styles.energySelectPill,
                          isSelected ? styles.energySelectPillActive : null,
                          pressed ? styles.pressedOpacity : null,
                        ]}
                      >
                        <Text
                          style={[
                            styles.energySelectText,
                            isSelected ? styles.energySelectTextActive : null,
                          ]}
                          maxFontSizeMultiplier={1.25}
                        >
                          {tag.shortLabel}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {captureNote ? (
                <Text style={styles.calmNoteText}>{captureNote}</Text>
              ) : null}
            </View>

            {rolledOverCount > 0 ? (
              <View style={styles.warmBanner}>
                <Text style={styles.warmBannerText}>
                  {rolledOverCount} unfinished Top 3{' '}
                  {rolledOverCount === 1 ? 'task' : 'tasks'} moved gently back to Brain
                  Dump. Fresh slate today.
                </Text>
              </View>
            ) : null}

            {!isLoading && !loadError && allPendingTasks.length > 0 ? (
              <View style={styles.rouletteSection}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Pick one task for me"
                  disabled={rouletteState.status === 'spinning'}
                  onPress={() => handleRunRoulette()}
                  style={({ pressed }) => [
                    styles.rouletteButton,
                    pressed ? styles.pressedOpacity : null,
                  ]}
                >
                  <Shuffle size={18} color={colors.sageCta} strokeWidth={2} />
                  <Text style={styles.rouletteButtonText} maxFontSizeMultiplier={1.3}>
                    Pick for me
                  </Text>
                </Pressable>

                {rouletteState.status === 'spinning' ? (
                  <View style={styles.rouletteCard}>
                    <MicroLottie name="roulette" width={64} height={64} />
                    <Text style={[typography.cardTitle, styles.centeredText]}>
                      Choosing one calm starting point...
                    </Text>
                  </View>
                ) : null}

                {rouletteState.status === 'picked' ? (
                  <View style={styles.decisionCard}>
                    <View style={styles.decisionHeader}>
                      <Text style={styles.decisionEyebrow}>Picked for you</Text>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Close picked task card"
                        hitSlop={layout.hitSlop}
                        onPress={() => {
                          setRouletteState({ status: 'idle' });
                          setRouletteNote(null);
                        }}
                        style={({ pressed }) => [
                          styles.dismissSmallButton,
                          pressed ? styles.pressedOpacity : null,
                        ]}
                      >
                        <X size={17} color={colors.textCocoa} strokeWidth={1.85} />
                      </Pressable>
                    </View>

                    <Text style={typography.cardTitle}>
                      {rouletteState.task.title}
                    </Text>

                    <Text style={typography.caption}>
                      {rouletteState.task.bucket === 'top_3'
                        ? "From Today's Top 3"
                        : 'From Brain Dump'}{' '}
                      · {getEnergyShortLabel(rouletteState.task.energyLevel)} energy
                    </Text>

                    {rouletteNote ? (
                      <Text style={styles.calmNoteText}>{rouletteNote}</Text>
                    ) : null}

                    <View style={styles.decisionActionsRow}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Start 5 minutes now on ${rouletteState.task.title}`}
                        onPress={() => handleFocusTask(rouletteState.task, '5')}
                        style={({ pressed }) => [
                          styles.decisionPrimaryButton,
                          pressed ? styles.primaryButtonPressed : null,
                        ]}
                      >
                        <Text style={typography.button} maxFontSizeMultiplier={1.3}>
                          Start 5m now
                        </Text>
                      </Pressable>

                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Pick another task"
                        onPress={() => handleRunRoulette(rouletteState.task.id)}
                        style={({ pressed }) => [
                          styles.decisionSecondaryButton,
                          pressed ? styles.pressedOpacity : null,
                        ]}
                      >
                        <Text
                          style={styles.decisionSecondaryText}
                          maxFontSizeMultiplier={1.3}
                        >
                          Pick another
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                ) : null}
              </View>
            ) : null}

            {isLoading ? (
              <View style={styles.stateCard}>
                <ActivityIndicator size="small" color={colors.sageCta} />
                <Text style={[typography.body, styles.centeredText]}>
                  Checking your task list...
                </Text>
              </View>
            ) : null}

            {!isLoading && loadError ? (
              <View style={styles.stateCard}>
                <MascotStage mascotId={mascotId} mood="low_energy" size="sm" />
                <Text accessibilityRole="alert" style={styles.errorText}>
                  {loadError}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Retry loading tasks"
                  onPress={loadLocalTasks}
                  style={({ pressed }) => [
                    styles.retryButton,
                    pressed ? styles.pressedOpacity : null,
                  ]}
                >
                  <RotateCcw size={16} color={colors.textEspresso} strokeWidth={1.75} />
                  <Text style={styles.retryButtonText}>Try again</Text>
                </Pressable>
              </View>
            ) : null}

            {!isLoading && !loadError && allPendingTasks.length === 0 ? (
              <View style={styles.stateCard}>
                <MascotStage mascotId={mascotId} mood="idle" size="sm" />
                <Text style={[typography.screenTitle, styles.centeredText]}>
                  Your head is clear.
                </Text>
                <Text style={[styles.emptyCopy, styles.centeredText]}>
                  {doneTasks.length > 0
                    ? 'Every pending thought is cleared. Drop a new one above whenever something pops up.'
                    : 'Drop any stray task into Brain Dump above whenever you want it out of your head.'}
                </Text>
              </View>
            ) : null}

            {!isLoading && !loadError && allPendingTasks.length > 0 ? (
              <>
                <View style={styles.sectionBlock}>
                  <View style={styles.sectionHeaderRow}>
                    <Text style={typography.sectionTitle}>Today&apos;s Top 3</Text>
                    <Text style={typography.caption}>
                      {pendingTop3.length} of {TOP_3_CAP}
                    </Text>
                  </View>

                  {top3CapNotice ? (
                    <View accessibilityLiveRegion="polite" style={styles.warmBanner}>
                      <Text style={styles.warmBannerText}>{top3CapNotice}</Text>
                    </View>
                  ) : null}

                  {pendingTop3.length > 0 ? (
                    <View style={styles.taskList}>
                      {pendingTop3.map((task) => renderPendingTaskCard(task, true))}
                    </View>
                  ) : (
                    <View style={styles.softPlaceholderCard}>
                      <Text style={typography.caption}>
                        Tap Top 3 on any task below to hold up to three calm priorities for
                        today.
                      </Text>
                    </View>
                  )}
                </View>

                <View style={styles.sectionBlock}>
                  <View style={styles.sectionHeaderRow}>
                    <Text style={typography.sectionTitle}>Brain Dump</Text>
                    <Text style={typography.caption}>
                      {pendingBrainDump.length}{' '}
                      {pendingBrainDump.length === 1 ? 'item' : 'items'}
                    </Text>
                  </View>

                  {pendingBrainDump.length > 0 ? (
                    <View style={styles.taskList}>
                      {pendingBrainDump.map((task) => renderPendingTaskCard(task, false))}
                    </View>
                  ) : (
                    <View style={styles.softPlaceholderCard}>
                      <Text style={typography.caption}>
                        Nothing waiting in Brain Dump right now.
                      </Text>
                    </View>
                  )}
                </View>
              </>
            ) : null}

            {!isLoading && !loadError && doneTasks.length > 0 ? (
              <View style={styles.sectionBlock}>
                <View style={styles.sectionHeaderRow}>
                  <Text style={typography.sectionTitle}>Done</Text>
                  <Text style={typography.caption}>{doneTasks.length}</Text>
                </View>

                <View style={styles.taskList}>
                  {doneTasks.map((task) => (
                    <View key={task.id} style={styles.doneRow}>
                      <Pressable
                        accessibilityRole="checkbox"
                        accessibilityLabel={`Mark ${task.title} pending again`}
                        accessibilityState={{ checked: true }}
                        hitSlop={layout.hitSlop}
                        onPress={() => handleToggleDone(task)}
                        style={styles.checkTouchArea}
                      >
                        <View style={styles.checkCircleDone}>
                          <Check size={15} color={colors.textOnSage} strokeWidth={2.2} />
                        </View>
                      </Pressable>

                      <Text style={styles.doneTaskTitle}>{task.title}</Text>

                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Remove completed task ${task.title}`}
                        hitSlop={layout.hitSlop}
                        onPress={() => handleDeleteTask(task)}
                        style={({ pressed }) => [
                          styles.deleteIconButton,
                          pressed ? styles.pressedOpacity : null,
                        ]}
                      >
                        <Trash2 size={17} color={colors.textCocoa} strokeWidth={1.75} />
                      </Pressable>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal
        transparent
        animationType="fade"
        visible={templatesOpen}
        onRequestClose={() => setTemplatesOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            accessibilityLabel="Close task templates"
            onPress={() => setTemplatesOpen(false)}
            style={[StyleSheet.absoluteFill, styles.modalBackdrop]}
          />
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Task Templates</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close templates"
                hitSlop={layout.hitSlop}
                onPress={() => setTemplatesOpen(false)}
                style={styles.modalCloseButton}
              >
                <X size={19} color={colors.textEspresso} strokeWidth={1.85} />
              </Pressable>
            </View>

            <Text style={typography.caption}>
              Pick a ready-made starter with tiny steps already broken down.
            </Text>

            <View style={styles.targetSwitchRow}>
              {(
                [
                  { id: 'top_3', label: "Add to Today's Top 3" },
                  { id: 'brain_dump', label: 'Add to Brain Dump' },
                ] as const
              ).map((option) => {
                const selected = templateTarget === option.id;
                return (
                  <Pressable
                    key={option.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    onPress={() => {
                      triggerSelectionHaptic();
                      setTemplateTarget(option.id);
                    }}
                    style={({ pressed }) => [
                      styles.targetPill,
                      selected ? styles.targetPillActive : null,
                      pressed ? styles.pressedOpacity : null,
                    ]}
                  >
                    <Text
                      style={[
                        styles.targetPillText,
                        selected ? styles.targetPillTextActive : null,
                      ]}
                      maxFontSizeMultiplier={1.2}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.segmentRow}
            >
              {TASK_TEMPLATE_SEGMENTS.map((segment) => {
                const selected = activeSegment === segment;
                return (
                  <Pressable
                    key={segment}
                    accessibilityRole="tab"
                    accessibilityState={{ selected }}
                    onPress={() => {
                      triggerSelectionHaptic();
                      setActiveSegment(segment);
                      setTemplateNotice(null);
                    }}
                    style={({ pressed }) => [
                      styles.segmentPill,
                      selected ? styles.segmentPillActive : null,
                      pressed ? styles.pressedOpacity : null,
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentPillText,
                        selected ? styles.segmentPillTextActive : null,
                      ]}
                      maxFontSizeMultiplier={1.2}
                    >
                      {segment}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {templateNotice ? (
              <View accessibilityLiveRegion="polite" style={styles.warmBanner}>
                <Text style={styles.warmBannerText}>{templateNotice}</Text>
              </View>
            ) : null}

            <ScrollView
              style={styles.templateListScroll}
              contentContainerStyle={styles.templateListContent}
              showsVerticalScrollIndicator={false}
            >
              {TASK_TEMPLATES.filter((item) => item.segment === activeSegment).map(
                (template) => {
                  const locked = template.isPro && !isPro;
                  return (
                    <Pressable
                      key={template.id}
                      accessibilityRole="button"
                      accessibilityLabel={
                        locked
                          ? `${template.title}, Tadstep Pro template`
                          : `Add template ${template.title}`
                      }
                      disabled={templateBusy}
                      onPress={() => handleAddTemplate(template)}
                      style={({ pressed }) => [
                        styles.templateCard,
                        pressed ? styles.pressedOpacity : null,
                      ]}
                    >
                      <View style={styles.templateTopRow}>
                        <Text style={styles.templateTitle}>{template.title}</Text>
                        <View
                          style={[
                            styles.templateActionBadge,
                            locked ? styles.templateProBadge : styles.templateAddBadge,
                          ]}
                        >
                          {locked ? (
                            <Lock
                              size={12}
                              color={colors.textOnTerracotta}
                              strokeWidth={2}
                            />
                          ) : (
                            <Plus size={13} color={colors.textOnSage} strokeWidth={2.2} />
                          )}
                          <Text
                            style={
                              locked
                                ? styles.templateProBadgeText
                                : styles.templateAddBadgeText
                            }
                            maxFontSizeMultiplier={1.2}
                          >
                            {locked ? 'Pro' : 'Add'}
                          </Text>
                        </View>
                      </View>

                      <Text style={typography.caption}>
                        {template.estimatedMinutes}m window · {template.steps.length} tiny
                        steps
                      </Text>

                      <Text style={styles.templateFirstStep} numberOfLines={2}>
                        Step 1: {template.steps[0]?.label}
                      </Text>
                    </Pressable>
                  );
                }
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal
        transparent
        animationType="fade"
        visible={routinesOpen}
        onRequestClose={() => setRoutinesOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            accessibilityLabel="Close guided routines"
            onPress={() => setRoutinesOpen(false)}
            style={[StyleSheet.absoluteFill, styles.modalBackdrop]}
          />
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Guided Routines</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close guided routines"
                hitSlop={layout.hitSlop}
                onPress={() => setRoutinesOpen(false)}
                style={styles.modalCloseButton}
              >
                <X size={19} color={colors.textEspresso} strokeWidth={1.85} />
              </Pressable>
            </View>

            <Text style={typography.caption}>
              Step-by-step playlists with live projected finish times.
            </Text>

            {routineNotice ? (
              <View accessibilityLiveRegion="polite" style={styles.warmBanner}>
                <Text style={styles.warmBannerText}>{routineNotice}</Text>
              </View>
            ) : null}

            <ScrollView
              style={styles.templateListScroll}
              showsVerticalScrollIndicator={false}
              overScrollMode="never"
              contentContainerStyle={styles.templateListContent}
            >
              {ROUTINE_PLAYLISTS.map((routine) => {
                const locked = routine.isPro && !isPro;
                const summary = getRoutineSummary(
                  routine,
                  routineCustomizations[routine.id]
                );

                return (
                  <Pressable
                    key={routine.id}
                    accessibilityRole="button"
                    accessibilityLabel={
                      locked
                        ? `${routine.title}, Tadstep Pro routine`
                        : `Start ${routine.title} routine`
                    }
                    disabled={routineBusy}
                    onPress={() => {
                      void handleOpenRoutineFromTasks(routine);
                    }}
                    style={({ pressed }) => [
                      styles.templateCard,
                      pressed ? styles.pressedOpacity : null,
                    ]}
                  >
                    <View style={styles.templateTopRow}>
                      <Text style={styles.templateTitle}>{routine.title}</Text>
                      <View
                        style={[
                          styles.templateActionBadge,
                          locked ? styles.templateProBadge : styles.templateAddBadge,
                        ]}
                      >
                        {locked ? (
                          <Lock
                            size={12}
                            color={colors.textOnTerracotta}
                            strokeWidth={2}
                          />
                        ) : (
                          <Play size={12} color={colors.textOnSage} strokeWidth={2.2} />
                        )}
                        <Text
                          style={
                            locked
                              ? styles.templateProBadgeText
                              : styles.templateAddBadgeText
                          }
                          maxFontSizeMultiplier={1.2}
                        >
                          {locked ? 'Pro' : 'Start'}
                        </Text>
                      </View>
                    </View>

                    <Text style={typography.caption}>
                      {summary.stepCount} steps · {summary.totalMinutes}m total
                    </Text>

                    <Text style={styles.templateFirstStep} numberOfLines={2}>
                      {routine.subtitle}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <VoiceBrainDumpModal
        visible={voiceModalOpen}
        isTopThreeFull={pendingTop3.length >= TOP_3_CAP}
        onClose={() => setVoiceModalOpen(false)}
        onFallbackToTyping={handleVoiceFallbackToTyping}
        onSaveTask={handleSaveVoiceTask}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  flex: {
    flex: 1,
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
  topBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  templatesPill: {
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
  templatesPillText: {
    ...typography.caption,
    fontSize: 13,
    color: colors.textEspresso,
  },
  capPill: {
    minHeight: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    justifyContent: 'center',
  },
  capPillText: {
    ...typography.caption,
    color: colors.textEspresso,
    fontVariant: ['tabular-nums'],
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
  },
  contentColumn: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    gap: spacing.lg,
  },
  acornRewardBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.mascotStage,
    borderColor: colors.sageAccent,
    borderWidth: 1.5,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.base,
  },
  acornRewardPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.terracotta,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  acornRewardText: {
    ...typography.caption,
    fontSize: 14,
    color: colors.textOnTerracotta,
  },
  captureCard: {
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.composer,
    borderCurve: 'continuous',
    padding: spacing.gutter,
    gap: spacing.md,
    boxShadow: shadows.elevated,
  },
  captureInputShell: {
    minHeight: 54,
    backgroundColor: colors.canvas,
    borderColor: colors.borderLinen,
    borderWidth: 1.5,
    borderRadius: radii.input,
    borderCurve: 'continuous',
    paddingLeft: spacing.base,
    paddingRight: 6,
    paddingVertical: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  captureInputFocused: {
    backgroundColor: colors.surfacePaper,
    borderColor: colors.sageCta,
  },
  captureInput: {
    ...typography.body,
    flex: 1,
    paddingVertical: spacing.sm,
    color: colors.textEspresso,
  },
  micIconButton: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPillButton: {
    minHeight: 44,
    paddingHorizontal: spacing.base,
    borderRadius: radii.pill,
    backgroundColor: colors.sageCta,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  addPillText: {
    ...typography.button,
    fontSize: 15,
    color: colors.textOnSage,
  },
  captureEnergyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  energyChipGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  energySelectPill: {
    minHeight: 44,
    minWidth: 60,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  energySelectPillActive: {
    backgroundColor: colors.sageCta,
    borderColor: colors.sageCta,
  },
  energySelectText: {
    ...typography.caption,
    fontSize: 13,
    color: colors.textEspresso,
  },
  energySelectTextActive: {
    color: colors.textOnSage,
  },
  calmNoteText: {
    ...typography.caption,
    color: colors.textCocoa,
  },
  warmBanner: {
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.input,
    borderCurve: 'continuous',
    padding: spacing.base,
  },
  warmBannerText: {
    ...typography.caption,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textEspresso,
  },
  rouletteSection: {
    gap: spacing.md,
  },
  rouletteButton: {
    minHeight: 50,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.sageAccent,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  rouletteButtonText: {
    ...typography.button,
    color: colors.textEspresso,
  },
  rouletteCard: {
    backgroundColor: colors.mascotStage,
    borderColor: colors.sageAccent,
    borderWidth: 1.5,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm,
  },
  decisionCard: {
    backgroundColor: colors.mascotStage,
    borderColor: colors.sageAccent,
    borderWidth: 1.5,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    padding: spacing.gutter,
    gap: spacing.sm,
  },
  decisionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  decisionEyebrow: {
    ...typography.caption,
    fontSize: 14,
    color: colors.sageCta,
  },
  dismissSmallButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    marginRight: -12,
    marginVertical: -10,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  decisionActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  decisionPrimaryButton: {
    flex: 1,
    minWidth: 148,
    minHeight: layout.minTouchTarget,
    borderRadius: radii.pill,
    backgroundColor: colors.sageCta,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.base,
  },
  decisionSecondaryButton: {
    minHeight: layout.minTouchTarget,
    borderRadius: radii.pill,
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.base,
  },
  decisionSecondaryText: {
    ...typography.button,
    fontSize: 15,
    color: colors.textEspresso,
  },
  stateCard: {
    backgroundColor: colors.mascotStage,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.sheet,
    borderCurve: 'continuous',
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.md,
  },
  centeredText: {
    textAlign: 'center',
  },
  emptyCopy: {
    ...typography.body,
    color: colors.textCocoa,
  },
  errorText: {
    ...typography.body,
    color: colors.errorClay,
    textAlign: 'center',
  },
  retryButton: {
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.pill,
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  retryButtonText: {
    ...typography.button,
    color: colors.textEspresso,
  },
  sectionBlock: {
    gap: spacing.sm + 2,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xs,
  },
  softPlaceholderCard: {
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.input,
    borderCurve: 'continuous',
    padding: spacing.base,
  },
  taskList: {
    gap: spacing.md,
  },
  taskCard: {
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.input,
    borderCurve: 'continuous',
    padding: spacing.base,
    gap: spacing.md,
  },
  taskCardTop3: {
    backgroundColor: colors.mascotStage,
    borderColor: colors.sageAccent,
    borderWidth: 1.5,
  },
  taskCardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  checkTouchArea: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    marginLeft: -10,
    marginTop: -10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircle: {
    width: 26,
    height: 26,
    borderRadius: radii.pill,
    borderColor: colors.sageAccent,
    borderWidth: 1.5,
    backgroundColor: colors.canvas,
  },
  checkCircleDone: {
    width: 26,
    height: 26,
    borderRadius: radii.pill,
    borderColor: colors.sageCta,
    borderWidth: 1.5,
    backgroundColor: colors.sageCta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskTitleCol: {
    flex: 1,
    minWidth: 0,
    gap: spacing.xs + 2,
  },
  taskTitle: {
    ...typography.body,
    color: colors.textEspresso,
  },
  energyMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  energyTag: {
    backgroundColor: colors.canvas,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
  },
  energyTagText: {
    ...typography.caption,
    fontSize: 12,
    color: colors.textCocoa,
  },
  deleteIconButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    marginRight: -10,
    marginTop: -10,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  focusActionPill: {
    minHeight: 44,
    paddingHorizontal: spacing.base,
    borderRadius: radii.pill,
    backgroundColor: colors.sageCta,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  focusActionText: {
    ...typography.caption,
    fontSize: 14,
    color: colors.textOnSage,
  },
  secondaryActionPill: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  bucketActionPill: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.canvas,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  secondaryActionText: {
    ...typography.caption,
    fontSize: 14,
    color: colors.textEspresso,
  },
  doneRow: {
    minHeight: 56,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.input,
    borderCurve: 'continuous',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  doneTaskTitle: {
    ...typography.body,
    flex: 1,
    color: colors.textCocoa,
    textDecorationLine: 'line-through',
  },
  primaryButtonPressed: {
    backgroundColor: colors.sageCtaPressed,
  },
  pressedOpacity: {
    opacity: 0.8,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: layout.screenGutter,
  },
  modalBackdrop: {
    backgroundColor: 'rgba(46, 38, 32, 0.40)',
  },
  modalSheet: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    maxHeight: '86%',
    flexShrink: 1,
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.sheet,
    borderCurve: 'continuous',
    padding: spacing.lg,
    gap: spacing.md,
    boxShadow: shadows.elevated,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    ...typography.sectionTitle,
    fontSize: 20,
    lineHeight: 26,
  },
  modalCloseButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    marginRight: -12,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  targetSwitchRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  targetPill: {
    flex: 1,
    minHeight: 44,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  targetPillActive: {
    backgroundColor: colors.sageCta,
    borderColor: colors.sageCta,
  },
  targetPillText: {
    ...typography.caption,
    fontSize: 13,
    color: colors.textEspresso,
  },
  targetPillTextActive: {
    color: colors.textOnSage,
  },
  segmentRow: {
    gap: spacing.sm,
    paddingVertical: 2,
  },
  segmentPill: {
    minHeight: 44,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    paddingHorizontal: spacing.base,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentPillActive: {
    backgroundColor: colors.sageCta,
    borderColor: colors.sageCta,
  },
  segmentPillText: {
    ...typography.caption,
    fontSize: 13,
    color: colors.textEspresso,
  },
  segmentPillTextActive: {
    color: colors.textOnSage,
  },
  templateListScroll: {
    flexShrink: 1,
  },
  templateListContent: {
    gap: spacing.sm + 2,
    paddingBottom: spacing.sm,
  },
  templateCard: {
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.input,
    borderCurve: 'continuous',
    padding: spacing.base,
    gap: spacing.xs + 2,
  },
  templateTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  templateTitle: {
    ...typography.sectionTitle,
    fontSize: 16,
    lineHeight: 22,
    flex: 1,
    color: colors.textEspresso,
  },
  templateActionBadge: {
    minHeight: 30,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  templateAddBadge: {
    backgroundColor: colors.sageCta,
  },
  templateProBadge: {
    backgroundColor: colors.terracotta,
  },
  templateAddBadgeText: {
    ...typography.caption,
    fontSize: 12,
    color: colors.textOnSage,
  },
  templateProBadgeText: {
    ...typography.caption,
    fontSize: 12,
    color: colors.textOnTerracotta,
  },
  templateFirstStep: {
    ...typography.caption,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textCocoa,
  },
});
