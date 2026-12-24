# Nibble Mobile: Lottie Animation & Visual Asset Specification

**Target Location:** `docs/LOTTIE_ANIMATION_SPEC.md`
**Local Asset Directory:** `mobile/assets/lottie/`
**Runtime Stack:** Expo SDK 58 (`lottie-react-native`, `react-native-reanimated`, `expo-haptics`)
**Generation Tooling:** `lottie-creator` MCP Server

## 1. Architecture & LottieFiles Quota Strategy

The active LottieFiles workspace runs on the **Starter Plan** (5 workspace animation slots total, with 1 slot occupied by an unrelated project, leaving 4 active slots). To keep every character animation 100% visually consistent while staying well within workspace limits and keeping the mobile bundle lightweight:

1. **Single-Rig Multi-Segment Mascots:** Build 1 master Lottie file per mascot (`squirrel-master.json` and `capybara-master.json`) containing all 6 emotional states as contiguous frame segments on a single timeline. Switching moods calls `lottieRef.current?.play(startFrame, endFrame)` with zero flicker and guaranteed proportion/stroke consistency.
2. **Immediate Local Export:** Export every generated animation as standard Lottie JSON directly into `mobile/assets/lottie/`. Clear or overwrite temporary drafts in the LottieFiles workspace once exported locally.
3. **Lightweight Micro-Interactions:** Keep UI feedback animations small (`< 25 KB` each) and use `react-native-reanimated` for spring button presses, modal slides, and tab transitions so all UI motion stays at 60 fps.

## 2. Art Style Bible (Locked Visual Rules)

Apply these rules strictly to every asset created via `lottie-creator` MCP so all screens feel cohesive and match `mobile/DESIGN_MOBILE.md` and `mobile/src/theme/tokens.ts`.

### Visual Style & Proportions
- **Style:** Cozy Flat-Vector Storybook (warm, approachable, clean vector shapes without photorealistic gradients or noisy textures).
- **Character Proportions:** Soft rounded chibi (`1:1.6` head-to-body ratio), seated behind a compact wooden desk.
- **Linework:** Uniform stroke weight `3.5px` on a `400x400` canvas (`2.5px` on `160x160` micro-assets), strictly `round` line caps and `round` line joins.
- **Outline Color:** Espresso Ink `#2E2620`. Never use pure black `#000000`.
- **Background:** Strictly transparent (`alpha: 0`) on every Lottie file so characters sit naturally on `#FAF6F0` (Canvas Cream) and `#F9F5EA` (Mascot Stage) without looking like boxed stickers.

### Locked Color Palette

| Role | Element | Hex Code | Usage Rule |
| :--- | :--- | :--- | :--- |
| Outline / Ink | All strokes, glasses, eyes | `#2E2620` | Primary linework across every asset |
| Squirrel Coat | Jack fur, ears, fluffy tail | `#C97B4B` | Warm terracotta caramel |
| Squirrel Belly | Jack chest, cheeks, inner ear | `#F3E2CE` | Soft cream contrast |
| Capybara Coat | Bara body, ears, head | `#A68468` | Muted warm taupe brown |
| Capybara Belly | Bara snout, belly, highlights | `#E3D2BE` | Warm sand tone |
| Desk & Props | Mini desk, notebook, acorn cap | `#D8B894` | Light oak wood surface |
| Sage Primary | Tea mug, laptop leaf, checkmarks | `#4B6E56` | Brand primary sage green |
| Sage Accent | Sprouting leaves, sparkles, hearts | `#6B8E76` | Decorative motion accents |
| Warm Gold | Acorn glow, celebration sparkles | `#E6B86A` | Reward highlights only |
| Steam / Mist | Tea steam, thought clouds | `#FFFFFF` | 55% to 65% opacity |

### ADHD-Safe Motion Principles
- **Frame Rate:** `30 fps` across all Lottie files.
- **Easing:** Soft organic ease-in-out curves; gentle squash-and-stretch on tactile feedback only.
- **Sensory Safety:** Zero rapid flashing, zero strobing, zero harsh screen shakes, and zero high-frequency jitter during `focusing` states.
- **Seamless Loops:** Every looping segment must have identical transform and opacity values on its first and last frames.

## 3. Master Mascot Rig Specification (6-State Frame Map)

Both `mobile/assets/lottie/squirrel-master.json` (**Jack**) and `mobile/assets/lottie/capybara-master.json` (**Bara**) must use the exact `400x400` canvas, `30 fps` frame rate, and identical `0-395` frame map so `<MascotStage />` controls both characters through one shared constant table.

| Mood (`MascotMood`) | Frame Range | Duration | Playback | Reduced-Motion Frame | Choreography & Expression Details |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `idle` | `0 - 75` | 2.5s | Loop | `20` | Seated calmly at the mini desk. Soft chest breathing (2% vertical scale), natural eye blink around frames `38-44`, gentle tail/ear sway, slow rising steam from the mug. |
| `petted` | `76 - 112` | 1.2s | One-shot | `94` | Triggered when user taps mascot on Home. Playful bounce (`scaleY` 0.94 to 1.05 to 1.0), happy curved eyes (`^ ^`), warm cheek blush, 2 small sage hearts/sparkles floating upward and fading out. |
| `low_energy` | `113 - 203` | 3.0s | Loop | `155` | Triggered when Energy Check-In is `low`. Mascot leans gently on the desk beside a warm mug with half-closed cozy eyes, extra-slow breathing rhythm, validating low-battery days with zero pressure. |
| `thinking` | `204 - 258` | 1.8s | Loop | `230` | Used in AI Breakdown modal and Pick For Me. Paw/chin resting pose looking toward notebook, slow thoughtful head tilt, 3 small rounded sage dots pulsing softly above. |
| `focusing` | `259 - 334` | 2.5s | Loop | `295` | Used during Active Session & 2-min Demo. Calm, rhythmic working posture: Jack types softly on mini laptop; Bara writes steadily in open notebook. Steady, non-distracting motion only. |
| `celebrating` | `335 - 395` | 2.0s | One-shot | `368` | Used on session finish, Cozy Room celebration, and gentle paywall header. Joyful small hop, raising a glowing terracotta acorn (`#C97B4B` + `#E6B86A` halo), small sage leaves bursting softly outward. |

### Character-Specific Prop Details
- **Jack (Focused Squirrel):** Round espresso glasses (`#2E2620`), large expressive curled tail behind the desk, small sage-leaf laptop on the oak desk, small bowl with an acorn beside a steaming mug.
- **Bara (Chill Capybara):** Unbothered serene expression, tiny yuzu or sage leaf resting on head during `celebrating`/`petted`, steaming sage tea cup (`#4B6E56`), open paper notebook and pencil on the oak desk.

## 4. Micro-Interaction Asset Manifest

Export these 4 standalone lightweight Lottie files into `mobile/assets/lottie/`:

| File Path | Canvas | FPS / Frames | Playback | Visual Description & Usage |
| :--- | :--- | :--- | :--- | :--- |
| `mobile/assets/lottie/micro-acorn-pop.json` | `160x160` | 30 fps / `0-18` (0.6s) | One-shot | Sage circle check morphs cleanly into a tiny bouncing terracotta acorn with 4 radiating gold dots. Plays when checking off a task, parking a distraction, or earning acorns. |
| `mobile/assets/lottie/micro-roulette.json` | `160x160` | 30 fps / `0-24` (0.8s) | One-shot | Cozy wooden die / sage star emblem spins smoothly with easing deceleration and lands with a soft gold sparkle pop. Plays on the "Pick for me" decision-roulette action. |
| `mobile/assets/lottie/micro-sound-wave.json` | `120x60` | 30 fps / `0-45` (1.5s) | Loop | 4 rounded vertical sage bars (`#4B6E56` and `#6B8E76`) oscillating gently like calm breathing waves. Displays next to active Focus Soundscapes (Brown Noise, Rain, Cozy Cafe). |
| `mobile/assets/lottie/micro-leaves-confetti.json` | `400x400` | 30 fps / `0-60` (2.0s) | One-shot | Soft sage leaves (`#6B8E76`), tiny acorns (`#C97B4B`), and warm gold dots (`#E6B86A`) drifting gently downward with organic sway. Plays as a non-blocking overlay on Cozy Room post-session celebration. |

## 5. Screen-by-Screen Animation & State Matrix

This matrix maps every screen in the V2 3-tab mobile architecture (`Focus`, `Tasks`, `Room`) plus onboarding and modals.

| Screen / Route | Primary Visual | Default State | Interactive Triggers & Micro-Animations |
| :--- | :--- | :--- | :--- |
| `app/(onboarding)/index.tsx` | Both master mascots | `idle` | Selecting Jack or Bara plays `petted` + light haptic on the chosen card. |
| `app/(onboarding)/demo-session.tsx` | Active master mascot | `focusing` | Completing (or finishing early) switches mascot to `celebrating` + plays `micro-acorn-pop.json`. |
| `app/(onboarding)/paywall.tsx` | Active master mascot | `celebrating` (soft loop or freeze at `368`) | Calm welcoming header above the 14-day trial timeline; zero high-pressure countdown motion. |
| `app/(tabs)/index.tsx` (Focus Home) | Active master mascot (borderless on `#FAF6F0`) | `idle` (or `low_energy` if Energy = Low) | Tapping mascot triggers `petted` + haptic + rotating speech bubble (returns to `idle`/`low_energy` on finish). Tapping "Pick for me" plays `micro-roulette.json`. |
| `app/(tabs)/tasks.tsx` (Brain Dump & Top 3) | Mini master mascot (empty state only) | `idle` | Completing a task plays `micro-acorn-pop.json` + light haptic. Empty Brain Dump shows mini mascot (`idle`) with "Your head is clear." |
| `app/breakdown.tsx` (AI Micro-Steps Modal) | Active master mascot | `thinking` (while loading) | Transitions to `idle` once Step 1 appears. Tapping "Start this tiny step" hands off to `session.tsx`. |
| `app/session.tsx` (Active Focus Timer) | Active master mascot inside/above SVG timer ring | `focusing` | Toggling Focus Soundscapes plays `micro-sound-wave.json`. Saving a thought in Distraction Parking Lot triggers `micro-acorn-pop.json` toast feedback without pausing the timer. |
| `app/(tabs)/room.tsx` (Cozy Room) | Active master mascot on desk shelf | `celebrating` (if arriving from session) else `idle` | Post-session arrival triggers `micro-leaves-confetti.json` overlay (one-shot). Equipping/unlocking a room item triggers subtle Reanimated spring pop + `petted`. |

## 6. Expo SDK 58 Technical Integration Contract

### Package Installation
```bash
cd mobile
npx expo install lottie-react-native
```
`lottie-react-native` is included in Expo Go and compiles natively in EAS Development Builds (`expo-dev-client`), requiring no custom config plugin changes in `mobile/app.json`.

### Shared Segment Configuration (`mobile/src/constants/lottieSegments.ts`)
```ts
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
```

### `<MascotStage />` Upgrade Contract (`mobile/src/components/MascotStage.tsx`)
1. **Borderless Stage Integration:** Remove the rigid bordered sticker box on Home so the transparent Lottie mascot sits directly on `#FAF6F0` (with an optional soft radial cream aura `#F3ECE1` underneath the desk shadow).
2. **Segment Playback:** Use `useRef<LottieView>(null)` and a `useEffect` keyed on `[mood, mascot, reducedMotion]` to call `lottieRef.current?.play(segment.start, segment.end)` when `reducedMotion` is `false`.
3. **One-Shot Return Callback:** For non-looping moods (`petted`, `celebrating`), handle `onAnimationFinish` to optionally invoke `onMoodAnimationComplete` so Home cleanly returns from `petted` back to `idle` or `low_energy`.
4. **Reduced Motion Accessibility:** Read `useReducedMotion()` from `react-native-reanimated`. When `true`, set `autoPlay={false}`, `loop={false}`, and bind `progress={segment.staticFrame / MASCOT_TOTAL_FRAMES}` so the user still sees the exact emotional expression without continuous motion.
5. **Graceful Static Fallback:** Keep `mascot-squirrel.jpeg` and `mascot-capybara.jpeg` as fallback assets if a Lottie file fails to load or during unit/render edge cases.
6. **React Compiler Compliance:** If combining Lottie with Reanimated press/bounce wrappers, always use `.get()` / `.set()` on shared values (never `.value`) to stay compliant with React Compiler rules.

## 7. Pre-Delivery QA Checklist for Antigravity

Before marking Lottie generation and integration complete, verify every item below:

- [ ] All 6 JSON files exist in `mobile/assets/lottie/` and parse cleanly as valid Lottie v5 JSON.
- [ ] File size budget respected: `< 120 KB` per master mascot file, `< 25 KB` per micro-interaction file.
- [ ] Zero opaque white or cream background rectangles inside any Lottie JSON (verified transparent on `#FAF6F0`).
- [ ] All 6 `MascotMood` segments verified against `MASCOT_SEGMENTS` (`0-395`) with smooth looping on `idle`, `low_energy`, `thinking`, and `focusing`.
- [ ] `useReducedMotion()` verified to render the exact `staticFrame` without looping.
- [ ] `npx tsc --noEmit` exits `0`.
- [ ] `npx expo-doctor` passes all checks.
- [ ] `npx expo export --platform ios` bundles cleanly with zero missing asset errors.
- [ ] Zero em dashes (`—`) introduced in English UI copy or comments (`antislop` compliant).
