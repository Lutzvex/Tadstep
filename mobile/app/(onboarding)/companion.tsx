import { router } from 'expo-router';
import { Check, ChevronLeft } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { MascotStage, type MascotMood } from '@/components/MascotStage';
import { syncDeskBuddyWidget } from '@/services/widgetSync';
import {
  DEFAULT_MASCOT_NAMES,
  type MascotId,
  useCompanionStore,
} from '@/store/useCompanionStore';
import { colors, layout, radii, shadows, spacing, typography } from '@/theme/tokens';
import { triggerLightHaptic, triggerSelectionHaptic } from '@/utils/haptics';
import { useEffectiveReducedMotion } from '@/utils/motion';

type CompanionStep = 0 | 1;

interface MascotCardOption {
  id: MascotId;
  title: string;
  tagline: string;
}

const MASCOT_OPTIONS: readonly MascotCardOption[] = [
  {
    id: 'squirrel',
    title: 'Focused Squirrel',
    tagline: 'Playful desk buddy who collects acorns beside you.',
  },
  {
    id: 'capybara',
    title: 'Chill Capybara',
    tagline: 'Unbothered calm energy sipping tea while you start.',
  },
];

const NAME_SUGGESTIONS: Record<MascotId, readonly string[]> = {
  squirrel: ['Hazel', 'Pip', 'Clover'],
  capybara: ['Bara', 'Mochi', 'Yuzu'],
};

const KNOWN_DEFAULT_NAMES = ['Hazel', 'Jack', 'Bara', 'Pip', 'Mochi'];

export default function CompanionOnboardingScreen() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reducedMotion = useEffectiveReducedMotion();

  const mascotId = useCompanionStore((state) => state.mascotId);
  const storedName = useCompanionStore((state) => state.mascotName);
  const setMascot = useCompanionStore((state) => state.setMascot);
  const setMascotName = useCompanionStore((state) => state.setMascotName);

  const [step, setStep] = useState<CompanionStep>(0);
  const [nameInput, setNameInput] = useState(() => {
    const trimmed = storedName.trim();
    if (!trimmed || KNOWN_DEFAULT_NAMES.includes(trimmed)) {
      return DEFAULT_MASCOT_NAMES[mascotId];
    }
    return trimmed;
  });
  const [hasTypedCustomName, setHasTypedCustomName] = useState(false);
  const [nameFocused, setNameFocused] = useState(false);
  const [validationMessage, setValidationMessage] = useState<string | null>(null);
  const [pettedCardId, setPettedCardId] = useState<MascotId | null>(null);
  const [nameStepMood, setNameStepMood] = useState<MascotMood>('idle');

  const horizontalPadding =
    width >= layout.tabletBreakpoint ? layout.tabletGutter : layout.screenGutter;
  const isCompactPhone = width < 360;

  useEffect(() => {
    if (!pettedCardId || !reducedMotion) return;
    const timeout = setTimeout(() => setPettedCardId(null), 1400);
    return () => clearTimeout(timeout);
  }, [pettedCardId, reducedMotion]);

  useEffect(() => {
    if (nameStepMood !== 'petted' || !reducedMotion) return;
    const timeout = setTimeout(() => setNameStepMood('idle'), 1400);
    return () => clearTimeout(timeout);
  }, [nameStepMood, reducedMotion]);

  const handleSelectMascot = (nextId: MascotId) => {
    triggerSelectionHaptic();
    const nextName =
      hasTypedCustomName && nameInput.trim().length > 0
        ? nameInput.trim()
        : DEFAULT_MASCOT_NAMES[nextId];
    setMascot(nextId, nextName);
    setNameInput(nextName);
    setPettedCardId(nextId);
    setValidationMessage(null);
    void syncDeskBuddyWidget();
  };

  const handleSelectSuggestion = (suggested: string) => {
    triggerSelectionHaptic();
    setHasTypedCustomName(false);
    setNameInput(suggested);
    setMascotName(suggested);
    setNameStepMood('petted');
    setValidationMessage(null);
    void syncDeskBuddyWidget();
  };

  const handleBack = () => {
    triggerSelectionHaptic();
    setValidationMessage(null);
    if (step === 1) {
      setStep(0);
      return;
    }
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/(onboarding)');
  };

  const handleContinue = () => {
    setValidationMessage(null);

    if (step === 0) {
      triggerSelectionHaptic();
      const confirmedName = nameInput.trim() || DEFAULT_MASCOT_NAMES[mascotId];
      setMascot(mascotId, confirmedName);
      setNameInput(confirmedName);
      setNameStepMood('petted');
      setStep(1);
      void syncDeskBuddyWidget();
      return;
    }

    const trimmed = nameInput.trim();
    if (!trimmed) {
      setValidationMessage('Pick a quick name below or type any nickname.');
      return;
    }

    triggerSelectionHaptic();
    setMascotName(trimmed);
    void syncDeskBuddyWidget();
    router.push('/(onboarding)/quiz');
  };

  const displayName = nameInput.trim() || DEFAULT_MASCOT_NAMES[mascotId];
  const ctaLabel = step === 0 ? `Meet ${displayName}` : 'Continue';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={[styles.topBar, { paddingHorizontal: horizontalPadding }]}>
          <View style={styles.topBarInner}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                step === 0 ? 'Back to Welcome' : 'Back to coworker picker'
              }
              hitSlop={layout.hitSlop}
              onPress={handleBack}
              style={({ pressed }) => [
                styles.backButton,
                pressed ? styles.backButtonPressed : null,
              ]}
            >
              <ChevronLeft size={22} color={colors.textEspresso} strokeWidth={1.75} />
            </Pressable>

            <View
              accessible
              accessibilityLabel={`Step ${step + 1} of 2`}
              style={styles.progressRow}
            >
              {[0, 1].map((index) => (
                <View
                  key={index}
                  style={[
                    styles.progressDot,
                    index === step
                      ? styles.progressDotActive
                      : index < step
                        ? styles.progressDotDone
                        : null,
                  ]}
                />
              ))}
            </View>

            <Text style={styles.stepCounter}>{step + 1} of 2</Text>
          </View>
        </View>

        <ScrollView
          style={styles.flex}
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          overScrollMode="never"
          contentContainerStyle={[
            styles.scrollContent,
            { paddingHorizontal: horizontalPadding },
          ]}
        >
          <View style={styles.contentColumn}>
            {step === 0 ? (
              <View style={styles.stepSection}>
                <View style={styles.headerBlock}>
                  <Text style={typography.display}>Pick your desk coworker</Text>
                  <Text style={styles.subtitle}>
                    Zero camera, zero small talk. Just quiet company while you get moving.
                  </Text>
                </View>

                <View
                  style={[
                    styles.mascotGrid,
                    isCompactPhone ? styles.mascotGridStacked : null,
                  ]}
                >
                  {MASCOT_OPTIONS.map((option) => {
                    const isSelected = mascotId === option.id;
                    return (
                      <Pressable
                        key={option.id}
                        accessibilityRole="radio"
                        accessibilityLabel={option.title}
                        accessibilityState={{ checked: isSelected }}
                        onPress={() => handleSelectMascot(option.id)}
                        style={({ pressed }) => [
                          styles.mascotCard,
                          isSelected ? styles.mascotCardSelected : null,
                          pressed ? styles.cardPressed : null,
                        ]}
                      >
                        <MascotStage
                          mascotId={option.id}
                          mood={pettedCardId === option.id ? 'petted' : 'idle'}
                          size="sm"
                          onMoodAnimationComplete={() => {
                            if (pettedCardId === option.id) {
                              setPettedCardId(null);
                            }
                          }}
                        />

                        <View style={styles.mascotCardCopy}>
                          <Text style={styles.mascotCardTitle}>{option.title}</Text>
                          <Text style={styles.mascotCardTagline}>{option.tagline}</Text>
                        </View>

                        <View
                          style={[
                            styles.selectedChip,
                            isSelected ? styles.selectedChipActive : null,
                          ]}
                        >
                          {isSelected ? (
                            <Check size={14} color={colors.textOnSage} strokeWidth={2.25} />
                          ) : null}
                          <Text
                            style={[
                              styles.selectedChipText,
                              isSelected ? styles.selectedChipTextActive : null,
                            ]}
                            maxFontSizeMultiplier={1.25}
                          >
                            {isSelected ? 'Picked' : 'Choose'}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null}

            {step === 1 ? (
              <View style={styles.stepSection}>
                <View style={styles.centeredMascot}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Pet ${displayName}`}
                    onPress={() => {
                      triggerLightHaptic();
                      setNameStepMood('petted');
                    }}
                    style={({ pressed }) => [pressed ? styles.cardPressed : null]}
                  >
                    <MascotStage
                      mascotId={mascotId}
                      mood={nameStepMood}
                      size="md"
                      onMoodAnimationComplete={() => setNameStepMood('idle')}
                    />
                  </Pressable>
                </View>

                <View style={styles.headerBlock}>
                  <Text style={typography.display}>Name your coworker</Text>
                  <Text style={styles.subtitle}>
                    Keep the default or pick any cozy nickname. You can change it later.
                  </Text>
                </View>

                <View style={styles.nameComposerCard}>
                  <View style={styles.fieldBlock}>
                    <Text style={styles.fieldLabel}>Coworker name</Text>
                    <TextInput
                      accessibilityLabel="Coworker name"
                      value={nameInput}
                      onChangeText={(text) => {
                        setNameInput(text);
                        setHasTypedCustomName(text.trim().length > 0);
                        if (validationMessage) setValidationMessage(null);
                      }}
                      onFocus={() => setNameFocused(true)}
                      onBlur={() => setNameFocused(false)}
                      onSubmitEditing={handleContinue}
                      placeholder={DEFAULT_MASCOT_NAMES[mascotId]}
                      placeholderTextColor={colors.textCocoa}
                      maxLength={24}
                      returnKeyType="done"
                      autoCapitalize="words"
                      autoCorrect={false}
                      style={[
                        styles.nameInput,
                        nameFocused ? styles.nameInputFocused : null,
                      ]}
                    />
                  </View>

                  <View style={styles.suggestionRow}>
                    {NAME_SUGGESTIONS[mascotId].map((suggestion) => {
                      const isPicked =
                        nameInput.trim().toLowerCase() === suggestion.toLowerCase();
                      return (
                        <Pressable
                          key={suggestion}
                          accessibilityRole="button"
                          accessibilityLabel={`Use name ${suggestion}`}
                          accessibilityState={{ selected: isPicked }}
                          onPress={() => handleSelectSuggestion(suggestion)}
                          style={({ pressed }) => [
                            styles.suggestionPill,
                            isPicked ? styles.suggestionPillActive : null,
                            pressed ? styles.pillPressed : null,
                          ]}
                        >
                          <Text
                            style={[
                              styles.suggestionText,
                              isPicked ? styles.suggestionTextActive : null,
                            ]}
                            maxFontSizeMultiplier={1.3}
                          >
                            {suggestion}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              </View>
            ) : null}

            {validationMessage ? (
              <View accessibilityLiveRegion="polite" style={styles.warmNotice}>
                <Text style={styles.warmNoticeText}>{validationMessage}</Text>
              </View>
            ) : null}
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
              accessibilityLabel={ctaLabel}
              onPress={handleContinue}
              style={({ pressed }) => [
                styles.primaryButton,
                pressed ? styles.primaryButtonPressed : null,
              ]}
            >
              <Text style={typography.button} maxFontSizeMultiplier={1.2}>
                {ctaLabel}
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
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
    paddingBottom: spacing.sm,
    alignItems: 'center',
  },
  topBarInner: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: layout.minTouchTarget,
  },
  backButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.pill,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceSand,
  },
  backButtonPressed: {
    opacity: 0.75,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  progressDot: {
    width: 10,
    height: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.borderLinen,
  },
  progressDotDone: {
    backgroundColor: colors.sageAccent,
  },
  progressDotActive: {
    width: 26,
    backgroundColor: colors.sageCta,
  },
  stepCounter: {
    ...typography.caption,
    minWidth: layout.minTouchTarget,
    textAlign: 'right',
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingTop: spacing.base,
    paddingBottom: spacing.lg,
  },
  contentColumn: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    gap: spacing.lg,
  },
  stepSection: {
    gap: spacing.lg,
  },
  headerBlock: {
    gap: spacing.sm,
  },
  subtitle: {
    ...typography.body,
    color: colors.textCocoa,
  },
  mascotGrid: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  mascotGridStacked: {
    flexDirection: 'column',
  },
  mascotCard: {
    flex: 1,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    padding: spacing.base,
    alignItems: 'center',
    gap: spacing.md,
  },
  mascotCardSelected: {
    backgroundColor: colors.surfacePaper,
    borderColor: colors.sageCta,
    borderWidth: 2,
    borderRadius: radii.composer,
    boxShadow: shadows.elevated,
  },
  cardPressed: {
    opacity: 0.9,
  },
  mascotCardCopy: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  mascotCardTitle: {
    ...typography.sectionTitle,
    fontSize: 17,
    lineHeight: 22,
    textAlign: 'center',
  },
  mascotCardTagline: {
    ...typography.caption,
    textAlign: 'center',
  },
  selectedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minHeight: 32,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.canvas,
    borderColor: colors.borderLinen,
    borderWidth: 1,
  },
  selectedChipActive: {
    backgroundColor: colors.sageCta,
    borderColor: colors.sageCta,
  },
  selectedChipText: {
    ...typography.caption,
    color: colors.textEspresso,
  },
  selectedChipTextActive: {
    color: colors.textOnSage,
  },
  centeredMascot: {
    alignItems: 'center',
  },
  nameComposerCard: {
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.composer,
    borderCurve: 'continuous',
    padding: spacing.gutter,
    gap: spacing.base,
    boxShadow: shadows.elevated,
  },
  fieldBlock: {
    gap: spacing.sm,
  },
  fieldLabel: {
    ...typography.caption,
    color: colors.textEspresso,
  },
  nameInput: {
    ...typography.body,
    minHeight: 54,
    backgroundColor: colors.canvas,
    borderColor: colors.borderLinen,
    borderWidth: 1.5,
    borderRadius: radii.input,
    borderCurve: 'continuous',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    color: colors.textEspresso,
  },
  nameInputFocused: {
    backgroundColor: colors.surfacePaper,
    borderColor: colors.sageCta,
  },
  suggestionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm + 2,
  },
  suggestionPill: {
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.gutter,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  suggestionPillActive: {
    backgroundColor: colors.sageCta,
    borderColor: colors.sageCta,
  },
  pillPressed: {
    opacity: 0.85,
  },
  suggestionText: {
    ...typography.button,
    fontSize: 15,
    color: colors.textEspresso,
  },
  suggestionTextActive: {
    color: colors.textOnSage,
  },
  warmNotice: {
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.input,
    borderCurve: 'continuous',
    padding: spacing.base,
  },
  warmNoticeText: {
    ...typography.caption,
    fontSize: 14,
    color: colors.textEspresso,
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
