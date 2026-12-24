import {
  Box,
  Button,
  Column,
  Image,
  Row,
  Spacer,
  Text,
} from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxSize,
  fillMaxWidth,
  height,
  openURL,
  paddingAll,
  size,
  width,
  wrapContentHeight,
  wrapContentWidth,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';

import {
  DEFAULT_DESK_BUDDY_WIDGET_PROPS,
  type DeskBuddyWidgetProps,
} from './TadstepDeskBuddyWidget.types';

function TadstepDeskBuddyWidget(props: DeskBuddyWidgetProps) {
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

  return (
    <Row
      verticalAlignment="center"
      modifiers={[
        fillMaxSize(),
        background('#FAF6F0'),
        cornerRadius(20),
        paddingAll(14),
        openURL(deepLink),
      ]}
    >
      <Box
        contentAlignment="center"
        modifiers={[size(82, 82), background('#F9F5EA'), cornerRadius(18)]}
      >
        {imagePath.length > 0 ? (
          <Image
            source={{ uri: imagePath }}
            contentScale="fit"
            contentDescription={safeName}
            modifiers={[size(74, 74)]}
          />
        ) : (
          <Box
            contentAlignment="center"
            modifiers={[size(74, 74), background('#F3ECE1'), cornerRadius(16)]}
          >
            <Text
              color="#2E2620"
              maxLines={1}
              style={{ fontSize: 13, fontWeight: 'bold' }}
            >
              {safeName}
            </Text>
          </Box>
        )}
      </Box>

      <Spacer modifiers={[width(12)]} />

      <Column
        horizontalAlignment="start"
        modifiers={[fillMaxWidth(), wrapContentHeight()]}
      >
        <Text
          color="#2E2620"
          maxLines={2}
          style={{ fontSize: 15, fontWeight: 'bold' }}
        >
          {headline}
        </Text>

        <Spacer modifiers={[height(3)]} />

        <Text
          color="#6B5E54"
          maxLines={2}
          style={{ fontSize: 12, fontWeight: 'normal' }}
        >
          {subcopy}
        </Text>

        <Spacer modifiers={[height(8)]} />

        <Button
          colors={{
            containerColor: '#4B6E56',
            contentColor: '#FFFFFF',
          }}
          contentPadding={{ start: 12, top: 6, end: 12, bottom: 6 }}
          modifiers={[wrapContentWidth(), cornerRadius(14), openURL(deepLink)]}
        >
          <Text
            color="#FFFFFF"
            maxLines={1}
            style={{ fontSize: 12, fontWeight: 'bold' }}
          >
            {ctaLabel}
          </Text>
        </Button>
      </Column>
    </Row>
  );
}

export default createWidget(
  'TadstepDeskBuddyWidget',
  TadstepDeskBuddyWidget,
  DEFAULT_DESK_BUDDY_WIDGET_PROPS
);
