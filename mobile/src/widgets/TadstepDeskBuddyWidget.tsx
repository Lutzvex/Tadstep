import type {
  DeskBuddyWidgetHandle,
  DeskBuddyWidgetProps,
  DeskBuddyWidgetTimelineEntry,
} from './TadstepDeskBuddyWidget.types';

const TadstepDeskBuddyWidget: DeskBuddyWidgetHandle = {
  updateSnapshot(_props: DeskBuddyWidgetProps) {},
  updateTimeline(_entries: DeskBuddyWidgetTimelineEntry[]) {},
  reload() {},
};

export default TadstepDeskBuddyWidget;
