# MASTER PROMPT: Build the "Nibble" Mobile App MVP (Expo React Native, iOS & Android)

## 1. Role, Active Skills & Execution Rules
Act as a senior mobile product designer and React Native (Expo) engineer. Follow the installed project skills strictly:
- `vercel-react-native-skills`, `antislop-layoutmobile`, `antislop-code`, `design-md`, `supabase`

**Anti-Slop & ADHD UX Mandate:**
- Light-only Warm Cozy Minimalism (`userInterfaceStyle: "light"`). No dark mode override, no neon gradients, no glassmorphism, no cluttered 5-tab bottom bars, no red overdue badges, no punishing broken streaks, and zero prose em dashes in UI copy (use natural commas or periods).
- Keep Prompts 1 to 3 strictly **Expo Go compatible** for instant device preview. Introduce native dev-client modules (RevenueCat, Lock Screen Live Activity) only in Phase 4.

---

## 2. Product Scope & Free vs. Nibble Pro Feature Matrix
- **App Name:** Nibble (Global English iOS & Android subscription app)
- **Core Loop:** Lower ADHD task-initiation paralysis with 1-tap `I'm stuck` starts, 1-step-at-a-time AI Micro-Step Breakdown, zero-camera body doubling beside an expressive mascot, and zero-shame Acorn + Cozy Room rewards.

### Category A: Core Focus & Task Initiation
1. **One-Tap "I'm Stuck" Launcher (`5m / 15m / 25m`):** Opens directly to the mascot, one calm input (`What's one thing you're avoiding right now?`), and instant duration pills.
   - *Tier:* Free (`5m`, `15m`) | Pro (`25m+`, custom durations).
2. **AI Micro-Step Breakdown (1 Active Step per Screen):** Splits one daunting task into 3 to 5 tiny 2-minute physical steps and shows ONLY 1 active step at a time.
   - *Tier:* Free (25 offline templates + 3 AI breakdowns/week) | Pro (unlimited AI breakdowns).
3. **Zero-Camera Body Doubling Session & Visual Timer:** Full-screen calm workspace with mascot in `working` state and a 60fps circular sage timer (no stressful flashing seconds).
   - *Tier:* Free (2 sessions/day) | Pro (unlimited sessions).
4. **Lock Screen Buddy (iOS Live Activity & Android Persistent Timer):** Keeps the mascot and countdown visible while the phone stays locked.
   - *Tier:* Pro only.

### Category B: Mascot & Dopamine Retention
5. **5-State Reactive Mascot (`idle`, `working`, `nudge`, `celebrate`, `pause`):** Warm, non-judgmental emotional feedback.
   - *Tier:* Free (1 chosen mascot) | Pro (switch freely between Focused Squirrel, Chill Capybara, and future coworkers).
6. **Acorn Economy & Cozy Room Customization:** Every minute focused earns Acorns to unlock and toggle cozy desk decor (lamp, plant, mug, cushion).
   - *Tier:* Free (2 starter items) | Pro (full Cozy Room catalog + Founding decor).
7. **Zero-Shame Cumulative Progress:** Tracks `Total minutes focused together` and total Acorns. Never resets a streak to zero on missed days.
   - *Tier:* Free (weekly total) | Pro (full monthly history & session log).

### Category C: Anti-Overwhelm Support
8. **Flexible Exit (`Done early` & `+5 min`):** Stopping early still awards Acorns and praise; `+5 min` supports hyperfocus flow.
   - *Tier:* `Done early` always Free | `+5 min` Pro.
9. **Gentle Ambient Soundscapes:** Background audio (`Rain`, `Brown Noise`, `Warm Lo-Fi`) without lyrics.
   - *Tier:* Free (`Rain` / `Off`) | Pro (full sound library).
10. **Brain Dump "Parking Lot" (V1.1 / Pro):** 3-second capture modal during an active session to park distracting thoughts until the timer ends.
11. **Monetization UX:** After the 2-minute onboarding demo session, present a transparent Headspace-style 14-day Free Trial Timeline (`Today: $0 -> Day 12: Reminder -> Day 14: Billing starts`) via RevenueCat Paywalls (`pro_monthly` / `pro_annual`, entitlement `pro`).

---

## 3. Curated Mobile UI References & Adaptation Notes
Follow these verified production mobile patterns (realistic to build natively in Expo React Native):
- **Finch iOS Onboarding:** https://pageflows.com/post/ios/onboarding/finch/
  - *Adopt:* Single-question calm onboarding rhythm and natural transition into mascot/widget setup.
- **Headspace iOS Onboarding & Paywall:**
  - https://pageflows.com/post/ios/onboarding/headspace/
  - https://www.paywallscreens.com/apps/headspace-sleep-meditation-mobile-paywall-429f
  - *Adopt:* Request notification permission only after showing value, and use a clear Day 1 / Day 12 / Day 14 trial timeline to eliminate ADHD billing anxiety.
- **Duolingo iOS Onboarding & Paywall:**
  - https://pageflows.com/post/ios/onboarding/duolingo/
  - https://www.paywallscreens.com/apps/duolingo-mobile-paywall-4820
  - *Adopt:* Let users complete 1 tiny 2-minute session before hitting the paywall; feature the mascot warmly at the top of the paywall.
- **Tiimo ADHD Paywall ($100K/mo) & Opal Focus Paywall ($500K/mo):**
  - https://www.paywallscreens.com/apps/tiimo-mobile-paywall-5617
  - https://www.paywallscreens.com/apps/opal-screen-time-for-focus-mobile-paywall-db58
  - *Adopt:* Low-clutter neurodivergent-friendly plan comparison with one clear emotional promise.
- **Mobbin Calm Clarity & Mascot Motion Studies:**
  - https://mobbin.com/awards/app/28986bf8-81b2-4af0-84df-b5654a8c98f9
  - https://mobbin.com/awards/app/688f6e68-12be-4b63-80b7-8377c8482911
  - https://mobbin.com/blog/streaks-are-about-losing-a-study-of-859-streak-designs
  - *Adopt:* Cohesive mascot state transitions and positive cumulative progress instead of punishing streaks.
- **Screenlane Real iOS Patterns:**
  - https://screenlane.com/screens/all/views/onboarding-tasks/
  - https://screenlane.com/screens/all/views/pricing/
- **Dribbble Focus Timer & Modular Cards:**
  - https://dribbble.com/shots/27880969-Focus-Timer-Time-Management-Mobile-App-UIUX-Design
  - https://dribbble.com/shots/27916070-Pomodoro-Focus-Timer-Student-Study-Tracker-App-UI
  - https://dribbble.com/shots/27806994-Focus-Tracker-Productivity-App-Mobile-UI
  - https://dribbble.com/shots/27624449-Focus-Session-Screen-Time-App

---

## 4. Visual Design System (Synced with `web/DESIGN.md`, WCAG AA Verified)
- **Colors:**
  - `canvas`: `#FAF6F0` | `mascotStage`: `#F9F5EA` (seamless with `.jpeg` mascot assets)
  - `surfacePaper`: `#FFFFFF` | `surfaceSand`: `#F3ECE1` | `borderLinen`: `#E8DFD3`
  - `textEspresso`: `#2E2620` (`13.79:1`) | `textCocoa`: `#6B5E54` (`5.82:1`)
  - `sageCta`: `#4B6E56` (`5.73:1` with `#FFFFFF`) | `sageCtaPressed`: `#3D5B47` (`7.54:1`)
  - `sageAccent` (decorative borders & timer ring only): `#6B8E76`
  - `terracotta` (strictly with `#2E2620` text, `4.54:1`): `#C97B4B`
  - `errorClay`: `#A63D2F` (`5.86:1`)
- **Typography:** `@expo-google-fonts/fraunces` (display/titles/tabular timer digits) + `@expo-google-fonts/plus-jakarta-sans` (UI/body).
- **Ergonomics:** `20pt` horizontal gutter, `24pt` card radius, `32pt` modal/sheet radius, `999` pill buttons, minimum `48x48dp` tap targets, `SafeAreaView` insets, bottom thumb-zone CTAs, and `expo-haptics` feedback.

---

## 5. Technical Architecture (`mobile/` + `supabase/`)
1. **Navigation (Expo Router Native Stack + Modals):**
   - `app/(onboarding)/index.tsx` -> `demo-session.tsx` -> `paywall.tsx`
   - `app/index.tsx` (Home: "I'm Stuck")
   - `app/breakdown.tsx` (`modal`: 1 active micro-step card)
   - `app/session.tsx` (`fullScreenModal`, swipe-dismiss disabled while active: 60fps `react-native-svg` + `react-native-reanimated` timer)
   - `app/room.tsx` (Celebration + Cozy Room + Acorn decor store)
2. **Local-First State & Storage:**
   - Zustand (`useCompanionStore.ts`) + `expo-sqlite` (`focus_sessions`, `task_breakdown_cache`).
   - 3-layer `microStepApi.ts`: (1) `defaultTasks.ts` 25 offline tasks -> (2) SQLite cache -> (3) Supabase Edge Function `supabase/functions/break-down-task/index.ts` (Gemini Flash strict JSON mode, Step 1 <= 2 min, graceful offline fallback).
3. **Mascot Stage (`<MascotStage />`):**
   - Renders `mobile/assets/images/mascot-squirrel.jpeg` or `mascot-capybara.jpeg` with gentle Reanimated state transitions (`idle`, `working`, `nudge`, `celebrate`, `pause`), cleanly abstracted for a future `.riv` Rive State Machine swap.
4. **Native Production Layer (Phase 4):**
   - `expo-dev-client`, `react-native-purchases` + `react-native-purchases-ui` (do NOT add `react-native-purchases` to `app.json` `plugins`), `purchases.ts` (`useIsPro()` checking entitlement `pro`, lazy init), `liveActivity.ts` abstraction, `mobile/eas.json`, and `mobile/.env.example`.

---

## 6. Staged Execution Plan
Execute strictly in 4 sequential phases (never one-shot all phases):
- **Phase 1:** Scaffold `mobile/` (Expo Go compatible), copy mascot assets, write `mobile/DESIGN_MOBILE.md`, tokens, Zustand store, SQLite schema, `defaultTasks.ts`, and verify `npx tsc --noEmit`.
- **Phase 2:** Build `<MascotStage />`, Onboarding + 2-Min Demo + trial timeline placeholder, and Home (`app/index.tsx`). Preview in Expo Go.
- **Phase 3:** Build `break-down-task` Edge Function, 3-layer `microStepApi.ts`, Breakdown modal (`app/breakdown.tsx`), Active Session (`app/session.tsx`), and Cozy Room (`app/room.tsx`). Verify full 5-screen loop in Expo Go.
- **Phase 4:** Upgrade to `expo-dev-client`, wire RevenueCat Paywalls + `liveActivity.ts` + `eas.json` + `.env.example`, and verify with `npx tsc --noEmit && npx expo-doctor`.