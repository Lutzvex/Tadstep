import Constants from 'expo-constants';
import { Platform } from 'react-native';

export interface VoicePermissionStatus {
  granted: boolean;
  canAskAgain: boolean;
  status: string;
}

export interface VoiceEventHandlers {
  onStart?: () => void;
  onEnd?: () => void;
  onResult?: (transcript: string, isFinal: boolean) => void;
  onError?: (code: string, message?: string) => void;
}

interface NativeEventSubscription {
  remove: () => void;
}

interface NativePermissionResponse {
  granted?: boolean;
  canAskAgain?: boolean;
  status?: string;
}

interface NativeResultEvent {
  isFinal?: boolean;
  results?: { transcript?: string }[];
}

interface NativeErrorEvent {
  error?: string;
  message?: string;
}

interface NativeSpeechRecognitionOptions {
  lang?: string;
  interimResults?: boolean;
  continuous?: boolean;
  addsPunctuation?: boolean;
}

interface SpeechRecognitionModuleLike {
  isRecognitionAvailable: () => boolean;
  getPermissionsAsync: () => Promise<NativePermissionResponse>;
  requestPermissionsAsync: () => Promise<NativePermissionResponse>;
  start: (options: NativeSpeechRecognitionOptions) => void;
  stop: () => void;
  abort: () => void;
  addListener: (
    eventName: 'start' | 'end' | 'result' | 'error',
    listener: (event: unknown) => void
  ) => NativeEventSubscription;
}

const UNAVAILABLE_PERMISSION: VoicePermissionStatus = {
  granted: false,
  canAskAgain: false,
  status: 'unavailable',
};

let memoizedModule: SpeechRecognitionModuleLike | null | undefined;

function isExpoGoClient(): boolean {
  return Constants.executionEnvironment === 'storeClient';
}

// Lazily load and memoize the native module only outside Expo Go and web to avoid missing-module warnings.
function getSpeechRecognitionModule(): SpeechRecognitionModuleLike | null {
  if (memoizedModule !== undefined) {
    return memoizedModule;
  }

  if (Platform.OS === 'web' || isExpoGoClient()) {
    memoizedModule = null;
    return null;
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pkg = require('expo-speech-recognition') as {
      ExpoSpeechRecognitionModule?: SpeechRecognitionModuleLike;
    };
    memoizedModule = pkg?.ExpoSpeechRecognitionModule ?? null;
    return memoizedModule;
  } catch {
    memoizedModule = null;
    return null;
  }
}

export function isVoiceInputSupported(): boolean {
  const mod = getSpeechRecognitionModule();
  if (!mod) {
    return false;
  }

  try {
    return Boolean(mod.isRecognitionAvailable());
  } catch {
    return false;
  }
}

export async function getVoicePermissionStatus(): Promise<VoicePermissionStatus> {
  const mod = getSpeechRecognitionModule();
  if (!mod) {
    return UNAVAILABLE_PERMISSION;
  }

  try {
    const response = await mod.getPermissionsAsync();
    return {
      granted: Boolean(response?.granted),
      canAskAgain: Boolean(response?.canAskAgain),
      status: typeof response?.status === 'string' ? response.status : 'undetermined',
    };
  } catch {
    return UNAVAILABLE_PERMISSION;
  }
}

export async function requestVoicePermission(): Promise<VoicePermissionStatus> {
  const mod = getSpeechRecognitionModule();
  if (!mod) {
    return UNAVAILABLE_PERMISSION;
  }

  try {
    const response = await mod.requestPermissionsAsync();
    return {
      granted: Boolean(response?.granted),
      canAskAgain: Boolean(response?.canAskAgain),
      status: typeof response?.status === 'string' ? response.status : 'denied',
    };
  } catch {
    return UNAVAILABLE_PERMISSION;
  }
}

export function subscribeVoiceEvents(handlers: VoiceEventHandlers): () => void {
  const mod = getSpeechRecognitionModule();
  if (!mod) {
    return () => {};
  }

  const subscriptions: NativeEventSubscription[] = [];

  try {
    if (handlers.onStart) {
      const startHandler = handlers.onStart;
      subscriptions.push(
        mod.addListener('start', () => {
          startHandler();
        })
      );
    }

    if (handlers.onEnd) {
      const endHandler = handlers.onEnd;
      subscriptions.push(
        mod.addListener('end', () => {
          endHandler();
        })
      );
    }

    if (handlers.onResult) {
      const resultHandler = handlers.onResult;
      subscriptions.push(
        mod.addListener('result', (rawEvent) => {
          const event = (rawEvent ?? {}) as NativeResultEvent;
          const transcript =
            typeof event.results?.[0]?.transcript === 'string'
              ? event.results[0].transcript
              : '';
          resultHandler(transcript, Boolean(event.isFinal));
        })
      );
    }

    if (handlers.onError) {
      const errorHandler = handlers.onError;
      subscriptions.push(
        mod.addListener('error', (rawEvent) => {
          const event = (rawEvent ?? {}) as NativeErrorEvent;
          const code = typeof event.error === 'string' ? event.error : 'unknown';
          const message = typeof event.message === 'string' ? event.message : undefined;
          errorHandler(code, message);
        })
      );
    }
  } catch {
    for (const sub of subscriptions) {
      try {
        sub.remove();
      } catch {
        // Ignore partial cleanup errors.
      }
    }
    return () => {};
  }

  let cleanedUp = false;
  return () => {
    if (cleanedUp) return;
    cleanedUp = true;
    for (const sub of subscriptions) {
      try {
        sub.remove();
      } catch {
        // Ignore teardown errors when native recognizer is already released.
      }
    }
  };
}

export function startVoiceListening(lang = 'en-US'): boolean {
  const mod = getSpeechRecognitionModule();
  if (!mod) {
    return false;
  }

  try {
    mod.start({
      lang,
      interimResults: true,
      continuous: false,
      addsPunctuation: true,
    });
    return true;
  } catch {
    return false;
  }
}

export function stopVoiceListening(): void {
  const mod = getSpeechRecognitionModule();
  if (!mod) return;
  try {
    mod.stop();
  } catch {
    // Ignore stop errors if no session is active.
  }
}

export function abortVoiceListening(): void {
  const mod = getSpeechRecognitionModule();
  if (!mod) return;
  try {
    mod.abort();
  } catch {
    // Ignore abort errors if recognizer is already inactive.
  }
}
