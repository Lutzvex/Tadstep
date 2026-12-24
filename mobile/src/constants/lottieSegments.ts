export type MascotMood =
  | 'idle'
  | 'petted'
  | 'low_energy'
  | 'thinking'
  | 'focusing'
  | 'celebrating';

export interface LottieSegmentConfig {
  start: number;
  end: number;
  loop: boolean;
  staticFrame: number;
}

export const MASCOT_TOTAL_FRAMES = 395;

export const MASCOT_SEGMENTS: Record<MascotMood, LottieSegmentConfig> = {
  idle: { start: 0, end: 75, loop: true, staticFrame: 20 },
  petted: { start: 76, end: 112, loop: false, staticFrame: 94 },
  low_energy: { start: 113, end: 203, loop: true, staticFrame: 155 },
  thinking: { start: 204, end: 258, loop: true, staticFrame: 230 },
  focusing: { start: 259, end: 334, loop: true, staticFrame: 295 },
  celebrating: { start: 335, end: 395, loop: false, staticFrame: 368 },
};
