import { HStack, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  aspectRatio,
  background,
  containerBackground,
  cornerRadius,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  multilineTextAlignment,
  padding,
  resizable,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import {
  DEFAULT_DESK_BUDDY_WIDGET_PROPS,
  type DeskBuddyWidgetProps,
} from './TadstepDeskBuddyWidget.types';

function TadstepDeskBuddyWidget(
  props: DeskBuddyWidgetProps,
  environment: WidgetEnvironment
) {
  'widget';
  const safeName =
    props.mascotName && props.mascotName.length > 0
      ? props.mascotName
      : props.mascotId === 'capybara'
        ? 'Bara'
        : 'Hazel';
  const headline = props.headline || `${safeName} is at your desk`;
  const subcopy = props.subcopy || 'Ready for 5 quiet minutes?';
  const ctaLabel = props.ctaLabel || 'Start 5 min';
  const deepLink = props.deepLinkUrl || 'tadstep://session?minutes=5';
  const imagePath = props.imagePath || '';
  const isMedium = environment.widgetFamily === 'systemMedium';

  if (isMedium) {
    return (
      <HStack
        alignment="center"
        spacing={12}
        modifiers={[
          containerBackground('#FAF6F0', 'widget'),
          widgetURL(deepLink),
        ]}
      >
        <VStack
          alignment="center"
          modifiers={[
            frame({ width: 96, height: 96 }),
            background('#F9F5EA'),
            cornerRadius(18),
          ]}
        >
          {imagePath.length > 0 ? (
            <Image
              uiImage={imagePath}
              modifiers={[
                resizable(),
                aspectRatio({ contentMode: 'fit' }),
                frame({ width: 88, height: 88 }),
              ]}
            />
          ) : (
            <VStack
              alignment="center"
              spacing={2}
              modifiers={[
                frame({ width: 88, height: 88 }),
                background('#F3ECE1'),
                cornerRadius(16),
              ]}
            >
              <Text
                modifiers={[
                  font({ size: 15, weight: 'semibold' }),
                  foregroundStyle('#2E2620'),
                  lineLimit(1),
                ]}
              >
                {safeName}
              </Text>
              <Text
                modifiers={[
                  font({ size: 11, weight: 'medium' }),
                  foregroundStyle('#6B5E54'),
                  lineLimit(1),
                ]}
              >
                Tadstep
              </Text>
            </VStack>
          )}
        </VStack>

        <VStack alignment="leading" spacing={5}>
          <Text
            modifiers={[
              font({ size: 15, weight: 'semibold' }),
              foregroundStyle('#2E2620'),
              lineLimit(2),
            ]}
          >
            {headline}
          </Text>
          <Text
            modifiers={[
              font({ size: 12, weight: 'regular' }),
              foregroundStyle('#6B5E54'),
              lineLimit(2),
            ]}
          >
            {subcopy}
          </Text>
          <Spacer minLength={2} />
          <Text
            modifiers={[
              font({ size: 12, weight: 'semibold' }),
              foregroundStyle('#FFFFFF'),
              padding({ horizontal: 12, vertical: 6 }),
              background('#4B6E56'),
              cornerRadius(14),
              lineLimit(1),
            ]}
          >
            {ctaLabel}
          </Text>
        </VStack>
      </HStack>
    );
  }

  return (
    <VStack
      alignment="center"
      spacing={5}
      modifiers={[
        containerBackground('#FAF6F0', 'widget'),
        widgetURL(deepLink),
      ]}
    >
      {imagePath.length > 0 ? (
        <Image
          uiImage={imagePath}
          modifiers={[
            resizable(),
            aspectRatio({ contentMode: 'fit' }),
            frame({ width: 64, height: 64 }),
          ]}
        />
      ) : (
        <VStack
          alignment="center"
          modifiers={[
            frame({ width: 64, height: 64 }),
            background('#F3ECE1'),
            cornerRadius(16),
          ]}
        >
          <Text
            modifiers={[
              font({ size: 13, weight: 'semibold' }),
              foregroundStyle('#2E2620'),
              lineLimit(1),
            ]}
          >
            {safeName}
          </Text>
        </VStack>
      )}

      <Text
        modifiers={[
          font({ size: 13, weight: 'semibold' }),
          foregroundStyle('#2E2620'),
          multilineTextAlignment('center'),
          lineLimit(2),
        ]}
      >
        {headline}
      </Text>

      <Spacer minLength={1} />

      <Text
        modifiers={[
          font({ size: 11, weight: 'semibold' }),
          foregroundStyle('#FFFFFF'),
          padding({ horizontal: 10, vertical: 5 }),
          background('#4B6E56'),
          cornerRadius(12),
          lineLimit(1),
        ]}
      >
        {ctaLabel}
      </Text>
    </VStack>
  );
}

export default createWidget(
  'TadstepDeskBuddyWidget',
  TadstepDeskBuddyWidget,
  DEFAULT_DESK_BUDDY_WIDGET_PROPS
);
