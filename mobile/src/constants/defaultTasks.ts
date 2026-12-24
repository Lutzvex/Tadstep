import type { MicroStep } from '@/db/schema';

export type TaskCategory = 'home' | 'work' | 'admin' | 'self-care' | 'errands';

export interface DefaultTaskTemplate {
  id: string;
  title: string;
  category: TaskCategory;
  keywords: readonly string[];
  recommendedMinutes: 5 | 15 | 25;
  mascotPrompt: string;
  steps: readonly MicroStep[];
}

export const DEFAULT_ADHD_TASKS: readonly DefaultTaskTemplate[] = [
  {
    id: 'clean-my-room',
    title: 'Clean my room',
    category: 'home',
    keywords: ['clean', 'room', 'bedroom', 'mess', 'tidy', 'floor'],
    recommendedMinutes: 15,
    mascotPrompt: 'Big mess, tiny start. Let us just clear three small things first.',
    steps: [
      { id: 'cmr-1', label: 'Pick up 3 visible wrappers or mugs and set them by the door.', estimatedMinutes: 2 },
      { id: 'cmr-2', label: 'Toss floor clothes into one laundry basket or single pile.', estimatedMinutes: 2 },
      { id: 'cmr-3', label: 'Pull the blanket up over the bed without worrying about perfection.', estimatedMinutes: 2 },
      { id: 'cmr-4', label: 'Clear one small corner of your nightstand or desk.', estimatedMinutes: 3 },
    ],
  },
  {
    id: 'wash-the-dishes',
    title: 'Wash the dishes',
    category: 'home',
    keywords: ['dishes', 'sink', 'kitchen', 'wash', 'mugs', 'plates'],
    recommendedMinutes: 15,
    mascotPrompt: 'You do not have to finish the whole sink to win today.',
    steps: [
      { id: 'wtd-1', label: 'Clear the right side of the sink and run warm soapy water.', estimatedMinutes: 1 },
      { id: 'wtd-2', label: 'Wash just the easiest 3 cups or bowls first.', estimatedMinutes: 2 },
      { id: 'wtd-3', label: 'Stack plates by size and rinse off stuck food.', estimatedMinutes: 3 },
      { id: 'wtd-4', label: 'Wash the silverware and give the counter one quick wipe.', estimatedMinutes: 3 },
    ],
  },
  {
    id: 'do-the-laundry',
    title: 'Do the laundry',
    category: 'home',
    keywords: ['laundry', 'wash clothes', 'washer', 'dryer', 'hamper'],
    recommendedMinutes: 15,
    mascotPrompt: 'One load started beats a perfect sorting system.',
    steps: [
      { id: 'dtl-1', label: 'Carry the laundry basket right up to the washing machine.', estimatedMinutes: 1 },
      { id: 'dtl-2', label: 'Drop one mixed load into the drum without over-sorting.', estimatedMinutes: 2 },
      { id: 'dtl-3', label: 'Add detergent, close the lid, and press Start.', estimatedMinutes: 1 },
      { id: 'dtl-4', label: 'Set a gentle phone reminder so wet clothes are not forgotten.', estimatedMinutes: 1 },
    ],
  },
  {
    id: 'fold-clean-clothes',
    title: 'Fold the pile of clean clothes',
    category: 'home',
    keywords: ['fold', 'clothes', 'laundry pile', 'chair', 'put away', 'closet'],
    recommendedMinutes: 15,
    mascotPrompt: 'Let us shrink that clean-clothes mountain one category at a time.',
    steps: [
      { id: 'fcc-1', label: 'Pull out just 5 shirts from the pile and lay them flat on the bed.', estimatedMinutes: 2 },
      { id: 'fcc-2', label: 'Fold or hang those 5 shirts and put them away right now.', estimatedMinutes: 2 },
      { id: 'fcc-3', label: 'Toss socks and underwear into their drawer without pairing yet.', estimatedMinutes: 2 },
      { id: 'fcc-4', label: 'Fold the remaining pants or hoodies until your timer chimes.', estimatedMinutes: 4 },
    ],
  },
  {
    id: 'clear-my-desk',
    title: 'Clear my desk',
    category: 'home',
    keywords: ['desk', 'workspace', 'clutter', 'table', 'office'],
    recommendedMinutes: 15,
    mascotPrompt: 'A little elbow room on your desk makes starting everything else easier.',
    steps: [
      { id: 'cmd-1', label: 'Grab one mug or piece of trash off the desk and move it away.', estimatedMinutes: 1 },
      { id: 'cmd-2', label: 'Stack loose papers into one neat pile on the corner.', estimatedMinutes: 2 },
      { id: 'cmd-3', label: 'Put pens, chargers, and small gadgets back in one spot.', estimatedMinutes: 2 },
      { id: 'cmd-4', label: 'Wipe the open space right in front of your keyboard.', estimatedMinutes: 2 },
    ],
  },
  {
    id: 'take-out-the-trash',
    title: 'Take out the trash',
    category: 'home',
    keywords: ['trash', 'garbage', 'bin', 'recycling', 'rubbish'],
    recommendedMinutes: 5,
    mascotPrompt: 'Quick 5-minute reset. Shoes on, bag out, done.',
    steps: [
      { id: 'tot-1', label: 'Walk to the kitchen bin and pull the bag strings closed.', estimatedMinutes: 1 },
      { id: 'tot-2', label: 'Drop a fresh liner bag into the empty bin before walking out.', estimatedMinutes: 1 },
      { id: 'tot-3', label: 'Carry the tied bag straight to the outside bin or chute.', estimatedMinutes: 2 },
      { id: 'tot-4', label: 'Wash your hands and enjoy the lighter room.', estimatedMinutes: 1 },
    ],
  },
  {
    id: 'clean-the-bathroom',
    title: 'Clean the bathroom',
    category: 'home',
    keywords: ['bathroom', 'toilet', 'mirror', 'sink', 'shower', 'tub'],
    recommendedMinutes: 15,
    mascotPrompt: 'Just the surfaces you see every morning. No deep-scrub pressure.',
    steps: [
      { id: 'ctb-1', label: 'Move toiletries off the bathroom counter onto a towel.', estimatedMinutes: 2 },
      { id: 'ctb-2', label: 'Spray and wipe the sink bowl and faucet.', estimatedMinutes: 2 },
      { id: 'ctb-3', label: 'Give the mirror a quick wipe and drop toilet cleaner in the bowl.', estimatedMinutes: 2 },
      { id: 'ctb-4', label: 'Swish the toilet brush, swap the hand towel, and put items back.', estimatedMinutes: 3 },
    ],
  },
  {
    id: 'vacuum-or-sweep',
    title: 'Vacuum or sweep the floor',
    category: 'home',
    keywords: ['vacuum', 'sweep', 'floor', 'broom', 'rug', 'carpet'],
    recommendedMinutes: 15,
    mascotPrompt: 'Just one open path across the room counts as a real reset.',
    steps: [
      { id: 'vos-1', label: 'Plug in the vacuum or grab the broom and stand it in the room.', estimatedMinutes: 1 },
      { id: 'vos-2', label: 'Kick shoes and cords aside from the main walking path.', estimatedMinutes: 2 },
      { id: 'vos-3', label: 'Vacuum or sweep just the center of the floor first.', estimatedMinutes: 3 },
      { id: 'vos-4', label: 'Hit the corners near your desk or sofa, then put the tool away.', estimatedMinutes: 3 },
    ],
  },
  {
    id: 'reply-to-scary-email',
    title: 'Reply to a scary email',
    category: 'work',
    keywords: ['email', 'reply', 'message', 'text', 'respond', 'scary', 'late'],
    recommendedMinutes: 15,
    mascotPrompt: 'Short and polite beats waiting for the perfect paragraph.',
    steps: [
      { id: 'rse-1', label: 'Open the email and read only the last 3 lines to see what they need.', estimatedMinutes: 2 },
      { id: 'rse-2', label: 'Hit Reply and type a rough 2-sentence answer without editing yet.', estimatedMinutes: 2 },
      { id: 'rse-3', label: 'Add a simple greeting and thank them for their patience.', estimatedMinutes: 2 },
      { id: 'rse-4', label: 'Read it once aloud, press Send, and close the tab.', estimatedMinutes: 1 },
    ],
  },
  {
    id: 'clear-inbox',
    title: 'Tame my email inbox',
    category: 'work',
    keywords: ['inbox', 'emails', 'unread', 'newsletter', 'messages', 'gmail'],
    recommendedMinutes: 15,
    mascotPrompt: 'We are not aiming for inbox zero today, just ten fewer noisy lines.',
    steps: [
      { id: 'ci-1', label: 'Open your inbox and archive or delete 5 obvious promos right away.', estimatedMinutes: 2 },
      { id: 'ci-2', label: 'Unsubscribe from 2 noisy newsletters that drain your focus.', estimatedMinutes: 2 },
      { id: 'ci-3', label: 'Star only the 2 emails that actually need a reply this week.', estimatedMinutes: 2 },
      { id: 'ci-4', label: 'Send one quick 1-line reply to the easiest starred message.', estimatedMinutes: 3 },
    ],
  },
  {
    id: 'start-work-report',
    title: 'Start a work report or slide deck',
    category: 'work',
    keywords: ['report', 'slides', 'presentation', 'document', 'write', 'draft', 'essay', 'work'],
    recommendedMinutes: 25,
    mascotPrompt: 'Blank pages feel heavy. Let us put ugly bullet points down first.',
    steps: [
      { id: 'swr-1', label: 'Open the document and write a working title plus 3 rough headings.', estimatedMinutes: 2 },
      { id: 'swr-2', label: 'Dump messy bullet notes under the first heading with zero editing.', estimatedMinutes: 4 },
      { id: 'swr-3', label: 'Turn just your first two bullets into plain sentences.', estimatedMinutes: 5 },
      { id: 'swr-4', label: 'Write one tiny note at the bottom for where to pick up next.', estimatedMinutes: 2 },
    ],
  },
  {
    id: 'study-for-exam',
    title: 'Study for an upcoming exam',
    category: 'work',
    keywords: ['study', 'exam', 'test', 'homework', 'assignment', 'reading', 'class', 'notes'],
    recommendedMinutes: 25,
    mascotPrompt: 'Just open one page and read beside me. Momentum shows up after minute two.',
    steps: [
      { id: 'sfe-1', label: 'Open your textbook or slides to the exact chapter and set phone face down.', estimatedMinutes: 2 },
      { id: 'sfe-2', label: 'Skim only the headings and bold words for one short section.', estimatedMinutes: 3 },
      { id: 'sfe-3', label: 'Write down 3 key ideas in your own plain words.', estimatedMinutes: 5 },
      { id: 'sfe-4', label: 'Quiz yourself on one practice question without peeking first.', estimatedMinutes: 4 },
    ],
  },
  {
    id: 'prep-for-meeting',
    title: 'Prep notes for a meeting',
    category: 'work',
    keywords: ['meeting', 'agenda', 'call', 'standup', 'sync', 'prep', 'update'],
    recommendedMinutes: 15,
    mascotPrompt: 'Three short bullets are plenty to walk in feeling grounded.',
    steps: [
      { id: 'pfm-1', label: 'Open the calendar invite and check the meeting goal in one sentence.', estimatedMinutes: 2 },
      { id: 'pfm-2', label: 'Write down 1 thing you finished and 1 question you want answered.', estimatedMinutes: 2 },
      { id: 'pfm-3', label: 'Pull up any link or doc you might need to share on screen.', estimatedMinutes: 2 },
      { id: 'pfm-4', label: 'Fill a glass of water and mute extra browser tabs.', estimatedMinutes: 1 },
    ],
  },
  {
    id: 'do-taxes-and-receipts',
    title: 'Organize taxes and receipts',
    category: 'admin',
    keywords: ['taxes', 'tax', 'receipts', 'invoices', 'accounting', 'forms', 'finance'],
    recommendedMinutes: 25,
    mascotPrompt: 'Paperwork dread is real. We are only gathering one folder right now.',
    steps: [
      { id: 'dtr-1', label: 'Create one desktop folder named Taxes and drop 1 form or PDF inside.', estimatedMinutes: 2 },
      { id: 'dtr-2', label: 'Search your email for tax or invoice and save the first 3 attachments.', estimatedMinutes: 4 },
      { id: 'dtr-3', label: 'List any missing documents on a sticky note so they stop circling in your head.', estimatedMinutes: 3 },
      { id: 'dtr-4', label: 'Log into your tax or accounting portal and confirm your login works.', estimatedMinutes: 3 },
    ],
  },
  {
    id: 'pay-overdue-bills',
    title: 'Check and pay bills',
    category: 'admin',
    keywords: ['bills', 'pay', 'bank', 'budget', 'rent', 'utilities', 'credit card'],
    recommendedMinutes: 15,
    mascotPrompt: 'Looking at the numbers is the hardest part. Take one steady breath with me.',
    steps: [
      { id: 'pob-1', label: 'Open your banking app or billing inbox and pick just 1 bill to handle.', estimatedMinutes: 2 },
      { id: 'pob-2', label: 'Check the due date and minimum amount for that single bill.', estimatedMinutes: 2 },
      { id: 'pob-3', label: 'Submit that one payment and save or screenshot the confirmation.', estimatedMinutes: 3 },
      { id: 'pob-4', label: 'Note the next bill date on your calendar and close the app.', estimatedMinutes: 2 },
    ],
  },
  {
    id: 'book-doctor-appointment',
    title: 'Book a doctor or dentist appointment',
    category: 'admin',
    keywords: ['doctor', 'dentist', 'appointment', 'clinic', 'therapy', 'checkup', 'schedule'],
    recommendedMinutes: 15,
    mascotPrompt: 'Finding the number is half the battle. Let us grab it first.',
    steps: [
      { id: 'bda-1', label: 'Look up the clinic phone number or online booking page.', estimatedMinutes: 2 },
      { id: 'bda-2', label: 'Check your calendar and jot down 2 open days that work for you.', estimatedMinutes: 2 },
      { id: 'bda-3', label: 'Submit the booking form or place the quick call.', estimatedMinutes: 3 },
      { id: 'bda-4', label: 'Add the confirmed time to your calendar with a 1-day reminder.', estimatedMinutes: 1 },
    ],
  },
  {
    id: 'make-dreaded-phone-call',
    title: 'Make a phone call I have been putting off',
    category: 'admin',
    keywords: ['phone', 'call', 'dial', 'customer service', 'insurance', 'bank call'],
    recommendedMinutes: 15,
    mascotPrompt: 'Phone anxiety shrinks once you have your opening line written down.',
    steps: [
      { id: 'mpc-1', label: 'Write your 1-sentence reason for calling plus any account number on paper.', estimatedMinutes: 2 },
      { id: 'mpc-2', label: 'Put on headphones or sit somewhere comfortable with water nearby.', estimatedMinutes: 1 },
      { id: 'mpc-3', label: 'Dial the number and read your first sentence right off the note.', estimatedMinutes: 4 },
      { id: 'mpc-4', label: 'Jot down any confirmation number or name before hanging up.', estimatedMinutes: 1 },
    ],
  },
  {
    id: 'cancel-unused-subscriptions',
    title: 'Cancel unused subscriptions',
    category: 'admin',
    keywords: ['cancel', 'subscription', 'membership', 'trial', 'recurring', 'unsubscribe'],
    recommendedMinutes: 15,
    mascotPrompt: 'Canceling even one forgotten subscription is an instant win.',
    steps: [
      { id: 'cus-1', label: 'Open your App Store subscriptions or recent bank statement and spot 1 unused charge.', estimatedMinutes: 2 },
      { id: 'cus-2', label: 'Open that single service account page and find the Billing tab.', estimatedMinutes: 2 },
      { id: 'cus-3', label: 'Click Cancel and complete the final confirmation screen.', estimatedMinutes: 2 },
      { id: 'cus-4', label: 'Keep the confirmation email in case you ever need proof.', estimatedMinutes: 1 },
    ],
  },
  {
    id: 'take-a-shower',
    title: 'Take a shower',
    category: 'self-care',
    keywords: ['shower', 'bath', 'wash hair', 'hygiene', 'freshen up'],
    recommendedMinutes: 15,
    mascotPrompt: 'Transitions are tough. Just turn on warm water and bring a towel.',
    steps: [
      { id: 'tas-1', label: 'Set a fresh towel and cozy clothes outside the bathroom door.', estimatedMinutes: 2 },
      { id: 'tas-2', label: 'Turn on the shower water and put on one favorite song.', estimatedMinutes: 1 },
      { id: 'tas-3', label: 'Step in and wash just the basics without rushing.', estimatedMinutes: 5 },
      { id: 'tas-4', label: 'Dry off and get into your comfortable clothes.', estimatedMinutes: 2 },
    ],
  },
  {
    id: 'eat-a-real-meal',
    title: 'Make something quick to eat',
    category: 'self-care',
    keywords: ['eat', 'food', 'cook', 'lunch', 'dinner', 'breakfast', 'hungry', 'meal'],
    recommendedMinutes: 15,
    mascotPrompt: 'Fed is best. Simple toast, fruit, or leftovers totally count.',
    steps: [
      { id: 'erm-1', label: 'Walk to the kitchen and drink 3 sips of water while opening the fridge.', estimatedMinutes: 1 },
      { id: 'erm-2', label: 'Pick the lowest-effort protein and carb you see right in front.', estimatedMinutes: 2 },
      { id: 'erm-3', label: 'Heat or assemble it on a plate without starting a complex recipe.', estimatedMinutes: 4 },
      { id: 'erm-4', label: 'Sit down away from work alerts for a few calm bites.', estimatedMinutes: 5 },
    ],
  },
  {
    id: 'drink-water-and-meds',
    title: 'Take meds and drink water',
    category: 'self-care',
    keywords: ['meds', 'medication', 'vitamins', 'pills', 'water', 'hydrate'],
    recommendedMinutes: 5,
    mascotPrompt: 'Small kindness for future you. Two quick minutes.',
    steps: [
      { id: 'dwm-1', label: 'Fill a glass or bottle with fresh water right now.', estimatedMinutes: 1 },
      { id: 'dwm-2', label: 'Take your scheduled medication or vitamins with a full sip.', estimatedMinutes: 1 },
      { id: 'dwm-3', label: 'Leave the water glass right beside your desk where you can see it.', estimatedMinutes: 1 },
    ],
  },
  {
    id: 'brush-teeth-wind-down',
    title: 'Get ready for bed',
    category: 'self-care',
    keywords: ['bed', 'sleep', 'brush teeth', 'skincare', 'night routine', 'wind down'],
    recommendedMinutes: 15,
    mascotPrompt: 'Low-energy bedtime still counts. Just the smallest version tonight.',
    steps: [
      { id: 'bwd-1', label: 'Plug your phone charger in slightly out of arm reach.', estimatedMinutes: 1 },
      { id: 'bwd-2', label: 'Walk to the bathroom and brush your teeth for a gentle two minutes.', estimatedMinutes: 2 },
      { id: 'bwd-3', label: 'Splash warm water on your face and change into sleep clothes.', estimatedMinutes: 2 },
      { id: 'bwd-4', label: 'Dim the lights and let your shoulders drop into the pillow.', estimatedMinutes: 2 },
    ],
  },
  {
    id: 'go-for-short-walk',
    title: 'Go for a short walk or stretch',
    category: 'self-care',
    keywords: ['walk', 'exercise', 'workout', 'stretch', 'gym', 'outside', 'move'],
    recommendedMinutes: 15,
    mascotPrompt: 'Walking to the end of the block is already a complete reset.',
    steps: [
      { id: 'gsw-1', label: 'Put on your shoes or stand up and roll your shoulders back 5 times.', estimatedMinutes: 2 },
      { id: 'gsw-2', label: 'Step outside or clear a small spot on the floor.', estimatedMinutes: 1 },
      { id: 'gsw-3', label: 'Walk or stretch gently for 5 easy minutes at your own pace.', estimatedMinutes: 5 },
      { id: 'gsw-4', label: 'Head back inside and grab a cool sip of water.', estimatedMinutes: 2 },
    ],
  },
  {
    id: 'grocery-shopping-list',
    title: 'Plan and get groceries',
    category: 'errands',
    keywords: ['groceries', 'grocery', 'supermarket', 'shopping', 'store', 'fridge'],
    recommendedMinutes: 15,
    mascotPrompt: 'Five staple items beat a 40-item dream list.',
    steps: [
      { id: 'gsl-1', label: 'Peek in the fridge and write down 3 staple foods you are out of.', estimatedMinutes: 2 },
      { id: 'gsl-2', label: 'Add 2 easy zero-cook backup snacks for low-energy days.', estimatedMinutes: 2 },
      { id: 'gsl-3', label: 'Put reusable bags by the front door or open your grocery delivery cart.', estimatedMinutes: 2 },
      { id: 'gsl-4', label: 'Pick a time window or place the order for those 5 basics.', estimatedMinutes: 3 },
    ],
  },
  {
    id: 'clean-out-my-car',
    title: 'Clean out my car or backpack',
    category: 'errands',
    keywords: ['car', 'backpack', 'bag', 'purse', 'trunk', 'commute'],
    recommendedMinutes: 15,
    mascotPrompt: 'Grab one bag for trash and clear just the front seat or main pocket.',
    steps: [
      { id: 'cmc-1', label: 'Bring one grocery bag for trash out to the car or desk.', estimatedMinutes: 1 },
      { id: 'cmc-2', label: 'Drop every loose receipt, wrapper, and bottle into the trash bag.', estimatedMinutes: 2 },
      { id: 'cmc-3', label: 'Gather non-trash items that belong inside into one armful.', estimatedMinutes: 2 },
      { id: 'cmc-4', label: 'Carry the trash straight to the bin and put kept items by the door.', estimatedMinutes: 2 },
    ],
  },
] as const;

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 1);
}

export function findDefaultTaskBreakdown(rawInput: string): DefaultTaskTemplate | null {
  const normalized = rawInput.trim().toLowerCase();
  if (!normalized) return null;

  const inputTokens = new Set(tokenize(normalized));
  let bestMatch: DefaultTaskTemplate | null = null;
  let bestScore = 0;

  for (const template of DEFAULT_ADHD_TASKS) {
    const titleLower = template.title.toLowerCase();
    if (titleLower === normalized) {
      return template;
    }

    let score = 0;
    if (normalized.includes(titleLower) || titleLower.includes(normalized)) {
      score += 4;
    }

    for (const keyword of template.keywords) {
      const keywordLower = keyword.toLowerCase();
      if (normalized.includes(keywordLower)) {
        score += keywordLower.includes(' ') ? 3 : 2;
      } else if (inputTokens.has(keywordLower)) {
        score += 2;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestMatch = template;
    }
  }

  return bestScore >= 2 ? bestMatch : null;
}
