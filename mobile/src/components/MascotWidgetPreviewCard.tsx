import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { useState } from 'react';
import {
  Image,
  type ImageSourcePropType,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  resolveDeskBuddyWidgetCopy,
  type WidgetMascotMood,
} from '@/services/widgetSync';
import type { MascotId } from '@/store/useCompanionStore';
import { colors, layout, radii, spacing, typography } from '@/theme/tokens';
import { triggerSelectionHaptic } from '@/utils/haptics';

const WIDGET_IMAGES: Record<MascotId, Record<WidgetMascotMood, ImageSourcePropType>> = {
  squirrel: {
    ready: require('../../assets/images/widgets/hazel-ready.png') as ImageSourcePropType,
    celebrating:
      require('../../assets/images/widgets/hazel-celebrating.png') as ImageSourcePropType,
    missed: require('../../assets/images/widgets/hazel-missed.png') as ImageSourcePropType,
  },
  capybara: {
    ready: require('../../assets/images/widgets/bara-ready.png') as ImageSourcePropType,
    celebrating:
      require('../../assets/images/widgets/bara-celebrating.png') as ImageSourcePropType,
    missed: require('../../assets/images/widgets/bara-missed.png') as ImageSourcePropType,
  },
};

const IOS_STEPS: readonly string[] = [
  'Touch and hold any empty spot on your iPhone Home Screen until the apps jiggle.',
  'Tap Edit in the top-left corner, then choose Add Widget.',
  'Search for Tadstep, pick your favorite size, and tap Add Widget.',
];

const ANDROID_STEPS: readonly string[] = [
  'Touch and hold an empty space on your Android Home Screen.',
  'Tap Widgets from the menu that appears at the bottom.',
  'Find Tadstep, press and hold the companion card, and drag it onto your Home Screen.',
];

export interface MascotWidgetPreviewCardProps {
  mascotId: MascotId;
  mascotName: string;
  mood?: WidgetMascotMood;
  defaultExpanded?: boolean;
}

export function MascotWidgetPreviewCard({
  mascotId,
  mascotName,
  mood = 'ready',
  defaultExpanded = false,
}: MascotWidgetPreviewCardProps) {
  const [guideOpen, setGuideOpen] = useState(defaultExpanded);

  const steps = Platform.OS === 'ios' ? IOS_STEPS : ANDROID_STEPS;
  const platformLabel = Platform.OS === 'ios' ? 'iPhone' : 'Android';
  const safeName = mascotName.trim() || (mascotId === 'squirrel' ? 'Hazel' : 'Bara');
  const widgetCopy = resolveDeskBuddyWidgetCopy(mascotId, safeName, mood);

  return (
    <View style={styles.card}>
      <View style={styles.headerBlock}>
        <Text style={typography.sectionTitle}>Home Screen Desk Buddy</Text>
        <Text style={styles.bodyText}>
          Keep {safeName} visible right on your {platformLabel} Home Screen for a 1-tap start
          whenever focus feels far away.
        </Text>
      </View>

      <View style={styles.previewFrame}>
        <View style={styles.previewStage}>
          <Image
            source={WIDGET_IMAGES[mascotId][mood]}
            resizeMode="contain"
            accessibilityRole="image"
            accessibilityLabel={`Preview of ${safeName} Home Screen widget`}
            style={styles.previewImage}
          />
        </View>
        <View style={styles.previewCopyColumn}>
          <Text style={styles.previewCaptionTitle} numberOfLines={2}>
            {widgetCopy.headline}
          </Text>
          <Text style={styles.previewCaptionBody} numberOfLines={2}>
            {widgetCopy.subcopy}
          </Text>
          <View style={styles.previewCtaPill}>
            <Text style={styles.previewCtaText} maxFontSizeMultiplier={1.2}>
              {widgetCopy.ctaLabel}
            </Text>
          </View>
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="How to add widget"
        accessibilityState={{ expanded: guideOpen }}
        onPress={() => {
          triggerSelectionHaptic();
          setGuideOpen((prev) => !prev);
        }}
        style={({ pressed }) => [
          styles.guideToggle,
          pressed ? styles.pressedOpacity : null,
        ]}
      >
        <Text style={styles.guideToggleText} maxFontSizeMultiplier={1.25}>
          How to add widget ({platformLabel})
        </Text>
        {guideOpen ? (
          <ChevronUp size={18} color={colors.sageCta} strokeWidth={1.9} />
        ) : (
          <ChevronDown size={18} color={colors.sageCta} strokeWidth={1.9} />
        )}
      </Pressable>

      {guideOpen ? (
        <View style={styles.stepsList}>
          {steps.map((step, index) => (
            <View key={step} style={styles.stepRow}>
              <View style={styles.stepBadge}>
                <Text style={styles.stepBadgeText}>{index + 1}</Text>
              </View>
              <Text style={styles.stepText}>{step}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surfaceSand,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.card,
    borderCurve: 'continuous',
    padding: spacing.gutter,
    gap: spacing.md,
  },
  headerBlock: {
    gap: spacing.xs,
  },
  bodyText: {
    ...typography.body,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textCocoa,
  },
  previewFrame: {
    backgroundColor: colors.canvas,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    borderRadius: radii.input,
    borderCurve: 'continuous',
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  previewStage: {
    width: 92,
    height: 92,
    borderRadius: 18,
    borderCurve: 'continuous',
    backgroundColor: colors.mascotStage,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewImage: {
    width: 82,
    height: 82,
  },
  previewCopyColumn: {
    flex: 1,
    gap: 4,
    alignItems: 'flex-start',
  },
  previewCaptionTitle: {
    ...typography.cardTitle,
    fontSize: 15,
    lineHeight: 20,
    color: colors.textEspresso,
  },
  previewCaptionBody: {
    ...typography.caption,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textCocoa,
  },
  previewCtaPill: {
    marginTop: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.sageCta,
  },
  previewCtaText: {
    ...typography.caption,
    fontSize: 12,
    color: colors.textOnSage,
  },
  guideToggle: {
    minHeight: layout.minTouchTarget,
    borderRadius: radii.pill,
    backgroundColor: colors.surfacePaper,
    borderColor: colors.borderLinen,
    borderWidth: 1,
    paddingHorizontal: spacing.base,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  guideToggleText: {
    ...typography.button,
    fontSize: 14,
    color: colors.sageCta,
  },
  pressedOpacity: {
    opacity: 0.78,
  },
  stepsList: {
    gap: spacing.sm + 2,
    paddingTop: spacing.xs,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm + 2,
  },
  stepBadge: {
    width: 24,
    height: 24,
    borderRadius: radii.pill,
    backgroundColor: colors.sageCta,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepBadgeText: {
    ...typography.caption,
    fontSize: 12,
    color: colors.textOnSage,
  },
  stepText: {
    ...typography.body,
    fontSize: 14,
    lineHeight: 20,
    flex: 1,
    color: colors.textEspresso,
  },
});
