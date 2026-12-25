import 'jsr:@supabase/functions-js/edge-runtime.d.ts';

const ALLOWED_CATEGORIES = ['home', 'work', 'admin', 'self-care', 'errands'] as const;
type TaskCategory = (typeof ALLOWED_CATEGORIES)[number];

interface BreakdownRequestBody {
  task?: unknown;
  mascotName?: unknown;
  mascotId?: unknown;
}

interface GeminiRawStep {
  label?: unknown;
  estimated_minutes?: unknown;
}

interface GeminiRawResponse {
  category?: unknown;
  mascot_opener?: unknown;
  steps?: unknown;
}

interface GeminiModelEntry {
  name?: unknown;
  supportedGenerationMethods?: unknown;
}

interface SanitizedStep {
  id: string;
  label: string;
  estimated_minutes: number;
}

interface BreakdownPayload {
  category: TaskCategory;
  mascot_opener: string;
  steps: SanitizedStep[];
}

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-retry-count, traceparent, tracestate, baggage',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const DEFAULT_PRIMARY_MODEL = 'gemini-3.5-flash-lite';
const DISALLOWED_MODEL_TOKENS = [
  'embedding',
  'imagen',
  'veo',
  'tts',
  'audio',
  'live',
  'robotics',
  'computer-use',
  'deep-research',
  'aqa',
  'gemma',
  'thinking-exp',
];

let cachedWorkingModel: string | null = null;

const SYSTEM_PROMPT = [
  'You are Tadstep, a calm, warm ADHD focus companion.',
  'Turn one task, scattered thought, or emotional feeling into 3 concrete, gentle, physical micro-steps.',
  'Rules:',
  '1. Always return 3 steps (or up to 4 if truly helpful). Step 1 must take 1 or 2 minutes maximum and be easy to begin right now.',
  '2. Every step must be a visible physical action tailored directly to what the user shared, even if their input is casual, vague, rambling, or emotional.',
  '3. Never refuse, lecture, or repeat the user input word-for-word inside quotation marks as a template.',
  '4. Use warm, brief, conversational English with zero guilt, zero urgency, and zero shame.',
  '5. Never use em dashes or en dashes. Use commas or periods instead.',
  '6. Return valid JSON matching the schema with keys: category, mascot_opener, steps (array of { label, estimated_minutes }).',
].join('\n');

const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    category: {
      type: 'STRING',
      enum: [...ALLOWED_CATEGORIES],
    },
    mascot_opener: {
      type: 'STRING',
    },
    steps: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          label: { type: 'STRING' },
          estimated_minutes: { type: 'INTEGER' },
        },
        required: ['label', 'estimated_minutes'],
      },
    },
  },
  required: ['category', 'mascot_opener', 'steps'],
};

function stripDashes(text: string): string {
  return text
    .replace(/\s*[\u2014\u2013]\s*/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripJsonFences(text: string): string {
  const trimmed = text.trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  return fenced ? fenced[1].trim() : trimmed;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      'Content-Type': 'application/json',
    },
  });
}

function sanitizePayload(raw: GeminiRawResponse): BreakdownPayload | null {
  const categoryCandidate = typeof raw.category === 'string' ? raw.category.trim() : '';
  const category: TaskCategory = (ALLOWED_CATEGORIES as readonly string[]).includes(
    categoryCandidate
  )
    ? (categoryCandidate as TaskCategory)
    : 'work';

  const openerRaw = typeof raw.mascot_opener === 'string' ? stripDashes(raw.mascot_opener) : '';
  const mascotOpener =
    openerRaw.length > 0
      ? openerRaw.slice(0, 140)
      : 'Big thoughts feel heavy. Let us shrink this down to one tiny start.';

  if (!Array.isArray(raw.steps)) {
    return null;
  }

  const sanitizedSteps: SanitizedStep[] = [];
  for (const item of raw.steps.slice(0, 5)) {
    if (!item || typeof item !== 'object') continue;
    const candidate = item as GeminiRawStep;
    const label = typeof candidate.label === 'string' ? stripDashes(candidate.label) : '';
    if (!label) continue;

    const rawMinutes =
      typeof candidate.estimated_minutes === 'number' && Number.isFinite(candidate.estimated_minutes)
        ? Math.round(candidate.estimated_minutes)
        : 2;

    const isFirst = sanitizedSteps.length === 0;
    const estimatedMinutes = isFirst
      ? Math.min(2, Math.max(1, rawMinutes))
      : Math.min(10, Math.max(1, rawMinutes));

    sanitizedSteps.push({
      id: `ai-step-${sanitizedSteps.length + 1}`,
      label: label.slice(0, 160),
      estimated_minutes: estimatedMinutes,
    });
  }

  if (sanitizedSteps.length === 0) {
    return null;
  }

  return {
    category,
    mascot_opener: mascotOpener,
    steps: sanitizedSteps,
  };
}

function scoreFlashModel(modelId: string): number {
  const lower = modelId.toLowerCase();
  if (!lower.startsWith('gemini-') || !lower.includes('flash')) return -1;
  if (DISALLOWED_MODEL_TOKENS.some((token) => lower.includes(token))) return -1;

  const versionMatch = /^gemini-(\d+)(?:\.(\d+))?/.exec(lower);
  const major = versionMatch ? Number.parseInt(versionMatch[1], 10) : 0;
  const minor = versionMatch && versionMatch[2] ? Number.parseInt(versionMatch[2], 10) : 0;

  let score = major * 1000 + minor * 100;
  if (lower.includes('flash-lite')) score += 60;
  if (!lower.includes('preview') && !lower.includes('exp')) score += 40;
  if (lower.includes('-latest')) score += 10;
  return score;
}

async function discoverFlashModel(
  geminiApiKey: string,
  excludeModel: string
): Promise<string | null> {
  try {
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models', {
      method: 'GET',
      headers: {
        'x-goog-api-key': geminiApiKey,
      },
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      return null;
    }

    const payload = (await res.json()) as { models?: GeminiModelEntry[] };
    const candidates: { id: string; score: number }[] = [];

    for (const entry of payload.models ?? []) {
      const rawName = typeof entry.name === 'string' ? entry.name : '';
      const id = rawName.replace(/^models\//, '').trim();
      if (!id || id === excludeModel) continue;

      const methods = Array.isArray(entry.supportedGenerationMethods)
        ? entry.supportedGenerationMethods
        : [];
      if (!methods.includes('generateContent')) continue;

      const score = scoreFlashModel(id);
      if (score > 0) {
        candidates.push({ id, score });
      }
    }

    candidates.sort((a, b) => b.score - a.score);
    return candidates[0]?.id ?? null;
  } catch {
    return null;
  }
}

async function requestGeminiBreakdown(
  geminiApiKey: string,
  model: string,
  task: string,
  mascotName: string,
  useResponseSchema: boolean
): Promise<Response> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  const generationConfig: Record<string, unknown> = {
    temperature: 0.4,
    responseMimeType: 'application/json',
  };
  if (useResponseSchema) {
    generationConfig.responseSchema = RESPONSE_SCHEMA;
  }

  return fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': geminiApiKey,
    },
    signal: AbortSignal.timeout(10000),
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: SYSTEM_PROMPT }],
      },
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: [
                `Coworker name: ${mascotName}`,
                `User thought or task: ${task}`,
                'Return JSON with category, a warm mascot_opener (max 18 words), and 3 concrete physical steps tailored to this exact thought, where Step 1 takes 1 to 2 minutes.',
              ].join('\n'),
            },
          ],
        },
      ],
      generationConfig,
    }),
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed. Use POST.' }, 405);
  }

  // Allow unauthenticated onboarding calls carrying the Supabase anon/publishable key or a user JWT.
  const apiKeyHeader = req.headers.get('apikey')?.trim() ?? '';
  const authHeader = req.headers.get('authorization')?.trim() ?? '';
  if (!apiKeyHeader && !authHeader) {
    return jsonResponse({ error: 'Missing Supabase API key.' }, 401);
  }

  let body: BreakdownRequestBody;
  try {
    body = (await req.json()) as BreakdownRequestBody;
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const rawTask = typeof body.task === 'string' ? stripDashes(body.task) : '';
  if (!rawTask) {
    return jsonResponse({ error: 'Please include a non-empty task string.' }, 400);
  }

  const task = rawTask.slice(0, 280);
  const mascotName =
    typeof body.mascotName === 'string' && body.mascotName.trim().length > 0
      ? stripDashes(body.mascotName).slice(0, 32)
      : 'Hazel';

  const geminiApiKey = Deno.env.get('GEMINI_API_KEY')?.trim();
  if (!geminiApiKey) {
    return jsonResponse({ error: 'AI breakdown service is not configured yet.' }, 503);
  }

  const configuredModel = Deno.env.get('GEMINI_MODEL')?.trim();
  let activeModel = configuredModel || cachedWorkingModel || DEFAULT_PRIMARY_MODEL;

  try {
    let response = await requestGeminiBreakdown(
      geminiApiKey,
      activeModel,
      task,
      mascotName,
      true
    );

    // Self-heal retired or unavailable model IDs by querying live models enabled on this API key.
    if (response.status === 404) {
      const discovered = await discoverFlashModel(geminiApiKey, activeModel);
      if (discovered) {
        activeModel = discovered;
        response = await requestGeminiBreakdown(
          geminiApiKey,
          activeModel,
          task,
          mascotName,
          true
        );
      }
    }

    // Retry once without responseSchema if a newer model version rejects OpenAPI schema constraints.
    if (response.status === 400) {
      response = await requestGeminiBreakdown(
        geminiApiKey,
        activeModel,
        task,
        mascotName,
        false
      );
    }

    if (!response.ok) {
      const errorSnippet = (await response.text()).slice(0, 220);
      console.error(
        `[break-down-task] Gemini model "${activeModel}" failed (${response.status}): ${errorSnippet}`
      );
      return jsonResponse(
        { error: `Upstream Gemini request failed with status ${response.status}.` },
        502
      );
    }

    cachedWorkingModel = activeModel;

    const geminiJson = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const rawText = geminiJson.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return jsonResponse({ error: 'Model returned an empty breakdown.' }, 502);
    }

    const parsed = JSON.parse(stripJsonFences(rawText)) as GeminiRawResponse;
    const sanitized = sanitizePayload(parsed);
    if (!sanitized) {
      return jsonResponse({ error: 'Model output did not contain valid steps.' }, 502);
    }

    return jsonResponse(sanitized, 200);
  } catch (error) {
    const isTimeout = error instanceof Error && error.name === 'TimeoutError';
    console.error('[break-down-task] Request error:', error instanceof Error ? error.message : 'unknown');
    return jsonResponse(
      {
        error: isTimeout
          ? 'Breakdown request timed out.'
          : 'Unable to generate breakdown right now.',
      },
      isTimeout ? 504 : 502
    );
  }
});
