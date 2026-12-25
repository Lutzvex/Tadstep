# Tadstep Mobile UI Polish Specification (Phase 14A)

**Status:** Design Spec Only (awaiting user approval before editing any file in `mobile/`)
**Scope:** Visual hierarchy, surface layering, spacing rhythm, typography scale, border/shadow discipline, and CTA prominence across 3 core mobile screens plus shared tokens:
1. `mobile/src/theme/tokens.ts` (additive/refined token calibration only; zero breaking renames)
2. Focus Home: `mobile/app/(tabs)/index.tsx`
3. Active Focus Session: `mobile/app/session.tsx`
4. Cozy Room: `mobile/app/(tabs)/room.tsx`

**Stitch Reference Project:** `Tadstep Mobile UI Polish (Phase 14A)` (`projects/2048991878902882671`, Design System `assets/16472811170144924174`)
- Focus Home concept: `projects/2048991878902882671/screens/30b9e293bfe1497bb36b3518167d43a5`
- Active Focus Session concept: `projects/2048991878902882671/screens/38d0c5f754a340e2977377af0b09eec2`
- Cozy Room concept: `projects/2048991878902882671/screens/5d641e3790e144aeaec5a4fda7e28ad0`

**FigCraft Note:** Skipped after 2 attempts due to a local MCP folder-root mismatch (`OneDrive\Dokumen\ArtCraft\Agents\FigCraft` in the open FigCraft window vs `Documents\ArtCraft\Agents\FigCraft` passed to `figcraft-cli mcp`). All spacing, surface layering, and card hierarchy rules are defined directly below.

---

## 1. Design Read, Dials & Anti-Slop Guardrails

**Design Read:** Consumer ADHD focus companion for adults on iOS and Android, in a Warm Paper Editorial tactile language, dial `ENERGY 2 / RHYTHM 3 / MOTION 2`.

### Core Craft Decisions (One-Line Reasons)
- **Why flatten secondary cards to quiet sand (`#F3ECE1`) and open canvas (`#FAF6F0`):** Today's screens stack 4 to 5 bordered white boxes of equal weight; reserving crisp `#FFFFFF` + warm shadow exclusively for **one primary focal card per screen** restores calm focal hierarchy immediately.
- **Why keep Tadstep's locked 10-token palette instead of Stitch's Material-3 mint/peach substitutions:** Stitch generated pastel mint (`#c5ecce`) and light peach (`#ffdbc9`) active surfaces; Phase 14A implementation keeps strictly verified WCAG AA Tadstep tokens (`#4B6E56` Forest + `#FFFFFF` text at `5.73:1`, `#C97B4B` Terracotta + `#2E2620` Ink at `4.54:1`) with zero dark mode and zero gradients.
- **Why `Fraunces` + `Plus Jakarta Sans` with wider section rhythm (`24pt` major gaps vs `12pt` internal gaps):** Editorial serifs give headlines, greetings, and tabular clock digits quiet character, while distinct inner-vs-outer spacing stops sections from blurring into one uniform vertical strip.
- **Why zero decorative status dots, zero routine button arrows, and zero em dashes:** Removes AI-template visual noise while keeping every functional icon, modal, toast, haptic, and conditional state intact.

---

## 2. Shared Visual System (`mobile/src/theme/tokens.ts`)

### Verified Light-Only WCAG AA Palette (Unchanged & Locked)
| Role | Token | Hex | Strict Pairing & Usage Rule |
| :--- | :--- | :--- | :--- |
| Canvas | `colors.canvas` | `#FAF6F0` | Primary screen ground; unboxed hero and editorial stat bands |
| Cream Stage | `colors.mascotStage` | `#F9F5EA` | Seamless stage for `<MascotStage />` and Cozy Room desk alcove |
| Elevated Paper | `colors.surfacePaper` | `#FFFFFF` | **Max 1 primary hero surface per viewport** (Focus Composer, Active Micro-Step slip, Celebration card, Modal sheets) |
| Quiet Sand | `colors.surfaceSand` | `#F3ECE1` | Supporting section wells (`Tiny Goals`, `Guided Routines`, `This Week's Rhythm`, decor rows, unselected pills) |
| Linen Hairline | `colors.borderLinen` | `#E8DFD3` | `1px` crisp structural separators (no heavy shadows on secondary rows) |
| Primary Ink | `colors.textEspresso` | `#2E2620` | Headings, primary copy, active icons, text on Terracotta (`4.54:1`+) |
| Muted Ink | `colors.textCocoa` | `#6B5E54` | Subtitles, metadata, captions, inactive tab labels (`>= 5.34:1`) |
| Forest CTA | `colors.sageCta` / `sageCtaPressed` | `#4B6E56` / `#3D5B47` | Primary pill CTAs (`#FFFFFF` text, `5.73:1`), active duration/energy/sound pills, progress fills |
| Sage Accent | `colors.sageAccent` | `#6B8E76` | Decorative only: circular timer ring arc, active equipped borders (never behind small white text) |
| Terracotta | `colors.terracotta` | `#C97B4B` | Reward moments only: Acorn badges, `+2` check-in chip, Bond `Lv` pill, Pro/Unlock pills (strictly `#2E2620` text) |
| Clay Alert | `colors.errorClay` | `#A63D2F` | Inline validation errors only (never overdue badges or broken streaks) |

### Surface Layering Hierarchy (3-Tier Paper Model)
| Tier | Surface Fill | Border | Shadow | Where Used |
| :--- | :--- | :--- | :--- | :--- |
| **Tier 0: Open Canvas** | `#FAF6F0` | None | None | Top headers, Focus Home mascot + greeting + energy strip, Cozy Room cumulative minutes band |
| **Tier 1: Quiet Well / Secondary Card** | `#F3ECE1` (or `#F9F5EA` for alcove) | `1px #E8DFD3` (optional hairline dividers inside) | None | `Tiny Goals` list, `Guided Routines` rail cards, `This Week's Rhythm`, Cozy Desk Sanctuary, Desk Decor list rows |
| **Tier 2: Primary Focal Surface / Sheet** | `#FFFFFF` | `1px #E8DFD3` (or `1.5px #6B8E76` for celebration) | `0 10px 24px rgba(46, 38, 32, 0.07)` (refine `shadows.elevated` slightly softer from `0.10` to `0.08`) | Focus Home **Focus Composer** card, Active Session **Micro-Step** slip, Cozy Room **Celebration** banner, `Park a thought` & `HomeCoachMarks` modals |

### Spacing, Radii & Typography Calibration
- **Spacing Rhythm:**
  - Horizontal gutter: `20pt` phones (`< 600dp`), `32pt` tablets (`>= 600dp`), centered inside `maxContentWidth: 540`.
  - Major section gap: increase from `12pt` (`spacing.md`) to **`22pt` to `24pt` (`spacing.lg`)** on Focus Home and Cozy Room so distinct sections breathe cleanly.
  - Internal card padding: **`20pt` (`spacing.gutter`)** on Tier 2 focal cards; **`14pt` to `16pt`** on Tier 1 supporting wells.
  - Adjacent touch control gap: minimum `10pt` to `12pt`, touch target floor `>= 44pt` (`48pt` on primary pills and buttons).
- **Radii Hierarchy (Deliberate Variation, Never All-Pill):**
  - Hero stages & modal sheets (`radii.sheet`): `28pt` to `32pt` (`borderCurve: 'continuous'`)
  - Focus Composer / standard cards (`radii.card`): `24pt` (`borderCurve: 'continuous'`)
  - Compact list rows & inner inputs (new `radii.input: 18` or `20`): `18pt` to `20pt` (`borderCurve: 'continuous'`)
  - Pill buttons, duration chips, status tags (`radii.pill`): `999`
- **Typography Scale Adjustments (`Fraunces` + `Plus Jakarta Sans`):**
  - Keep `display` (`Fraunces_600SemiBold`, `30/36`), `screenTitle` (`Fraunces_600SemiBold`, `24/30`), `cardTitle` (`PlusJakartaSans_600SemiBold`, `18/24`), `body` (`PlusJakartaSans_400Regular`, `16/24`), `button` (`PlusJakartaSans_600SemiBold`, `16/20`), `caption` (`PlusJakartaSans_500Medium`, `13/18`).
  - Upgrade `timerDigits` in `session.tsx` from `44/48` to **`48/52`** (`Fraunces_500Medium`, `tabular-nums`, `-0.5` letterSpacing) for clearer focal anchoring.
  - Use `Fraunces_600SemiBold` (`18/24`) for major section headings (`Today's 3 Tiny Goals`, `Guided Routines`, `This Week's Rhythm`, `Cozy desk decor`, `Hazel's desk`) instead of `Plus Jakarta Sans` `15px` so section headers establish editorial contrast against UI labels.
  - Upgrade Cozy Room cumulative minutes figure (`minutesValue`) to **`38/42`** (`Fraunces_600SemiBold`, `tabular-nums`).

---

## 3. Screen-by-Screen Polish Mapping

### Screen 1: Focus Home (`mobile/app/(tabs)/index.tsx`)
**Primary Goal:** Make starting a focus session the unmistakable focal point above the fold, while giving secondary rituals (`Tiny Goals`, `Guided Routines`, `This Week's Rhythm`) quiet editorial rhythm below.

| Region / Existing Control | Current State | Planned Phase 14A Polish |
| :--- | :--- | :--- |
| **Top Header Bar** (`TadstepLogo`, wordmark, `bondHeaderPill`, `acornPill`) | `bondHeaderPill` uses white `#FFFFFF` bordered pill; `acornPill` uses `#F3ECE1` sand. | Keep unboxed on `#FAF6F0` canvas. Set `bondHeaderPill` to quiet `#F3ECE1` sand (compact `minHeight: 44`, thinner `4px` track) and keep `acornPill` warm sand with subtle `#E8DFD3` border so header pills stay quiet and never outshine the hero. |
| **Welcome-Back Card** (`showWelcomeBack`) | White bordered card at top when `welcomeBackDaysAway >= 3`. | Preserve full behavior (`Start 5-min reset` + `Dismiss`); refine padding to `18pt` and `borderRadius: 24` with gentle `1.5px #6B8E76` border. |
| **Mascot Hero & Greeting** (`MascotStage`, `petSpeechBubble`, `promptCopy`) | `mascotSize` `sm`/`md`, `promptText` `19/25`. | Keep `<MascotStage />` completely unboxed directly on `#FAF6F0` with its soft `#F3ECE1` floor aura (no Stitch rectangle around mascot). Bump editorial greeting to `Fraunces_600SemiBold` `21/27` (`maxWidth: 320`, centered). Keep tap-to-pet + `petSpeechBubble` intact. |
| **Daily Energy Check-In** (`energyCheckInCard`, `energySummaryPill`, `energyRewardNotice`) | Wrapped in a full white bordered card (`#FFFFFF`) competing with the task input. | **Remove the outer white box:** place `"How is your energy right now?"` + Terracotta `+2` Acorn pill + 3 segmented `48pt` sand pills (`Foggy`, `Steady`, `Wired`) directly on the `#FAF6F0` canvas (`gap: 10`). Selected pill uses `#4B6E56` Forest fill + `#FFFFFF` text. Collapsed `energySummaryPill` sits cleanly as a centered quiet `#F3ECE1` pill (`minHeight: 44`). |
| **Primary Focal Card: Focus Composer** (`inputSection` + `durationSection` + `primaryActionsBlock`) | Currently 3 ungrouped flat blocks stacked below `tinyGoalsCard`, pushing the primary CTA down the page. | **Reorder above `Today's 3 Tiny Goals` and unify into the screen's single Tier 2 `#FFFFFF` paper card** (`borderRadius: 28`, `padding: 20`, `1px #E8DFD3` border, single `shadows.elevated`):<br>1. Input shell (`#FAF6F0` recessed interior, `borderRadius: 20`, `minHeight: 54`, focus border `#4B6E56`, clear `X` button).<br>2. Quick-starter row (`Pick for me` + 1 energy quick win) in `#F3ECE1` sand pills (`minHeight: 44`).<br>3. `pickerNotice` / `emptyNudge` (`Start a quiet 5m reset`) inline inside composer.<br>4. 4-pill Focus Window row (`2m`, `5m`, `15m`, `25m`, `minHeight: 46`; active pill `#4B6E56` + `#FFFFFF` text).<br>5. Full-width `54pt` primary Forest CTA (`Start {selectedDuration}m focus`).<br>6. Centered quiet secondary link (`Break it into tiny steps`, `minHeight: 44`) inside the bottom of the composer. |
| **Today's 3 Tiny Goals + 1-Min Warm-Up** (`tinyGoalsCard` / `tinyGoalsDoneRow`) | White bordered card placed above the task input; rows have no subtle dividers. | Move cleanly **below** the Focus Composer. Use a `Fraunces_600SemiBold` `18/24` section heading outside the box with `completedTinyGoals/3` count on left and `1-Min Warm-Up` (`minHeight: 44`, `hitSlop={layout.hitSlop}`, `#F3ECE1` sand + `#6B8E76` border) on right. Place the 3 checklist rows inside a **Tier 1 `#F3ECE1` quiet sand well** (`borderRadius: 24`) with `1px #E8DFD3` internal row hairlines; preserve the tappable `Try a 1-min warm-up or routine >` row (`minHeight: 48`) and `3/3 Daily Harmony Bonus` row (`tinyGoalsDoneRow`) identically. |
| **Guided Routines Rail** (`routinesSection`, `ROUTINE_PLAYLISTS`, `routineNotice`) | White bordered cards (`width: 224`) competing with primary surface. | Upgrade header `"Guided Routines"` to `Fraunces_600SemiBold` `18/24`. Restyle rail cards (`width: 236`, `borderRadius: 24`, `padding: 16`) to Tier 1 `#F3ECE1` sand with `1px #E8DFD3` border and `Fraunces_600SemiBold` `16/22` card titles (`Morning Launch`, etc.). Keep Free pill (`#FFFFFF` paper + `#2E2620`) vs Pro badge (`#C97B4B` Terracotta + `#2E2620`) and `Start routine` / `Unlock with Pro` action cleanly without decorative arrows. |
| **This Week's Rhythm** (`rhythmCard`) | White bordered card at bottom. | Restyle to Tier 1 `#F3ECE1` quiet sand container (`borderRadius: 24`, `padding: 18`, `1px #E8DFD3` border) with `Fraunces_600SemiBold` `17/22` title and calm 7-day circle dots (`28dp` diameter: `#4B6E56` with crisp `#FFFFFF` check on active days, `#FAF6F0` with `#E8DFD3` border on rest days, `2px #4B6E56` ring on today). Strictly zero streak numbers or red missed-day dots. |
| **Quick Tour Modal** (`HomeCoachMarks`) | Preserved intact (350ms focus-gated delay). | No structural change needed; verify shadow matches refined `shadows.elevated`. |

---

### Screen 2: Active Focus Session (`mobile/app/session.tsx`)
**Primary Goal:** Deepen visual stillness around the timer ring and desk buddy so nothing competes with the active countdown and single micro-step.

| Region / Existing Control | Current State | Planned Phase 14A Polish |
| :--- | :--- | :--- |
| **Top Status Bar** (`Focusing together` / `Session paused`, `{n}m window` badge) | `topBar` `paddingTop: 8`, flat caption + sand pill. | Keep unboxed, zero decorative status dots (clean typography only). Give `{n}m window` pill subtle `1px #E8DFD3` border and crisp `tabular-nums`. |
| **Parked Toast** (`parkedToast` with `MicroLottie acorn-pop`) | Inline pill at top of `contentColumn`. | Keep intact with subtle `shadows.elevated` so feedback lifts cleanly without jolting layout. |
| **Centerpiece Timer Ring & Mascot** (`timerStageWrap`, `RING_SIZE: 208`, `clockBlock`) | `RING_SIZE: 208`, `RING_STROKE: 7`, `timerDigits: 44/48`, `gap: 12`. | Expand ring stage slightly to **`220dp`** (`RING_STROKE: 7`, `#E8DFD3` track, `#4B6E56` Forest progress arc for crisper visibility against `#FAF6F0` canvas, `#F9F5EA` circular mascot well inside the ring). Increase countdown clock to **`48/52` `Fraunces_500Medium` `tabular-nums`** (`marginTop: 6`), with `"Hazel is working quietly right beside you."` in `14/20` `#6B5E54` cocoa. |
| **Active Micro-Step Anchor** (`focusCard`) | Flat white card (`borderRadius: 24`, `paddingVertical: 12`, `paddingHorizontal: 16`). | Elevate as the **sole Tier 2 `#FFFFFF` paper slip** on the screen (`borderRadius: 24`, `paddingHorizontal: 20`, `paddingVertical: 16`, `1px #E8DFD3` border, subtle `shadows.elevated`), giving the active step (`PlusJakartaSans_600SemiBold`, `17/23`) clear typographic breathing room above the muted parent task caption. |
| **Focus Soundscape Selector** (`soundSection`, `MicroLottie sound-wave`, 4 options) | `flexBasis: '48%'` 2x2 pills with `#F3ECE1` fill and `#4B6E56` active fill. | Keep exact 2x2 responsive pill grid (`minHeight: 48`, `gap: 10`, `Off`, `Brown Noise`, `Soft Rain`, `Cozy Cafe`) so long labels never clip on `360dp` phones. Align icon + label left with `Pro` Terracotta tag (`#C97B4B` + `#2E2620` text, `4.54:1` PASS) pinned cleanly on right for locked tracks. Keep `MicroLottie sound-wave` (`playing={!isPaused}`) aligned on the header right. |
| **Helper Notice** (`helperNotice`) | Plain muted caption text. | Keep calm centered `#6B5E54` caption with `paddingHorizontal: 12`. |
| **Thumb-Zone Action Dock** (`Pause`/`Resume`, `+5 min`, `Done early`, `Park a thought`) | White secondary buttons + `52pt` `Done early` CTA + `44pt` `Park a thought` below a `1px #E8DFD3` border. | Switch `Pause` and `+5 min` secondary buttons to quiet `#F3ECE1` sand pills (`minHeight: 48`, `1px #E8DFD3`) so the full-width **`54pt` `#4B6E56` Forest `"Done early"`** pill commands unmistakable visual priority. Keep `"Park a thought"` (`minHeight: 44`) centered quietly beneath with `Inbox` icon. |
| **Distraction Parking Lot Modal** (`parkingOpen`, `modalSheet`, `modalInput`, `modalError`, `Cancel`, `Park in Brain Dump`) | Centered `#FFFFFF` `radii.sheet` modal with `shadows.elevated`. | Preserve full behavior (timer keeps running uninterrupted); align `modalInput` radius to `20pt`, backdrop opacity `rgba(46, 38, 32, 0.40)`, and refined `shadows.elevated`. |

---

### Screen 3: Cozy Room (`mobile/app/(tabs)/room.tsx`)
**Primary Goal:** Replace the 4 stacked bordered white cards with a warm storybook sanctuary feel: one elevated arrival celebration (when present), one unified Cozy Desk + Companion Bond alcove, one unboxed editorial minutes metric, and a clean tactile decor list.

| Region / Existing Control | Current State | Planned Phase 14A Polish |
| :--- | :--- | :--- |
| **Top Header Bar** (`Cozy Room`, `acornBalancePill`, `settingsButton`) | `headerTitle` `22/28`, two `#F3ECE1` `44dp` controls on right. | Bump `"Cozy Room"` to `Fraunces_600SemiBold` `24/30`. Keep `acornBalancePill` (`minHeight: 44`, `#F3ECE1` sand + Terracotta acorn icon) and `settingsButton` (`44x44` circular sand button with `1px #E8DFD3`). |
| **Post-Session Celebration Banner** (`celebrationCard` when `sessionAcorns > 0`; `shortSessionCard` when `sessionAcorns === 0`) | `celebrationCard` is `#FFFFFF` with `1.5px #6B8E76` border; `shortSessionCard` is `#F3ECE1`. | Keep `celebrationCard` as the screen's **Tier 2 elevated `#FFFFFF` arrival card** (`borderRadius: 28`, `padding: 20`, `1.5px #6B8E76` border, `shadows.elevated`) with Terracotta `+N Acorns earned` pill (`#C97B4B` + `#2E2620`), `Fraunces_600SemiBold` `22/28` headline, and calm cocoa copy. Keep `shortSessionCard` (`< 60s`) as a quiet Tier 1 `#F3ECE1` card with honest zero-guilt copy. Preserve `leaves-confetti` overlay. |
| **Unified Cozy Desk Sanctuary + Integrated Bond Meter** (merges `roomStageCard` + `bondCard`) | Currently two separate bordered boxes (`bondCard` above `roomStageCard`). | **Merge into ONE cohesive `borderRadius: 32` Sanctuary container (`overflow: 'hidden'`, `1px #E8DFD3`):**<br>- **Upper Stage (`#F9F5EA` cream, `padding: 24`):** Interactive `<MascotStage />` (tap-to-pet preserved), `Fraunces_600SemiBold` `20/26` `"{mascotName}'s desk"` heading, and centered `#FFFFFF` pill chips (`1px #E8DFD3`) for equipped items (or calm helper caption if none equipped).<br>- **Integrated Bond Band (`#F3ECE1` warm sand footer inside the same container, `paddingHorizontal: 20`, `paddingVertical: 16`, top hairline `1px #E8DFD3`):** Terracotta `Lv {bond.level}` heart badge (`#C97B4B` + `#2E2620`), `{bond.title}`, tabular `{currentLevelXp} / {nextLevelXp} XP` (`#4B6E56`), `8dp` `#FAF6F0` track with `#4B6E56` fill, and `Next milestone` caption. Eliminates 1 full bordered card from the scroll stack! |
| **Cumulative Focus Strip** (`progressCard`) | Wrapped in a full white bordered card (`#FFFFFF`). | **Remove the card box completely (Tier 0 on `#FAF6F0` canvas, `paddingHorizontal: 4`, `paddingVertical: 4`):** Large `38/42` `Fraunces_600SemiBold` `tabular-nums` `{totalFocusedMinutes}` aligned on baseline with `16/22` `PlusJakartaSans_600SemiBold` `"Total minutes focused together"`, followed by the calm local-sessions caption (`#6B5E54`). |
| **Cozy Desk Decor Catalog** (`catalogSection`, all 8 `COZY_ROOM_ITEMS`, `roomNote`) | 8 white bordered `itemCard` rows (`borderRadius: 24`, `minHeight: 76`) stacked at equal visual weight. | Upgrade `"Cozy desk decor"` heading to `Fraunces_600SemiBold` `18/24`. Restyle rows to **Tier 1 `#F3ECE1` quiet sand (`borderRadius: 20`, `padding: 14`, `minHeight: 76`)** with a crisp `#FFFFFF` + `1.5px #6B8E76` border upgrade strictly for equipped items (`isEquipped`) so placed items pop gently without boxing the whole catalog. Keep 4 distinct WCAG AA action pill states:<br>- Equipped: `#4B6E56` Forest + `#FFFFFF` check + `"On desk"`<br>- Owned/unequipped: `#FFFFFF` paper + `1px #E8DFD3` + `#2E2620` `"Place on desk"`<br>- Affordable unlock: `#C97B4B` Terracotta + `#2E2620` acorn + `"Unlock · {cost}"`<br>- Locked: `#FAF6F0` muted pill + `#6B5E54` `"Need {n} more"`<br>Allow descriptions to wrap up to 2 lines (no mid-word clipping) and keep the tablet 2-column grid (`width >= 600`) intact. |
| **Anchored Bottom CTA** (`footer`, `Start a focus session`) | Full-width `52pt` `#4B6E56` pill inside `footer` (`#FAF6F0` + `1px #E8DFD3` top border). | Keep anchored above the 3-tab bar with `54pt` height, subtle lift shadow on the pill, and `paddingBottom: spacing.xxl + spacing.xl` scroll clearance so the 8th decor item (`Lo-Fi Vinyl Player`) never hides behind the dock. |

---

## 4. Planned Implementation Order (Phase 14A, Step 2 After Approval)

1. Update `mobile/src/theme/tokens.ts` (add `radii.input: 20`, soften `shadows.elevated` to `0 10px 24px rgba(46, 38, 32, 0.08)`, add `typography.sectionTitle` in `Fraunces_600SemiBold` `18/24`, bump `timerDigits` to `48/52`).
2. Apply Focus Home polish in `mobile/app/(tabs)/index.tsx` (Focus Composer Tier 2 hero above `Tiny Goals`, open-canvas Energy Check-In, Tier 1 sand wells for secondary rituals, preserve all `useRouter()` navigation and warm-up triggers).
3. Apply Active Focus Session polish in `mobile/app/session.tsx` (`220dp` timer ring, `48pt` clock, Tier 2 micro-step paper slip, clean soundscape pills with Terracotta Pro tags, sand secondary dock buttons, preserve timer timestamp sync + live activity + soundscapes + Parking Lot modal).
4. Apply Cozy Room polish in `mobile/app/(tabs)/room.tsx` (merged Cozy Desk Sanctuary + Bond footer, unboxed Cumulative Focus band, Tier 1 decor rows with crisp equipped highlight, preserve all 8 items, confetti, confetti reduced-motion guard, and tablet reflow).
5. Run full Phase 14A verification (`npx tsc --noEmit`, `npx expo-doctor`, static hygiene audit, zero em dashes, zero new dependencies).
