import type { MicroStep } from '@/db/schema';
import type { EnergyLevel } from '@/store/useCompanionStore';

export type TaskTemplateSegment = 'Study & Thesis' | 'Work & Inbox' | 'Home & Reset';

export const TASK_TEMPLATE_SEGMENTS: readonly TaskTemplateSegment[] = [
  'Study & Thesis',
  'Work & Inbox',
  'Home & Reset',
];

export interface TaskTemplate {
  id: string;
  segment: TaskTemplateSegment;
  title: string;
  estimatedMinutes: 5 | 15 | 25;
  energyLevel: EnergyLevel;
  isPro: boolean;
  steps: readonly MicroStep[];
}

export const TASK_TEMPLATES: readonly TaskTemplate[] = [
  {
    id: 'study-outline-headings',
    segment: 'Study & Thesis',
    title: 'Open chapter notes & outline 3 headings',
    estimatedMinutes: 15,
    energyLevel: 'low',
    isPro: false,
    steps: [
      {
        id: 'soh-1',
        label: 'Open your notebook or document and write only the chapter title at the top.',
        estimatedMinutes: 2,
      },
      {
        id: 'soh-2',
        label: 'Skim the section headings and copy 3 key topics as rough bullet points.',
        estimatedMinutes: 3,
      },
      {
        id: 'soh-3',
        label: 'Write one plain-language sentence under the easiest heading.',
        estimatedMinutes: 4,
      },
      {
        id: 'soh-4',
        label: 'Leave a quick bookmark note showing where to pick up next time.',
        estimatedMinutes: 2,
      },
    ],
  },
  {
    id: 'study-messy-thesis-paragraph',
    segment: 'Study & Thesis',
    title: 'Draft 1 messy thesis paragraph',
    estimatedMinutes: 25,
    energyLevel: 'medium',
    isPro: true,
    steps: [
      {
        id: 'stp-1',
        label: 'Open your thesis file, scroll to the target section, and set your phone face down.',
        estimatedMinutes: 2,
      },
      {
        id: 'stp-2',
        label: 'Type 3 unedited bullet points saying what this paragraph needs to argue.',
        estimatedMinutes: 4,
      },
      {
        id: 'stp-3',
        label: 'Turn those bullets into one rough paragraph without fixing wording yet.',
        estimatedMinutes: 6,
      },
      {
        id: 'stp-4',
        label: 'Drop in one citation placeholder like [cite] so you stay in flow.',
        estimatedMinutes: 2,
      },
    ],
  },
  {
    id: 'study-five-flashcards',
    segment: 'Study & Thesis',
    title: 'Review 5 flashcards at an easy pace',
    estimatedMinutes: 15,
    energyLevel: 'low',
    isPro: true,
    steps: [
      {
        id: 'sff-1',
        label: 'Open your flashcard deck and pick just 5 cards from the top.',
        estimatedMinutes: 1,
      },
      {
        id: 'sff-2',
        label: 'Say the answer to card 1 out loud, then flip and check without grading harshly.',
        estimatedMinutes: 2,
      },
      {
        id: 'sff-3',
        label: 'Walk through the remaining 4 cards and star only the trickiest one.',
        estimatedMinutes: 4,
      },
    ],
  },
  {
    id: 'work-clear-five-emails',
    segment: 'Work & Inbox',
    title: 'Clear 5 noisy inbox emails',
    estimatedMinutes: 15,
    energyLevel: 'low',
    isPro: false,
    steps: [
      {
        id: 'wce-1',
        label: 'Open your inbox and archive or delete 3 obvious promos right away.',
        estimatedMinutes: 2,
      },
      {
        id: 'wce-2',
        label: 'Unsubscribe from 1 newsletter that keeps cluttering your screen.',
        estimatedMinutes: 2,
      },
      {
        id: 'wce-3',
        label: 'Star only the single email that actually deserves a reply today.',
        estimatedMinutes: 2,
      },
    ],
  },
  {
    id: 'work-reply-avoided-message',
    segment: 'Work & Inbox',
    title: 'Reply to 1 avoided message',
    estimatedMinutes: 15,
    energyLevel: 'medium',
    isPro: true,
    steps: [
      {
        id: 'wrm-1',
        label: 'Open the thread and read only the final question they asked.',
        estimatedMinutes: 2,
      },
      {
        id: 'wrm-2',
        label: 'Type a polite 2-sentence reply in your notes or draft box without over-polishing.',
        estimatedMinutes: 3,
      },
      {
        id: 'wrm-3',
        label: 'Read it once aloud, press Send, and close the app right away.',
        estimatedMinutes: 2,
      },
    ],
  },
  {
    id: 'work-meeting-bullets',
    segment: 'Work & Inbox',
    title: 'Prep 3 meeting bullets before sync',
    estimatedMinutes: 15,
    energyLevel: 'medium',
    isPro: true,
    steps: [
      {
        id: 'wmb-1',
        label: 'Open the calendar invite and check who is joining plus the main topic.',
        estimatedMinutes: 2,
      },
      {
        id: 'wmb-2',
        label: 'Jot down 1 progress update, 1 blocker, and 1 question in plain bullets.',
        estimatedMinutes: 3,
      },
      {
        id: 'wmb-3',
        label: 'Open any link you might screen-share and close extra browser tabs.',
        estimatedMinutes: 2,
      },
    ],
  },
  {
    id: 'home-five-min-desk-reset',
    segment: 'Home & Reset',
    title: '5-minute visible desk reset',
    estimatedMinutes: 5,
    energyLevel: 'low',
    isPro: false,
    steps: [
      {
        id: 'hdr-1',
        label: 'Carry 2 stray mugs or wrappers off your desk and set them near the door.',
        estimatedMinutes: 1,
      },
      {
        id: 'hdr-2',
        label: 'Stack loose papers into one corner pile without sorting them yet.',
        estimatedMinutes: 2,
      },
      {
        id: 'hdr-3',
        label: 'Wipe the open space right in front of your keyboard.',
        estimatedMinutes: 2,
      },
    ],
  },
  {
    id: 'home-sink-three-mugs',
    segment: 'Home & Reset',
    title: 'Sink reset: wash 3 easy mugs first',
    estimatedMinutes: 15,
    energyLevel: 'low',
    isPro: true,
    steps: [
      {
        id: 'hsm-1',
        label: 'Walk into the kitchen, clear one side of the sink, and run warm soapy water.',
        estimatedMinutes: 2,
      },
      {
        id: 'hsm-2',
        label: 'Wash and rinse only the 3 easiest cups or bowls first.',
        estimatedMinutes: 3,
      },
      {
        id: 'hsm-3',
        label: 'Stack any remaining plates neatly so the sink looks calmer right away.',
        estimatedMinutes: 2,
      },
      {
        id: 'hsm-4',
        label: 'Give the counter beside the faucet one quick swipe with a towel.',
        estimatedMinutes: 2,
      },
    ],
  },
  {
    id: 'home-laundry-starter-load',
    segment: 'Home & Reset',
    title: 'Start 1 quick laundry load',
    estimatedMinutes: 15,
    energyLevel: 'medium',
    isPro: true,
    steps: [
      {
        id: 'hls-1',
        label: 'Gather clothes from the floor into one basket and bring it to the washer.',
        estimatedMinutes: 2,
      },
      {
        id: 'hls-2',
        label: 'Drop one mixed everyday load into the drum without over-sorting.',
        estimatedMinutes: 2,
      },
      {
        id: 'hls-3',
        label: 'Add detergent, close the door, and press Start.',
        estimatedMinutes: 1,
      },
    ],
  },
];
