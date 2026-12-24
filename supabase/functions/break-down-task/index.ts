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

const SYSTEM_PROMPT = [
  'You are Tadstep, a calm, warm ADHD focus companion.',
  'Break one overwhelming task into 3 to 5 tiny, concrete, physical micro-steps.',
  'Rules:',
  '1. Step 1 must strictly take 1 or 2 minutes maximum and be easy to start immediately.',
  '2. Every step must describe a visible physical action, never vague planning advice.',
  '3. Use warm, brief, conversational English with zero guilt, zero urgency, and zero shame.',
  '4. Never use em dashes or en dashes. Use commas or periods instead.',
  '5. Return valid JSON matching the provided schema only.',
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
      : 'Big tasks feel heavy. Let us shrink this down to one tiny start.';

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

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed. Use POST.' }, 405);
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

  const task = rawTask.slice(0, 160);
  const mascotName =
    typeof body.mascotName === 'string' && body.mascotName.trim().length > 0
      ? stripDashes(body.mascotName).slice(0, 32)
      : 'Hazel';

  const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
  if (!geminiApiKey) {
    return jsonResponse({ error: 'AI breakdown service is not configured yet.' }, 503);
  }

  const model = Deno.env.get('GEMINI_MODEL') || 'gemini-2.5-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': geminiApiKey,
      },
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: SYSTEM_PROMPT }],
        },
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Coworker name: ${mascotName}\nTask the user is avoiding: "${task}"\nReturn a calm mascot_opener (max 18 words) and 3 to 5 tiny physical steps where Step 1 takes 1 to 2 minutes.`,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.4,
          responseMimeType: 'application/json',
          responseSchema: RESPONSE_SCHEMA,
        },
      }),
    });

    if (!response.ok) {
      return jsonResponse(
        { error: `Upstream Gemini request failed with status ${response.status}.` },
        502
      );
    }

    const geminiJson = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const rawText = geminiJson.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return jsonResponse({ error: 'Model returned an empty breakdown.' }, 502);
    }

    const parsed = JSON.parse(rawText) as GeminiRawResponse;
    const sanitized = sanitizePayload(parsed);
    if (!sanitized) {
      return jsonResponse({ error: 'Model output did not contain valid steps.' }, 502);
    }

    return jsonResponse(sanitized, 200);
  } catch (error) {
    const isTimeout = error instanceof Error && error.name === 'TimeoutError';
    return jsonResponse(
      { error: isTimeout ? 'Breakdown request timed out.' : 'Unable to generate breakdown right now.' },
      isTimeout ? 504 : 502
    );
  }
});
