import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';

interface VerifyOtpRequestBody {
  email?: unknown;
  fullName?: unknown;
  password?: unknown;
  otpCode?: unknown;
}

interface SignupOtpRow {
  id: string;
  email: string;
  full_name: string;
  otp_hash: string;
  expires_at: string;
  attempts: number;
  verified_at: string | null;
}

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-retry-count, traceparent, tracestate, baggage',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_PATTERN = /^\d{6}$/;
const MAX_ATTEMPTS = 5;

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

async function hashOtp(otp: string, normalizedEmail: string): Promise<string> {
  const pepper = Deno.env.get('OTP_PEPPER')?.trim() || 'tadstep-otp';
  const payload = `${otp}:${normalizedEmail}:${pepper}`;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(payload));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

function constantTimeEqual(a: string, b: string): boolean {
  const encoder = new TextEncoder();
  const bytesA = encoder.encode(a);
  const bytesB = encoder.encode(b);
  const maxLength = Math.max(bytesA.length, bytesB.length);
  let diff = bytesA.length ^ bytesB.length;

  for (let i = 0; i < maxLength; i++) {
    diff |= (bytesA[i] ?? 0) ^ (bytesB[i] ?? 0);
  }

  return diff === 0;
}

function isAlreadyRegisteredError(error: {
  message?: string;
  code?: string;
}): boolean {
  if (error.code === 'email_exists' || error.code === 'user_already_exists') {
    return true;
  }
  if (!error.message) return false;
  return /already\s+(been\s+)?registered|already\s+exists|duplicate/i.test(error.message);
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed. Use POST.' }, 405);
  }

  let body: VerifyOtpRequestBody;
  try {
    body = (await req.json()) as VerifyOtpRequestBody;
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const normalizedEmail =
    typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const trimmedFullName =
    typeof body.fullName === 'string'
      ? body.fullName.trim().replace(/\s+/g, ' ')
      : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const otpCode = typeof body.otpCode === 'string' ? body.otpCode.trim() : '';

  if (!normalizedEmail || normalizedEmail.length > 254 || !EMAIL_PATTERN.test(normalizedEmail)) {
    return jsonResponse({ error: 'Please enter a valid email address.' }, 400);
  }

  if (trimmedFullName.length < 2 || trimmedFullName.length > 60) {
    return jsonResponse(
      { error: 'Please enter your full name (2 to 60 characters).' },
      400
    );
  }

  if (password.length < 8 || password.length > 128) {
    return jsonResponse(
      { error: 'Password must be at least 8 characters long.' },
      400
    );
  }

  if (!OTP_PATTERN.test(otpCode)) {
    return jsonResponse(
      { error: 'Please enter the 6-digit verification code from your email.' },
      400
    );
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')?.trim();
  const serviceRoleKey = getServiceRoleKey();

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(
      { error: 'Verification service is not configured right now. Please try again later.' },
      503
    );
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  const { data: otpRow, error: fetchError } = await supabaseAdmin
    .from('signup_otps')
    .select('id, email, full_name, otp_hash, expires_at, attempts, verified_at')
    .eq('email', normalizedEmail)
    .is('verified_at', null)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle<SignupOtpRow>();

  if (fetchError) {
    return jsonResponse(
      { error: 'Unable to verify your code right now. Please try again.' },
      500
    );
  }

  if (!otpRow) {
    return jsonResponse(
      { error: 'No active verification code found. Please request a new one.' },
      400
    );
  }

  if (otpRow.attempts >= MAX_ATTEMPTS) {
    return jsonResponse(
      { error: 'Too many incorrect attempts. Please request a new code.' },
      400
    );
  }

  if (new Date(otpRow.expires_at).getTime() <= Date.now()) {
    return jsonResponse(
      { error: 'This code has expired. Please request a new one.' },
      400
    );
  }

  const computedHash = await hashOtp(otpCode, normalizedEmail);
  const hashMatches = constantTimeEqual(computedHash, otpRow.otp_hash);

  if (!hashMatches) {
    await supabaseAdmin
      .from('signup_otps')
      .update({ attempts: otpRow.attempts + 1 })
      .eq('id', otpRow.id);

    return jsonResponse(
      { error: 'Invalid verification code. Please check and try again.' },
      400
    );
  }

  const { data: created, error: createError } =
    await supabaseAdmin.auth.admin.createUser({
      email: normalizedEmail,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: trimmedFullName,
      },
    });

  if (createError) {
    if (isAlreadyRegisteredError(createError)) {
      return jsonResponse(
        { error: 'An account with this email already exists. Try logging in instead.' },
        409
      );
    }

    const sanitizedMessage =
      createError.message?.replace(/\s*[\u2014\u2013]\s*/g, ', ').trim() ||
      'Unable to create your account right now. Please try again.';
    return jsonResponse({ error: sanitizedMessage }, 400);
  }

  if (!created.user) {
    return jsonResponse(
      { error: 'Unable to complete account creation right now. Please try again.' },
      500
    );
  }

  await supabaseAdmin
    .from('signup_otps')
    .update({ verified_at: new Date().toISOString() })
    .eq('id', otpRow.id);

  return jsonResponse({ ok: true, userId: created.user.id }, 200);
});
