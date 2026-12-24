import {
  createClient,
  FunctionsFetchError,
  FunctionsHttpError,
  FunctionsRelayError,
  type Session,
  type SupabaseClient,
  type User,
} from '@supabase/supabase-js';
import Storage from 'expo-sqlite/kv-store';
import { Platform } from 'react-native';

import type { AuthUser } from '@/store/useCompanionStore';

export interface AuthActionResult {
  ok: boolean;
  user?: AuthUser;
  needsEmailConfirmation?: boolean;
  message?: string;
}

export interface RequestSignupOtpParams {
  email: string;
  fullName: string;
}

export interface RequestSignupOtpResult {
  ok: boolean;
  expiresInSeconds?: number;
  retryAfterSeconds?: number;
  message?: string;
}

export interface VerifySignupOtpParams {
  email: string;
  fullName: string;
  password: string;
  otpCode: string;
}

export interface CurrentSessionResult {
  session: Session | null;
  user: AuthUser | null;
}

export interface DeleteAccountResult {
  ok: boolean;
  error?: string;
}

interface ParsedFunctionError {
  message: string;
  retryAfterSeconds?: number;
  status?: number;
}

const SERVER_UNREACHABLE_MESSAGE =
  'Unable to reach Tadstep servers right now. Please try again.';

const SERVER_UNREACHABLE_RESULT: AuthActionResult = {
  ok: false,
  message: SERVER_UNREACHABLE_MESSAGE,
};

const memoryAuthStorage = new Map<string, string>();

const authStorage = {
  getItem: async (key: string): Promise<string | null> => {
    if (Platform.OS === 'web') {
      if (typeof globalThis.localStorage !== 'undefined') {
        return globalThis.localStorage.getItem(key);
      }
      return memoryAuthStorage.get(key) ?? null;
    }
    return Storage.getItem(key);
  },
  setItem: async (key: string, value: string): Promise<void> => {
    if (Platform.OS === 'web') {
      if (typeof globalThis.localStorage !== 'undefined') {
        globalThis.localStorage.setItem(key, value);
        return;
      }
      memoryAuthStorage.set(key, value);
      return;
    }
    await Storage.setItem(key, value);
  },
  removeItem: async (key: string): Promise<void> => {
    if (Platform.OS === 'web') {
      if (typeof globalThis.localStorage !== 'undefined') {
        globalThis.localStorage.removeItem(key);
        return;
      }
      memoryAuthStorage.delete(key);
      return;
    }
    await Storage.removeItem(key);
  },
};

let supabaseClient: SupabaseClient | null = null;
let hasWarnedMissingSupabaseConfig = false;

function getMissingSupabaseEnvVars(): string[] {
  const missing: string[] = [];
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';
  const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '';
  const publishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ?? '';

  if (!url || !url.startsWith('http')) {
    missing.push('EXPO_PUBLIC_SUPABASE_URL');
  }
  if (!anonKey && !publishableKey) {
    missing.push('EXPO_PUBLIC_SUPABASE_ANON_KEY');
  }
  return missing;
}

function warnMissingSupabaseConfigOnce(): void {
  if (!__DEV__ || hasWarnedMissingSupabaseConfig) return;
  const missing = getMissingSupabaseEnvVars();
  if (missing.length === 0) return;
  hasWarnedMissingSupabaseConfig = true;
  console.warn(
    `[Tadstep Auth] Missing or invalid mobile env vars: ${missing.join(', ')}. Restart Metro with --clear after editing mobile/.env.`
  );
}

function logEdgeFunctionFailure(
  functionName: string,
  status: number | undefined,
  message: string
): void {
  if (!__DEV__) return;
  console.warn(
    `[Tadstep Auth] Edge Function "${functionName}" failed (status=${status ?? 'network'}): ${message}`
  );
}

function readSupabaseConfig(): { url: string; key: string } | null {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';
  const key =
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    '';

  if (!url || !key || !url.startsWith('http')) {
    warnMissingSupabaseConfigOnce();
    return null;
  }

  return { url, key };
}

export function isAuthConfigured(): boolean {
  return readSupabaseConfig() !== null;
}

function getSupabaseClient(): SupabaseClient | null {
  if (supabaseClient) {
    return supabaseClient;
  }

  const config = readSupabaseConfig();
  if (!config) {
    return null;
  }

  supabaseClient = createClient(config.url, config.key, {
    auth: {
      storage: authStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });

  return supabaseClient;
}

function formatAuthError(rawMessage: string | undefined, fallback: string): string {
  const clean = rawMessage?.replace(/\s*[\u2014\u2013]\s*/g, ', ').trim();
  return clean && clean.length > 0 ? clean : fallback;
}

function extractFullName(user: Pick<User, 'user_metadata'> | null | undefined): string | undefined {
  const raw = user?.user_metadata?.full_name ?? user?.user_metadata?.fullName;
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export async function extractEdgeFunctionError(
  error: unknown,
  fallback: string
): Promise<ParsedFunctionError> {
  if (error instanceof FunctionsHttpError) {
    const status =
      typeof error.context?.status === 'number' ? error.context.status : undefined;
    let rawText = '';

    // Read the response stream exactly once so Hermes/RN fetch never throws "Body already read".
    if (error.context && typeof error.context.text === 'function') {
      try {
        rawText = (await error.context.text()).trim();
      } catch {
        rawText = '';
      }
    }

    if (rawText.length > 0) {
      try {
        const payload = JSON.parse(rawText) as {
          error?: unknown;
          message?: unknown;
          retryAfterSeconds?: unknown;
        };
        const serverMessage =
          typeof payload?.error === 'string'
            ? payload.error
            : typeof payload?.message === 'string'
              ? payload.message
              : undefined;
        const retryAfterSeconds =
          typeof payload?.retryAfterSeconds === 'number' &&
          Number.isFinite(payload.retryAfterSeconds) &&
          payload.retryAfterSeconds > 0
            ? Math.ceil(payload.retryAfterSeconds)
            : undefined;

        if (serverMessage && serverMessage.trim().length > 0) {
          return {
            message: formatAuthError(serverMessage, fallback),
            retryAfterSeconds,
            status,
          };
        }
      } catch {
        if (!rawText.startsWith('<') && rawText.length <= 220) {
          return {
            message: formatAuthError(rawText, fallback),
            status,
          };
        }
      }
    }

    return { message: fallback, status };
  }

  if (error instanceof FunctionsRelayError || error instanceof FunctionsFetchError) {
    return { message: SERVER_UNREACHABLE_MESSAGE };
  }

  if (error instanceof Error) {
    return { message: formatAuthError(error.message, fallback) };
  }

  return { message: fallback };
}

export async function requestSignupOtp(
  params: RequestSignupOtpParams
): Promise<RequestSignupOtpResult> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      ok: false,
      message: SERVER_UNREACHABLE_MESSAGE,
    };
  }

  const normalizedEmail = params.email.trim().toLowerCase();
  const trimmedFullName = params.fullName.trim().replace(/\s+/g, ' ');

  try {
    const { data, error } = await client.functions.invoke('send-signup-otp', {
      body: {
        email: normalizedEmail,
        fullName: trimmedFullName,
      },
    });

    if (error) {
      const parsed = await extractEdgeFunctionError(error, SERVER_UNREACHABLE_MESSAGE);
      logEdgeFunctionFailure('send-signup-otp', parsed.status, parsed.message);
      return {
        ok: false,
        message: parsed.message,
        retryAfterSeconds: parsed.retryAfterSeconds,
      };
    }

    const payload = data as { ok?: unknown; expiresInSeconds?: unknown; error?: unknown } | null;
    if (!payload?.ok) {
      const message = formatAuthError(
        typeof payload?.error === 'string' ? payload.error : undefined,
        SERVER_UNREACHABLE_MESSAGE
      );
      logEdgeFunctionFailure('send-signup-otp', 200, message);
      return {
        ok: false,
        message,
      };
    }

    return {
      ok: true,
      expiresInSeconds:
        typeof payload.expiresInSeconds === 'number' ? payload.expiresInSeconds : 600,
    };
  } catch (err) {
    const parsed = await extractEdgeFunctionError(err, SERVER_UNREACHABLE_MESSAGE);
    logEdgeFunctionFailure('send-signup-otp', parsed.status, parsed.message);
    return {
      ok: false,
      message: SERVER_UNREACHABLE_MESSAGE,
    };
  }
}

export async function verifySignupOtpAndCreateAccount(
  params: VerifySignupOtpParams
): Promise<AuthActionResult> {
  const client = getSupabaseClient();
  if (!client) {
    return SERVER_UNREACHABLE_RESULT;
  }

  const normalizedEmail = params.email.trim().toLowerCase();
  const trimmedFullName = params.fullName.trim().replace(/\s+/g, ' ');
  const trimmedOtp = params.otpCode.trim();

  try {
    const { data, error } = await client.functions.invoke('verify-signup-otp', {
      body: {
        email: normalizedEmail,
        fullName: trimmedFullName,
        password: params.password,
        otpCode: trimmedOtp,
      },
    });

    if (error) {
      const parsed = await extractEdgeFunctionError(
        error,
        'Could not verify your code right now. Please try again.'
      );
      logEdgeFunctionFailure('verify-signup-otp', parsed.status, parsed.message);
      return {
        ok: false,
        message: parsed.message,
      };
    }

    const payload = data as { ok?: unknown; userId?: unknown; error?: unknown } | null;
    if (!payload?.ok) {
      const message = formatAuthError(
        typeof payload?.error === 'string' ? payload.error : undefined,
        'Could not verify your code right now. Please try again.'
      );
      logEdgeFunctionFailure('verify-signup-otp', 200, message);
      return {
        ok: false,
        message,
      };
    }

    const { data: signInData, error: signInError } = await client.auth.signInWithPassword({
      email: normalizedEmail,
      password: params.password,
    });

    if (signInError || !signInData.user) {
      const message = formatAuthError(
        signInError?.message,
        'Your account was verified, but sign-in could not finish right now. Try logging in with your password.'
      );
      logEdgeFunctionFailure('verify-signup-otp:signInWithPassword', signInError?.status, message);
      return {
        ok: false,
        message,
      };
    }

    const resolvedName = extractFullName(signInData.user) ?? trimmedFullName;
    return {
      ok: true,
      user: {
        id: signInData.user.id,
        email: signInData.user.email ?? normalizedEmail,
        ...(resolvedName ? { fullName: resolvedName } : {}),
      },
    };
  } catch (err) {
    const parsed = await extractEdgeFunctionError(err, SERVER_UNREACHABLE_MESSAGE);
    logEdgeFunctionFailure('verify-signup-otp', parsed.status, parsed.message);
    return SERVER_UNREACHABLE_RESULT;
  }
}

export async function signUpWithEmail(
  email: string,
  password: string
): Promise<AuthActionResult> {
  const client = getSupabaseClient();
  if (!client) {
    return SERVER_UNREACHABLE_RESULT;
  }

  const normalizedEmail = email.trim().toLowerCase();

  try {
    const { data, error } = await client.auth.signUp({
      email: normalizedEmail,
      password,
    });

    if (error) {
      return {
        ok: false,
        message: formatAuthError(error.message, 'Could not create your account right now.'),
      };
    }

    if (!data.user) {
      return SERVER_UNREACHABLE_RESULT;
    }

    const resolvedName = extractFullName(data.user);
    return {
      ok: true,
      user: {
        id: data.user.id,
        email: data.user.email ?? normalizedEmail,
        ...(resolvedName ? { fullName: resolvedName } : {}),
      },
      needsEmailConfirmation: !data.session,
      message: data.session
        ? undefined
        : 'Account created. Check your inbox later to confirm your email.',
    };
  } catch {
    return SERVER_UNREACHABLE_RESULT;
  }
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<AuthActionResult> {
  const client = getSupabaseClient();
  if (!client) {
    return SERVER_UNREACHABLE_RESULT;
  }

  const normalizedEmail = email.trim().toLowerCase();

  try {
    const { data, error } = await client.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (error) {
      return {
        ok: false,
        message: formatAuthError(error.message, 'Check your email and password and try again.'),
      };
    }

    if (!data.user) {
      return {
        ok: false,
        message: 'Could not find an active account for those credentials.',
      };
    }

    const resolvedName = extractFullName(data.user);
    return {
      ok: true,
      user: {
        id: data.user.id,
        email: data.user.email ?? normalizedEmail,
        ...(resolvedName ? { fullName: resolvedName } : {}),
      },
    };
  } catch {
    return SERVER_UNREACHABLE_RESULT;
  }
}

export async function deleteCurrentAccount(): Promise<DeleteAccountResult> {
  if (!isAuthConfigured()) {
    return {
      ok: false,
      error: SERVER_UNREACHABLE_MESSAGE,
    };
  }

  const client = getSupabaseClient();
  if (!client) {
    return {
      ok: false,
      error: SERVER_UNREACHABLE_MESSAGE,
    };
  }

  let session: Session | null = null;
  try {
    const { data: refreshed } = await client.auth.refreshSession();
    session = refreshed?.session ?? null;
  } catch {
    session = null;
  }

  if (!session) {
    try {
      const { data: current } = await client.auth.getSession();
      session = current?.session ?? null;
    } catch {
      session = null;
    }
  }

  if (!session?.access_token) {
    return {
      ok: false,
      error: 'Please log in again before deleting your account.',
    };
  }

  try {
    const { data, error } = await client.functions.invoke('delete-account', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    });

    if (error) {
      const parsed = await extractEdgeFunctionError(
        error,
        'Unable to delete account right now. Please try again.'
      );
      logEdgeFunctionFailure('delete-account', parsed.status, parsed.message);
      return {
        ok: false,
        error: parsed.message,
      };
    }

    const payload = data as { ok?: unknown; error?: unknown } | null;
    if (!payload?.ok) {
      const message = formatAuthError(
        typeof payload?.error === 'string' ? payload.error : undefined,
        'Unable to delete account right now. Please try again.'
      );
      logEdgeFunctionFailure('delete-account', 200, message);
      return {
        ok: false,
        error: message,
      };
    }

    try {
      await client.auth.signOut({ scope: 'local' });
    } catch {
      // Proceed even if local session teardown fails after server deletion.
    }

    return { ok: true };
  } catch (err) {
    const parsed = await extractEdgeFunctionError(err, SERVER_UNREACHABLE_MESSAGE);
    logEdgeFunctionFailure('delete-account', parsed.status, parsed.message);
    return {
      ok: false,
      error: parsed.message,
    };
  }
}

export async function signOutUser(): Promise<{ ok: boolean; message?: string }> {
  const client = getSupabaseClient();
  if (!client) {
    return { ok: true };
  }

  try {
    const { error } = await client.auth.signOut();
    if (error) {
      return {
        ok: false,
        message: formatAuthError(error.message, 'Could not sign out cleanly right now.'),
      };
    }
    return { ok: true };
  } catch {
    return {
      ok: false,
      message: 'Could not sign out right now.',
    };
  }
}

export async function getCurrentSession(): Promise<CurrentSessionResult> {
  const client = getSupabaseClient();
  if (!client) {
    return { session: null, user: null };
  }

  try {
    const { data, error } = await client.auth.getSession();
    if (error || !data.session?.user) {
      return { session: null, user: null };
    }

    const resolvedName = extractFullName(data.session.user);
    return {
      session: data.session,
      user: {
        id: data.session.user.id,
        email: data.session.user.email ?? '',
        ...(resolvedName ? { fullName: resolvedName } : {}),
      },
    };
  } catch {
    return { session: null, user: null };
  }
}
