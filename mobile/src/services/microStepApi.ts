import {
  findDefaultTaskBreakdown,
  type TaskCategory,
} from '@/constants/defaultTasks';
import {
  type BreakdownSource,
  getCachedTaskBreakdown,
  type MicroStep,
  upsertCachedTaskBreakdown,
} from '@/db/schema';
import {
  DEFAULT_MASCOT_NAMES,
  type MascotId,
} from '@/store/useCompanionStore';

export type ResolvedBreakdownSource = BreakdownSource | 'fallback';

export interface TaskBreakdownResult {
  taskTitle: string;
  category: TaskCategory;
  mascotOpener: string;
  steps: MicroStep[];
  source: ResolvedBreakdownSource;
}

export interface ResolveTaskBreakdownParams {
  task: string;
  mascotId?: MascotId;
  mascotName?: string;
  preferLiveAi?: boolean;
}

interface EdgeFunctionStep {
  id?: unknown;
  label?: unknown;
  estimated_minutes?: unknown;
  estimatedMinutes?: unknown;
}

interface EdgeFunctionResponse {
  category?: unknown;
  mascot_opener?: unknown;
  steps?: unknown;
}

interface HeuristicBucket {
  id: string;
  category: TaskCategory;
  keywords: readonly string[];
  opener: (mascotName: string) => string;
  steps: (shortTitle: string) => MicroStep[];
}

const VALID_CATEGORIES: readonly TaskCategory[] = [
  'home',
  'work',
  'admin',
  'self-care',
  'errands',
];

const EDGE_TIMEOUT_MS = 12000;

const HEURISTIC_BUCKETS: readonly HeuristicBucket[] = [
  {
    id: 'overwhelm',
    category: 'self-care',
    keywords: [
      'overwhelmed',
      'overwhelm',
      'stuck',
      'anxious',
      'anxiety',
      'stressed',
      'stress',
      'tired',
      'exhausted',
      'burnout',
      'burned',
      'scattered',
      'foggy',
      'frozen',
      'procrastinating',
      'procrastinate',
      'everything',
      'nothing',
      'heavy',
      'focus',
      'motivation',
    ],
    opener: (name) =>
      `When everything feels loud, tiny physical steps quiet the room. ${name} is right beside you.`,
    steps: () => [
      {
        id: 'overwhelm-1',
        label:
          'Take one slow sip of water and drop your shoulders away from your ears.',
        estimatedMinutes: 1,
      },
      {
        id: 'overwhelm-2',
        label:
          'Write down the single thing weighing on you most in one short line on paper or a note.',
        estimatedMinutes: 2,
      },
      {
        id: 'overwhelm-3',
        label:
          'Pick just the first two-minute opening move for that one item and ignore the rest for now.',
        estimatedMinutes: 2,
      },
    ],
  },
  {
    id: 'cleaning',
    category: 'home',
    keywords: [
      'clean',
      'tidy',
      'room',
      'desk',
      'declutter',
      'organize',
      'vacuum',
      'sweep',
      'floor',
      'bed',
      'closet',
      'mess',
      'trash',
      'bathroom',
    ],
    opener: (name) =>
      `We do not have to tidy everything at once. ${name} will sit beside you for the first tiny clearing.`,
    steps: () => [
      {
        id: 'clean-1',
        label:
          'Pick up just 3 loose items or pieces of trash nearest to you and put them where they belong.',
        estimatedMinutes: 2,
      },
      {
        id: 'clean-2',
        label:
          'Clear one small flat spot (about the size of a plate) so your eyes get an instant win.',
        estimatedMinutes: 2,
      },
      {
        id: 'clean-3',
        label:
          'Gather the next 5 stray things into one pile or basket, then pause and check your energy.',
        estimatedMinutes: 3,
      },
    ],
  },
  {
    id: 'kitchen',
    category: 'home',
    keywords: [
      'kitchen',
      'dish',
      'dishes',
      'sink',
      'cook',
      'meal',
      'prep',
      'fridge',
      'laundry',
      'wash',
      'fold',
      'clothes',
      'groceries',
      'grocery',
      'counter',
      'stove',
    ],
    opener: (name) =>
      `Chores feel much lighter in tiny rounds. ${name} is right here while you handle just the first few pieces.`,
    steps: () => [
      {
        id: 'kitchen-1',
        label:
          'Walk over and handle just 3 easy items (like rinsing 3 cups or tossing stray clothes into one basket).',
        estimatedMinutes: 2,
      },
      {
        id: 'kitchen-2',
        label:
          'Spend three calm minutes on the single easiest pile without worrying about finishing all of it.',
        estimatedMinutes: 3,
      },
      {
        id: 'kitchen-3',
        label:
          'Put away 3 finished pieces or wipe one counter corner, then call it a solid start.',
        estimatedMinutes: 2,
      },
    ],
  },
  {
    id: 'writing',
    category: 'work',
    keywords: [
      'write',
      'email',
      'reply',
      'report',
      'essay',
      'paper',
      'study',
      'read',
      'notes',
      'slides',
      'presentation',
      'code',
      'homework',
      'draft',
      'doc',
      'resume',
      'cv',
      'message',
      'text',
      'slack',
    ],
    opener: (name) =>
      `A blank page is the loudest part. ${name} will keep you company while you write one messy first line.`,
    steps: () => [
      {
        id: 'write-1',
        label:
          'Open the exact doc, thread, or notebook you need and type one rough heading or greeting.',
        estimatedMinutes: 2,
      },
      {
        id: 'write-2',
        label:
          'Jot down 3 messy bullet points without fixing grammar, wording, or formatting yet.',
        estimatedMinutes: 3,
      },
      {
        id: 'write-3',
        label:
          'Turn just the first bullet point into two plain sentences, then take a calm breath.',
        estimatedMinutes: 3,
      },
    ],
  },
  {
    id: 'admin',
    category: 'admin',
    keywords: [
      'call',
      'phone',
      'bill',
      'bills',
      'tax',
      'taxes',
      'pay',
      'bank',
      'budget',
      'invoice',
      'form',
      'doctor',
      'dentist',
      'appointment',
      'schedule',
      'book',
      'insurance',
      'renew',
      'cancel',
      'admin',
      'errand',
      'paperwork',
    ],
    opener: (name) =>
      `Admin tasks carry hidden friction. ${name} is right here so you only have to look up one detail first.`,
    steps: () => [
      {
        id: 'admin-1',
        label:
          'Pull up only the phone number, login link, or statement you need and leave it open on screen.',
        estimatedMinutes: 2,
      },
      {
        id: 'admin-2',
        label:
          'Write the single question or action you need on a note so you do not have to hold it in your head.',
        estimatedMinutes: 2,
      },
      {
        id: 'admin-3',
        label:
          'Submit the form, send the short message, or make the call for this one item only.',
        estimatedMinutes: 3,
      },
    ],
  },
  {
    id: 'creative',
    category: 'self-care',
    keywords: [
      'draw',
      'paint',
      'sketch',
      'music',
      'guitar',
      'piano',
      'game',
      'play',
      'craft',
      'knit',
      'journal',
      'meditate',
      'walk',
      'stretch',
      'workout',
      'exercise',
      'yoga',
      'shower',
      'bath',
      'relax',
      'hobby',
      'create',
      'design',
      'photo',
    ],
    opener: (name) =>
      `Zero pressure to make this impressive. ${name} is cheering for a playful, low-stakes warm-up.`,
    steps: () => [
      {
        id: 'creative-1',
        label:
          'Set out just your main tool or put on comfortable clothes without expecting a finished result.',
        estimatedMinutes: 2,
      },
      {
        id: 'creative-2',
        label:
          'Spend three easy minutes warming up or messing around just to get your hands moving.',
        estimatedMinutes: 3,
      },
      {
        id: 'creative-3',
        label:
          'Notice how you feel and either ride the flow or stop on a cozy note.',
        estimatedMinutes: 2,
      },
    ],
  },
];

function stripDashes(text: string): string {
  return text
    .replace(/\s*[\u2014\u2013]\s*/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchHeuristicBucket(cleanTitle: string): HeuristicBucket | null {
  const words = cleanTitle
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  for (const bucket of HEURISTIC_BUCKETS) {
    if (words.some((word) => bucket.keywords.includes(word))) {
      return bucket;
    }
  }
  return null;
}

function buildOfflineFallback(taskTitle: string, mascotName: string): TaskBreakdownResult {
  const cleanTitle = stripDashes(taskTitle) || 'this task';
  const shortTitle =
    cleanTitle.length > 48 ? `${cleanTitle.slice(0, 45).trim()}...` : cleanTitle;

  const bucket = matchHeuristicBucket(cleanTitle);
  if (bucket) {
    return {
      taskTitle: cleanTitle,
      category: bucket.category,
      mascotOpener: bucket.opener(mascotName),
      source: 'fallback',
      steps: bucket.steps(shortTitle),
    };
  }

  return {
    taskTitle: cleanTitle,
    category: 'work',
    mascotOpener: `Big tasks feel heavy. ${mascotName} will sit right beside you for the first tiny move.`,
    source: 'fallback',
    steps: [
      {
        id: 'fallback-1',
        label:
          'Sit where you want to start and bring out only the single item, app, or tab you need first.',
        estimatedMinutes: 2,
      },
      {
        id: 'fallback-2',
        label:
          'Spend two calm minutes on the smallest visible opening piece, with full permission to stop after.',
        estimatedMinutes: 2,
      },
      {
        id: 'fallback-3',
        label:
          'Take one slow breath and choose either one more tiny step or a guilt-free pause.',
        estimatedMinutes: 2,
      },
    ],
  };
}

function parseEdgeResponse(
  payload: EdgeFunctionResponse,
  taskTitle: string,
  mascotName: string
): TaskBreakdownResult | null {
  if (!Array.isArray(payload.steps)) {
    return null;
  }

  const steps: MicroStep[] = [];
  for (const item of payload.steps.slice(0, 5)) {
    if (!item || typeof item !== 'object') continue;
    const candidate = item as EdgeFunctionStep;
    const label = typeof candidate.label === 'string' ? stripDashes(candidate.label) : '';
    if (!label) continue;

    const rawMin =
      typeof candidate.estimated_minutes === 'number'
        ? candidate.estimated_minutes
        : typeof candidate.estimatedMinutes === 'number'
          ? candidate.estimatedMinutes
          : 2;
    const rounded = Number.isFinite(rawMin) ? Math.round(rawMin) : 2;
    const isFirst = steps.length === 0;
    const estimatedMinutes = isFirst
      ? Math.min(2, Math.max(1, rounded))
      : Math.min(10, Math.max(1, rounded));

    const id =
      typeof candidate.id === 'string' && candidate.id.trim().length > 0
        ? candidate.id.trim()
        : `ai-step-${steps.length + 1}`;

    steps.push({ id, label, estimatedMinutes });
  }

  if (steps.length === 0) {
    return null;
  }

  const categoryCandidate =
    typeof payload.category === 'string' ? (payload.category.trim() as TaskCategory) : 'work';
  const category: TaskCategory = VALID_CATEGORIES.includes(categoryCandidate)
    ? categoryCandidate
    : 'work';

  const opener =
    typeof payload.mascot_opener === 'string' && stripDashes(payload.mascot_opener).length > 0
      ? stripDashes(payload.mascot_opener)
      : `${mascotName} shrunk this down so you only have to start Step 1.`;

  return {
    taskTitle,
    category,
    mascotOpener: opener,
    steps,
    source: 'ai',
  };
}

async function fetchEdgeBreakdown(
  taskTitle: string,
  mascotId: MascotId,
  mascotName: string
): Promise<TaskBreakdownResult | null> {
  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
  const supabaseKey =
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

  if (!supabaseUrl || !supabaseKey) {
    if (__DEV__) {
      console.warn('[Tadstep AI] Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_ANON_KEY.');
    }
    return null;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), EDGE_TIMEOUT_MS);

  try {
    const endpoint = `${supabaseUrl.replace(/\/+$/, '')}/functions/v1/break-down-task`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
      },
      body: JSON.stringify({
        task: taskTitle,
        mascotId,
        mascotName,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      if (__DEV__) {
        console.warn(`[Tadstep AI] break-down-task returned HTTP ${response.status}.`);
      }
      return null;
    }

    const data = (await response.json()) as EdgeFunctionResponse;
    return parseEdgeResponse(data, taskTitle, mascotName);
  } catch (error) {
    if (__DEV__) {
      const reason = error instanceof Error ? error.name : 'network';
      console.warn(`[Tadstep AI] break-down-task unavailable (${reason}).`);
    }
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function resolveTaskBreakdown(
  params: ResolveTaskBreakdownParams
): Promise<TaskBreakdownResult> {
  const mascotId: MascotId = params.mascotId ?? 'squirrel';
  const mascotName = stripDashes(params.mascotName ?? '') || DEFAULT_MASCOT_NAMES[mascotId];
  const cleanTask = stripDashes(params.task);

  if (!cleanTask) {
    return buildOfflineFallback('Clear one small spot beside you', mascotName);
  }

  const defaultMatch = findDefaultTaskBreakdown(cleanTask);

  try {
    const cached = await getCachedTaskBreakdown(cleanTask);
    if (cached && cached.steps.length > 0) {
      return {
        taskTitle: cleanTask,
        category: defaultMatch?.category ?? 'work',
        mascotOpener:
          defaultMatch?.mascotPrompt ??
          `Welcome back to this one. ${mascotName} kept your tiny steps ready.`,
        steps: cached.steps,
        source: 'cache',
      };
    }
  } catch {
    // Continue to preset, remote, or fallback if SQLite is temporarily unavailable.
  }

  if (params.preferLiveAi) {
    const aiResult = await fetchEdgeBreakdown(cleanTask, mascotId, mascotName);
    if (aiResult) {
      upsertCachedTaskBreakdown({
        rawTask: cleanTask,
        steps: aiResult.steps,
        source: 'ai',
      }).catch(() => {});
      return aiResult;
    }
  }

  if (defaultMatch) {
    return {
      taskTitle: cleanTask,
      category: defaultMatch.category,
      mascotOpener: defaultMatch.mascotPrompt,
      steps: defaultMatch.steps.map((step) => ({ ...step })),
      source: 'default',
    };
  }

  if (!params.preferLiveAi) {
    const aiResult = await fetchEdgeBreakdown(cleanTask, mascotId, mascotName);
    if (aiResult) {
      upsertCachedTaskBreakdown({
        rawTask: cleanTask,
        steps: aiResult.steps,
        source: 'ai',
      }).catch(() => {});
      return aiResult;
    }
  }

  return buildOfflineFallback(cleanTask, mascotName);
}
