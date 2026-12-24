import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';

interface SendOtpRequestBody {
  email?: unknown;
  fullName?: unknown;
}

interface ExistingOtpRow {
  id: string;
  created_at: string;
}

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-retry-count, traceparent, tracestate, baggage',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RATE_LIMIT_MS = 60 * 1000;
const OTP_TTL_SECONDS = 600;
const OTP_TTL_MS = OTP_TTL_SECONDS * 1000;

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

function generateSixDigitOtp(): string {
  const maxUnbiased = Math.floor(0x1_0000_0000 / 1_000_000) * 1_000_000;
  const buffer = new Uint32Array(1);
  let value = 0;

  do {
    crypto.getRandomValues(buffer);
    value = buffer[0];
  } while (value >= maxUnbiased);

  return String(value % 1_000_000).padStart(6, '0');
}

async function hashOtp(otp: string, normalizedEmail: string): Promise<string> {
  const pepper = Deno.env.get('OTP_PEPPER')?.trim() || 'tadstep-otp';
  const payload = `${otp}:${normalizedEmail}:${pepper}`;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(payload));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function buildOtpEmailHtml(fullName: string, otp: string): string {
  const safeName = escapeHtml(fullName);
  const spacedOtp = otp.split('').join(' ');

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Your Tadstep verification code</title>
  </head>
  <body style="margin:0;padding:24px;background-color:#FAF6F0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#2E2620;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;margin:0 auto;background-color:#FFFFFF;border:1px solid #E8DFD3;border-radius:20px;">
      <tr>
        <td style="padding:32px 28px;">
          <p style="margin:0 0 8px 0;font-size:13px;font-weight:600;letter-spacing:0.04em;text-transform:uppercase;color:#4B6E56;">
            Tadstep
          </p>
          <h1 style="margin:0 0 14px 0;font-size:24px;line-height:1.25;font-weight:600;color:#2E2620;">
            Confirm your email, ${safeName}
          </h1>
          <p style="margin:0 0 24px 0;font-size:15px;line-height:1.6;color:#6E6054;">
            Enter this 6-digit code in Tadstep to finish setting up your account. Your code expires in 10 minutes.
          </p>
          <div style="margin:0 0 24px 0;padding:20px 16px;background-color:#FAF6F0;border:1px solid #E8DFD3;border-radius:14px;text-align:center;">
            <span style="display:inline-block;font-size:32px;line-height:1.2;font-weight:700;letter-spacing:0.18em;color:#2E2620;font-variant-numeric:tabular-nums;">
              ${spacedOtp}
            </span>
          </div>
          <p style="margin:0;font-size:13px;line-height:1.6;color:#6E6054;">
            If you did not request this code, you can safely ignore this email.
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function buildOtpEmailText(fullName: string, otp: string): string {
  return [
    `Hi ${fullName},`,
    '',
    `Your Tadstep verification code is: ${otp}`,
    '',
    'Enter this code in the Tadstep app to finish setting up your account. It expires in 10 minutes.',
    '',
    'If you did not request this code, you can safely ignore this email.',
  ].join('\n');
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed. Use POST.' }, 405);
  }

  let body: SendOtpRequestBody;
  try {
    body = (await req.json()) as SendOtpRequestBody;
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const normalizedEmail =
    typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const trimmedFullName =
    typeof body.fullName === 'string'
      ? body.fullName.trim().replace(/\s+/g, ' ')
      : '';

  if (!normalizedEmail || normalizedEmail.length > 254 || !EMAIL_PATTERN.test(normalizedEmail)) {
    return jsonResponse({ error: 'Please enter a valid email address.' }, 400);
  }

  if (trimmedFullName.length < 2 || trimmedFullName.length > 60) {
    return jsonResponse(
      { error: 'Please enter your full name (2 to 60 characters).' },
      400
    );
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')?.trim();
  const serviceRoleKey = getServiceRoleKey();
  const resendApiKey = Deno.env.get('RESEND_API_KEY')?.trim();

  if (!supabaseUrl || !serviceRoleKey || !resendApiKey) {
    return jsonResponse(
      { error: 'Unable to send verification codes right now. Please try again later.' },
      503
    );
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  const { data: isRegistered, error: rpcError } = await supabaseAdmin.rpc(
    'is_email_registered',
    { p_email: normalizedEmail }
  );

  if (rpcError) {
    return jsonResponse(
      { error: 'Unable to verify account availability right now. Please try again.' },
      500
    );
  }

  if (isRegistered === true) {
    return jsonResponse(
      { error: 'An account with this email already exists. Try logging in instead.' },
      409
    );
  }

  const { data: recentRow, error: recentError } = await supabaseAdmin
    .from('signup_otps')
    .select('id, created_at')
    .eq('email', normalizedEmail)
    .is('verified_at', null)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle<ExistingOtpRow>();

  if (recentError) {
    return jsonResponse(
      { error: 'Unable to process verification request right now. Please try again.' },
      500
    );
  }

  if (recentRow) {
    const elapsedMs = Date.now() - new Date(recentRow.created_at).getTime();
    if (elapsedMs >= 0 && elapsedMs < RATE_LIMIT_MS) {
      const retryAfterSeconds = Math.max(1, Math.ceil((RATE_LIMIT_MS - elapsedMs) / 1000));
      return jsonResponse(
        {
          error: 'Please wait a moment before requesting a new code.',
          retryAfterSeconds,
        },
        429
      );
    }
  }

  const otp = generateSixDigitOtp();
  const otpHash = await hashOtp(otp, normalizedEmail);
  const expiresAtIso = new Date(Date.now() + OTP_TTL_MS).toISOString();

  await supabaseAdmin
    .from('signup_otps')
    .delete()
    .eq('email', normalizedEmail)
    .is('verified_at', null);

  const { data: insertedRow, error: insertError } = await supabaseAdmin
    .from('signup_otps')
    .insert({
      email: normalizedEmail,
      full_name: trimmedFullName,
      otp_hash: otpHash,
      expires_at: expiresAtIso,
      attempts: 0,
    })
    .select('id')
    .single<{ id: string }>();

  if (insertError || !insertedRow) {
    return jsonResponse(
      { error: 'Unable to create verification code right now. Please try again.' },
      500
    );
  }

  const fromEmail =
    Deno.env.get('RESEND_FROM_EMAIL')?.trim() || 'Tadstep <onboarding@resend.dev>';

  try {
    const resendResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        from: fromEmail,
        to: [normalizedEmail],
        subject: `Your Tadstep verification code: ${otp}`,
        html: buildOtpEmailHtml(trimmedFullName, otp),
        text: buildOtpEmailText(trimmedFullName, otp),
      }),
    });

    if (!resendResponse.ok) {
      await supabaseAdmin.from('signup_otps').delete().eq('id', insertedRow.id);
      return jsonResponse(
        { error: 'Unable to send verification email right now. Please try again.' },
        502
      );
    }
  } catch {
    await supabaseAdmin.from('signup_otps').delete().eq('id', insertedRow.id);
    return jsonResponse(
      { error: 'Unable to send verification email right now. Please try again.' },
      502
    );
  }

  return jsonResponse({ ok: true, expiresInSeconds: OTP_TTL_SECONDS }, 200);
});
