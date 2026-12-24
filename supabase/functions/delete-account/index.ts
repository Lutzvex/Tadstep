import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-retry-count, traceparent, tracestate, baggage',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      'Content-Type': 'application/json',
    },
  });
}

function getServiceRoleKey(): string | null {
  const legacyKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')?.trim();
  if (legacyKey) return legacyKey;

  const secretKeysRaw = Deno.env.get('SUPABASE_SECRET_KEYS')?.trim();
  if (secretKeysRaw) {
    try {
      const parsed = JSON.parse(secretKeysRaw) as Record<string, unknown>;
      if (typeof parsed.default === 'string' && parsed.default.trim().length > 0) {
        return parsed.default.trim();
      }
    } catch {
      return null;
    }
  }

  return null;
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.get('Authorization')?.trim();
  if (!header) return null;
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  const token = match[1].trim();
  return token.length > 0 ? token : null;
}

function escapeIlikePattern(value: string): string {
  return value.replace(/([%_\\])/g, '\\$1');
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed. Use POST.' }, 405);
  }

  const token = extractBearerToken(req);
  if (!token) {
    return jsonResponse({ error: 'Authentication required.' }, 401);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')?.trim();
  const serviceRoleKey = getServiceRoleKey();

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(
      { error: 'Unable to delete account right now. Please try again.' },
      503
    );
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  // Derive the account strictly from the verified JWT, never from request body fields.
  const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token);
  if (userError || !userData?.user) {
    return jsonResponse(
      { error: 'Invalid or expired session. Please log in again.' },
      401
    );
  }

  const user = userData.user;

  if (user.email && user.email.trim().length > 0) {
    const normalizedEmail = user.email.trim().toLowerCase();
    await supabaseAdmin
      .from('signup_otps')
      .delete()
      .ilike('email', escapeIlikePattern(normalizedEmail));
  }

  const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(user.id);
  if (deleteError) {
    return jsonResponse(
      { error: 'Unable to delete account right now. Please try again.' },
      500
    );
  }

  return jsonResponse({ ok: true }, 200);
});
