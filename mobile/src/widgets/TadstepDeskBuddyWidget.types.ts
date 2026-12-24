export type WidgetMascotMood = 'ready' | 'celebrating' | 'missed';

export interface DeskBuddyWidgetProps {
  mascotId: 'squirrel' | 'capybara';
  mascotName: string;
  mood: WidgetMascotMood;
  headline: string;
  subcopy: string;
  ctaLabel: string;
  imagePath: string;
  deepLinkUrl: string;
}

export interface DeskBuddyWidgetTimelineEntry {
  date: Date;
  props: DeskBuddyWidgetProps;
}

export interface DeskBuddyWidgetHandle {
  updateSnapshot: (props: DeskBuddyWidgetProps) => void;
  updateTimeline?: (entries: DeskBuddyWidgetTimelineEntry[]) => void;
  reload?: () => void;
}

export const DEFAULT_DESK_BUDDY_WIDGET_PROPS: DeskBuddyWidgetProps = {
  mascotId: 'squirrel',
  mascotName: 'Hazel',
  mood: 'ready',
  headline: 'Hazel is at your desk',
  subcopy: 'Ready for 5 quiet minutes?',
  ctaLabel: 'Start 5 min',
  imagePath: '',
  deepLinkUrl: 'tadstep://session?minutes=5',
};
