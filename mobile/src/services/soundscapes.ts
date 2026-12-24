import {
  createAudioPlayer,
  setAudioModeAsync,
  type AudioPlayer,
  type AudioSource,
} from 'expo-audio';
import { Platform } from 'react-native';

import type { SoundscapeId } from '@/store/useCompanionStore';

export type PlayableSoundscapeId = Exclude<SoundscapeId, 'none'>;

export interface SoundscapeOption {
  id: SoundscapeId;
  label: string;
  requiresPro: boolean;
}

export const SOUNDSCAPE_OPTIONS: readonly SoundscapeOption[] = [
  { id: 'none', label: 'Off', requiresPro: false },
  { id: 'brown_noise', label: 'Brown Noise', requiresPro: false },
  { id: 'soft_rain', label: 'Soft Rain', requiresPro: true },
  { id: 'cozy_cafe', label: 'Cozy Cafe', requiresPro: true },
];

const SOUNDSCAPE_SOURCES: Record<PlayableSoundscapeId, AudioSource> = {
  brown_noise: require('@/assets/audio/brown-noise.wav') as AudioSource,
  soft_rain: require('@/assets/audio/soft-rain.wav') as AudioSource,
  cozy_cafe: require('@/assets/audio/cozy-cafe.wav') as AudioSource,
};

let audioModeConfigured = false;
let activePlayer: AudioPlayer | null = null;
let activeTrackId: SoundscapeId = 'none';
let transitionToken = 0;

export function isProSoundscape(id: SoundscapeId): boolean {
  return id === 'soft_rain' || id === 'cozy_cafe';
}

export async function ensureSoundscapeAudioMode(): Promise<void> {
  if (audioModeConfigured || Platform.OS === 'web') {
    return;
  }

  try {
    await setAudioModeAsync({
      playsInSilentMode: true,
      interruptionMode: 'mixWithOthers',
      allowsRecording: false,
    });
    audioModeConfigured = true;
  } catch {
    // Allow graceful fallback if audio mode configuration is unavailable in the host runtime.
  }
}

function disposeActivePlayer(): void {
  if (!activePlayer) return;
  const player = activePlayer;
  activePlayer = null;
  activeTrackId = 'none';

  try {
    player.pause();
  } catch {
    // Ignore pause failures during teardown.
  }
  try {
    player.remove();
  } catch {
    // Ignore release failures during teardown.
  }
}

export async function playSoundscape(id: SoundscapeId): Promise<void> {
  transitionToken += 1;
  const currentToken = transitionToken;

  if (id === 'none') {
    disposeActivePlayer();
    return;
  }

  await ensureSoundscapeAudioMode();
  if (currentToken !== transitionToken) {
    return;
  }

  if (activePlayer && activeTrackId === id) {
    try {
      activePlayer.loop = true;
      activePlayer.play();
      return;
    } catch {
      disposeActivePlayer();
    }
  } else {
    disposeActivePlayer();
  }

  try {
    const player = createAudioPlayer(SOUNDSCAPE_SOURCES[id], {
      updateInterval: 1000,
    });

    if (currentToken !== transitionToken) {
      try {
        player.remove();
      } catch {
        // Ignore teardown errors when superseded by a newer transition.
      }
      return;
    }

    player.loop = true;
    player.volume = 0.85;
    player.play();

    activePlayer = player;
    activeTrackId = id;
  } catch {
    disposeActivePlayer();
  }
}

export function pauseSoundscape(): void {
  transitionToken += 1;
  if (!activePlayer) return;
  try {
    activePlayer.pause();
  } catch {
    // Ignore pause errors when native audio focus is already inactive.
  }
}

export function stopSoundscape(): void {
  transitionToken += 1;
  disposeActivePlayer();
}
