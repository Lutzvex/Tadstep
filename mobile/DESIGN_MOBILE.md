# Nibble Mobile Design System (`mobile/DESIGN_MOBILE.md`)

**Product:** Nibble (Global English iOS & Android ADHD task-initiation and zero-camera body doubling companion)
**Aesthetic Direction:** Warm Cozy Minimalism (synced with `web/DESIGN.md` and `docs/MOBILE_APP_SPEC.md`)
**Design Read:** Consumer wellness mobile app for adults with ADHD and executive dysfunction, in a Warm Cozy Minimalism tactile language, dial `ENERGY 2 / RHYTHM 3 / MOTION 2`.

---

## 1. Design Read, Liveliness Dials & Core Reasons (R-31)

- **Liveliness Dials:** `ENERGY 2 / RHYTHM 3 / MOTION 2`
  - **Energy 2 (Calm & Grounding):** Warm cream and paper surfaces with zero visual clutter, zero neon gradients, zero glassmorphism stacks, and zero urgency stress cues.
  - **Rhythm 3 (Single-Focus Pacing):** Distinct screen compositions across the 5-screen loop with exactly one clear focal point per viewport. Never open the app to a dense list of overdue tasks.
  - **Motion 2 (Gentle & Organic):** Soft Reanimated spring transitions, calm mascot breathing states, 60fps SVG timer progress, and subtle `expo-haptics` feedback. Always honor OS `AccessibilityInfo.isReduceMotionEnabled()`.
- **Identity Motif:** A desk-buddy stage (`#F9F5EA`) framed by hairline linen borders (`#E8DFD3`), Fraunces editorial titles, and a single deliberate warm accent (Terracotta `#C97B4B`) reserved for Acorn rewards and high-value callouts.
- **One-Line Reasons for Major Decisions:**
  - *Why light-only cream (`#FAF6F0`) instead of dark mode or pure `#FFFFFF`:* Warm paper tone reduces visual glare and cognitive friction for overstimulated ADHD brains without harsh high-contrast dark-tech styling.
  - *Why two chromatic colors (Sage + Terracotta) over warm neutrals:* Keeps visual hierarchy scannable at a glance while reserving Terracotta exclusively for positive reward moments.
  - *Why `Fraunces` + `Plus Jakarta Sans`:* Soft optical serifs bring editorial warmth to titles and tabular timer digits, while open humanist sans keeps short steps readable at small sizes.
  - *Why Native Stack + Modals instead of a 5-tab bar:* Eliminates navigation decision fatigue so the app opens straight to one calm "I'm stuck" starting prompt.
  - *Why flat `1px` borders with selective shadow:* Paper hairlines keep layouts airy and uncluttered; a single warm shadow marks active selection or elevated sheets only.

### Curated Reference Adaptation Notes
- **Finch (Onboarding):** Adopt single-question calm onboarding rhythm leading naturally into mascot setup.
- **Headspace (Onboarding & Paywall):** Ask notification permission only after demonstrating value; display a transparent Day 1 / Day 12 / Day 14 free trial timeline to remove billing anxiety.
- **Duolingo (Demo First):** Let new users finish one tiny 2-minute session before showing the paywall, anchored warmly by their chosen mascot.
- **Tiimo & Opal (Neurodivergent Paywall):** Low-clutter plan comparison centered on one clear emotional promise.
- **Mobbin Streak Study:** Invert punishing broken-streak counters into positive cumulative progress (`Total minutes focused together` and total Acorns).

---

## 2. Color Tokens & Verified WCAG AA Contrast Matrix

Light-only interface (`userInterfaceStyle: "light"` in `mobile/app.json`). Do not add a dark-mode override in MVP.

| Token Name | Hex | Functional Role | Verified WCAG AA Pairings |
| :--- | :--- | :--- | :--- |
| `canvas` | `#FAF6F0` | Primary screen background | `#2E2620` (`13.79:1`), `#6B5E54` (`5.82:1`), `#4B6E56` (`5.32:1`) |
| `mascotStage` | `#F9F5EA` | Seamless stage behind `.jpeg` mascot art | Matches `mascot-squirrel.jpeg` & `mascot-capybara.jpeg`; `#2E2620` (`13.63:1`) |
| `surfacePaper` | `#FFFFFF` | Active cards, text inputs, modal sheets | `#2E2620` (`14.85:1`), `#6B5E54` (`6.26:1`), `#4B6E56` (`5.73:1`) |
| `surfaceSand` | `#F3ECE1` | Secondary containers, Cozy Room shelf, quiet pills | `#2E2620` (`12.65:1`), `#6B5E54` (`5.34:1`), `#4B6E56` (`4.88:1`) |
| `borderLinen` | `#E8DFD3` | Crisp `1px` structural hairline for cards & inputs | Non-text divider without heavy drop shadows |
| `textEspresso` | `#2E2620` | Primary headings, body, active icons, text on terracotta | Primary foreground (`>= 12.65:1` on all light surfaces) |
| `textCocoa` | `#6B5E54` | Subtitles, captions, helper text, inactive labels | Secondary foreground (`>= 5.34:1` on all light surfaces) |
| `sageCta` | `#4B6E56` | Primary CTA fills, active duration chips, interactive links | `#FFFFFF` text (`5.73:1`), on `canvas` (`5.32:1`) |
| `sageCtaPressed` | `#3D5B47` | Pressed fill state for primary CTA buttons | `#FFFFFF` text (`7.54:1`) |
| `sageAccent` | `#6B8E76` | Decorative only: circular timer ring, active border, accents | Never behind small white text (`3.65:1` FAIL normal) or small text on canvas (`3.39:1` FAIL normal) |
| `terracotta` | `#C97B4B` | Acorn reward pills, "Best value" badges, warm highlights | Strictly paired with `#2E2620` text (`4.54:1` PASS) |
| `errorClay` | `#A63D2F` | Inline validation errors only (never overdue badges) | On `canvas` (`5.86:1`), `surfacePaper` (`6.31:1`), `surfaceSand` (`5.37:1`) |

All ratios above were verified with `.agents/skills/antislop-human/contrast-check.py`.

---

## 3. Mobile Typography Scale

Loaded via `@expo-google-fonts/fraunces` and `@expo-google-fonts/plus-jakarta-sans`. Static font families map directly to each weight so iOS and Android never synthesize faux weights.

Respect Dynamic Type (`allowFontScaling={true}`) everywhere. Let labels wrap and grow via `minHeight` + padding before applying `maxFontSizeMultiplier={1.35}` strictly on tight horizontal pill controls.

| Role | Font Family | Weight | Size / Line Height | Usage |
| :--- | :--- | :--- | :--- | :--- |
| `display` | `Fraunces_600SemiBold` | 600 SemiBold | `30pt / 36pt` | Onboarding titles, Celebration headline |
| `screenTitle` | `Fraunces_600SemiBold` | 600 SemiBold | `24pt / 30pt` | Home greeting, Breakdown header, Cozy Room title |
| `timerDigits` | `Fraunces_500Medium` | 500 Medium | `44pt / 48pt` | Active session timer (`fontVariant: ['tabular-nums']`) |
| `cardTitle` | `PlusJakartaSans_600SemiBold` | 600 SemiBold | `18pt / 24pt` | Active micro-step prompt, paywall tier titles |
| `body` | `PlusJakartaSans_400Regular` | 400 Regular | `16pt / 24pt` | Mascot speech bubbles, onboarding copy, text inputs |
| `button` | `PlusJakartaSans_600SemiBold` | 600 SemiBold | `16pt / 20pt` | Primary and secondary pill CTAs |
| `caption` | `PlusJakartaSans_500Medium` | 500 Medium | `13pt / 18pt` | Step counter (`Step 1 of 4`), acorn count, microcopy |

---

## 4. Responsive Layout, Safe Area & Touch Ergonomics

- **Screen Gutter & Vertical Rhythm:** `20pt` horizontal screen gutter on phones (`paddingHorizontal: 20`), `24pt` vertical gap between major sections, `12pt` minimum spacing between related interactive controls so thumb presses never collide.
- **Responsive Reflow Across Widths (`antislop-layoutmobile`):**
  - *Compact phones (`< 600dp`):* Single-column full-width flow with `20pt` horizontal gutter.
  - *Foldables & small tablets (`600dp` to `839dp`):* Center primary content inside `maxContentWidth: 540` with `32pt` gutter so cards and inputs never stretch awkwardly across the full width.
  - *Large tablets (`>= 840dp`):* Center focused flows inside `maxContentWidth: 600` (or clean 2-column Cozy Room catalog grid where content benefits from side-by-side layout).
  - Never lock sections to fixed viewport heights (`100vh`) or leave horizontal overflow on narrow phones (`320pt` to `375pt`).
- **Safe Area & Bottom Thumb Zone:**
  - Wrap fixed-layout screens in `SafeAreaView` from `react-native-safe-area-context` (never the deprecated React Native `SafeAreaView`), and use `contentInsetAdjustmentBehavior="automatic"` on scrollable root views.
  - Pin primary start/complete CTAs in the **bottom thumb zone** with at least `16pt` clearance above the bottom safe-area inset so primary actions remain reachable one-handed and never sit hidden behind gesture bars or the soft keyboard.
- **Touch Targets & Press States:**
  - Every tappable control meets at least `48x48dp` (`>= 44pt` on iOS) with `>= 12pt` spacing between adjacent targets.
  - Use `hitSlop={8}` on compact secondary icon actions (close, sound toggle).
  - Every `Pressable` provides distinct visual pressed feedback (e.g., `sageCta` -> `sageCtaPressed` or opacity/scale press state) plus `accessibilityRole`, `accessibilityLabel`, and `accessibilityState`.
- **Border Radii & Surface Depth:**
  - Pill buttons, duration chips (`5m`, `15m`, `25m`), and status tags: `999`
  - Standard cards and text inputs: `24` (`borderCurve: "continuous"`)
  - Modals, bottom sheets, and Cozy Room stage: `32` (`borderCurve: "continuous"`)
  - Depth: Flat `1px` `borderLinen` (`#E8DFD3`) by default. Reserve a single subtle warm shadow (`boxShadow: "0 12px 28px rgba(46, 38, 32, 0.10)"`) exclusively for active selected cards and floating sheets.

---

## 5. Navigation Architecture (Expo Router)

Use a **Native Stack + Modal** hierarchy with zero bottom tab bar clutter:

1. `app/(onboarding)/index.tsx` -> `app/(onboarding)/demo-session.tsx` -> `app/(onboarding)/paywall.tsx`: Shown once on first launch (`!hasCompletedOnboarding`), then replaced cleanly onto Home.
2. `app/index.tsx` (**Home: "I'm Stuck"**): Single calm workspace with mascot stage, one input, and duration chips. Top-right Acorn/Room pill pushes `room`.
3. `app/breakdown.tsx` (`presentation: 'modal'`): Displays **1 active micro-step** at a time (never an overwhelming checklist).
4. `app/session.tsx` (`presentation: 'fullScreenModal'`, `gestureEnabled: false` while active): Zero-camera body doubling session with 60fps SVG circular sage timer and quiet `Done early` / `+5 min` controls.
5. `app/room.tsx` (native stack push from Home or replace from Celebration): Cumulative `Total minutes focused together`, Acorn balance, and Cozy Desk decor toggles.

---

## 6. Mascot Stage, Motion & Haptics Contract

- **Unified Component (`<MascotStage />`):** Accepts `mascotId: 'squirrel' | 'capybara'` and `mood: 'idle' | 'working' | 'nudge' | 'celebrate' | 'pause'`.
- **Expo Go Implementation:** Renders `mobile/assets/images/mascot-squirrel.jpeg` or `mobile/assets/images/mascot-capybara.jpeg` inside a `#F9F5EA` rounded stage using GPU-only `transform` and `opacity` Reanimated animations:
  - `idle` / `working`: Slow 4-second subtle breathing scale (`1.0` -> `1.02` -> `1.0`).
  - `nudge`: Gentle single horizontal tilt (`-2deg` -> `2deg` -> `0deg`).
  - `celebrate`: Soft spring bounce with acorn reward reveal.
  - `pause`: Calm settle, never a sad or punishing expression.
- **Future Rive Upgrade:** All mood transitions live behind `<MascotStage />` so a `.riv` State Machine can drop in later without modifying screen components.
- **Haptics (`expo-haptics`):**
  - Duration chip tap (`5m`, `15m`, `25m`) or Cozy Room decor toggle: `Haptics.selectionAsync()`
  - Completing a micro-step or finishing a focus session: `Haptics.notificationAsync(NotificationFeedbackType.Success)`
  - Gentle session pause or `Done early`: `Haptics.impactAsync(ImpactFeedbackStyle.Light)`

---

## 7. Zero-Shame Copy & Anti-Slop Guardrails

- **Zero Em Dashes:** Never use the em dash character in UI copy, prompts, default tasks, or error messages. Use natural commas, periods, or colons.
- **Zero Shame Metrics:** Never display missed days, broken streaks, or red overdue counters. Stopping early still awards at least `1` Acorn and adds every focused minute to `totalFocusedMinutes`.
- **Zero AI Buzzwords or Stock Slop:** Never use "AI Powered", "Revolutionary", "Effortless", "Seamless", generic sparkle/magic/robot icons, or fabricated stats/testimonials.
- **Functional Iconography Only:** Use `lucide-react-native` (`strokeWidth={1.75}`) strictly for functional UI controls (`X`, `Check`, `ChevronLeft`, `Volume2`, `VolumeX`, `Clock`, `Plus`). Render custom minimal inline SVGs for the Acorn icon and Nibble leaf mark.
- **Local-First & Resilient States:** Every data-backed view handles loading, empty, error, and content states cleanly without blank flashes. All sessions, companion progress, and the 25 default ADHD task templates work 100% offline first.
