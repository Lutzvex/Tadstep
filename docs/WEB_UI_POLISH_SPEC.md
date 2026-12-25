# Tadstep Web Landing Page UI Polish Specification (Phase 15A)

**Status:** Design Spec Only (awaiting user approval before editing any file in `web/`)
**Scope:** Align the public Next.js landing page (`web/`, Next.js 16 + Tailwind CSS v4 + Framer Motion) with Tadstep's verified mobile **3-Tier Warm Paper** visual system, authentic shipped feature set, and editorial layout rhythm.

**Files Accounted For (Read-Only Audit Completed):**
- Tokens & Root Shell: `web/src/app/globals.css`, `web/src/app/layout.tsx`, `web/src/app/page.tsx`
- Copy & State Orchestration: `web/src/content/landingCopy.ts`, `web/src/components/LandingPage.tsx`
- Landing Sections: `Navbar.tsx`, `HeroSection.tsx`, `MascotVoteSection.tsx`, `BentoSection.tsx`, `ComparisonSection.tsx`, `PricingFaqSection.tsx`, `ClosingCtaSection.tsx`
- Untouched Contracts Preserved: `web/src/app/api/waitlist/route.ts`, `web/src/lib/waitlistClient.ts`, `web/src/app/privacy/page.tsx`, `web/src/app/terms/page.tsx`, `web/src/app/delete-account/page.tsx`, `web/src/components/LegalPageShell.tsx`
- Existing Verified Assets: `web/public/tadstep-logo.png`, `web/public/images/mascot-squirrel.jpeg` (Hazel), `web/public/images/mascot-capybara.jpeg` (Bara)

---

## 1. Design Read, Dials & Anti-Slop Craft Decisions

**Design Read:** Consumer ADHD focus companion landing page for adults, in a Warm Paper Editorial tactile style, dial `ENERGY 2 / RHYTHM 3 / MOTION 2`.

### Current Audit Findings & One-Line Craft Reasons
1. **Why cap elevated `#FFFFFF` paper to at most ONE primary focal surface per band:** Currently `BentoSection.tsx` stacks 4 equal-weight `#FFFFFF` cards (with nested inner boxes and a dark `bg-ink` lock-screen block), `MascotVoteSection.tsx` wraps 2 bordered mascot cards inside a giant `#FFFFFF` container, and `PricingFaqSection.tsx` places 3 `#FFFFFF` boxes in one section. Flattening secondary regions to Tier 0 `#FAF6F0` canvas and Tier 1 `#F3ECE1` quiet sand makes the single Tier 2 `#FFFFFF` surface per band unmistakably primary.
2. **Why drop the bulky dark `bg-ink` phone bezel in the hero and the dark lock-screen mock card:** Dark device chrome breaks Tadstep's strictly light-only warm paper identity and makes the hero look like a generic app template. Framing the interactive session preview directly as a soft tactile `#FFFFFF` paper surface (`rounded-[28px]`, `1px #E8DFD3`, warm shadow) with an overlapping `#F3ECE1` Home Screen Desk Buddy widget card keeps the whole viewport calm and cohesive.
3. **Why remove the 2 decorative SVG wave dividers and the eyebrow line above the H1:** Wave dividers add visual noise between bands where crisp `1px #E8DFD3` hairlines and intentional spacing do cleaner architectural work; folding "zero-camera body doubling" directly into the hero headline/subcopy avoids repetitive eyebrow clutter above the H1.
4. **Why replace the 4-box feature bento with a 6-chapter Editorial Feature Walkthrough:** The current bento grid omits flagship features already shipped in mobile (`1-Tap Energy Check-In`, `Cozy Room Sanctuary + Companion Bond`, `Home Screen Desk Buddy Widget`, `Distraction Parking Lot + Offline Soundscapes`) and mixes outdated copy (`Step 1 of 4`, missing `2m` Foggy starts). Pairing a numbered hairline chapter list with one elevated interactive preview stage showcases every real feature without box fatigue.
5. **Why keep `Fraunces` + `Plus Jakarta Sans`, 10 locked light-only WCAG AA tokens, and zero em dashes:** Matches the shipped mobile app 1:1 so users feel zero visual seam between landing page and app, while satisfying WCAG AA contrast (`>= 4.5:1` normal text, `>= 3:1` large display) across every surface.

---

## 2. Three Awwwards References & Key Takeaways

Curated via Awwwards MCP (`list_categories`, `search_sites`, visual screenshot inspection, and `get_site_details`; zero Playwright rebuilds or video captures):

| Reference | Recognition & Live URL | Layout, Spacing & Typographic Takeaways for Tadstep |
| :--- | :--- | :--- |
| **1. Agrumea Farm** (`agrumea-farm`) | Site of the Day (Score `7.33`, Design `7.4` / Content `7.4`), `https://www.agrumeafarm.it/en` | **Warm cream ground + botanical discipline:** Restricts the active palette to 2 dominant tones (warm paper + earthy botanical accent) so organic illustrations breathe on open canvas. Uses graceful editorial serif headlines, compact top pill controls, and generous open margins rather than boxed containers. |
| **2. a-lign studio** (`a-lign-studio`) | Honorable Mention (10 documented elements, 2-color palette), `https://www.a-lign.studio` | **Typographic restraint & single warm CTA contrast:** Pairs a confident display headline with a tight 2-line caption and one clear warm-accent CTA on calm light paper. Uses open whitespace as structure between sections instead of repeating identical card grids. |
| **3. Slate** (`slate`) | Nominee (Mobile & Apps + Clean), `https://slateteams.com/` | **Frameless light-mode consumer app showcase:** Uses a quiet pill navigation bar, deep forest-dark primary pill CTA, and rounded frameless mobile UI preview cards tucked cleanly beside the hero copy rather than heavy dark phone bezels. |

---

## 3. Shortlisted 21st.dev Patterns (Browse Mode Only, Zero Paid Code Fetches)

Inspected via free `21st` catalog browsing (rejected all dark-mode, neon, glassmorphic, glow, and generic bento patterns). All 3 patterns will be authored cleanly from scratch in Phase 15B using Tadstep's existing Tailwind CSS v4 + `globals.css` motion tokens + `framer-motion` (zero new packages, zero metered credits spent):

1. **Editorial Collage Hero (`id 19074`, `hero-04`)**
   - **Why shortlisted:** Asymmetric light-paper 2-column hero pairing a serif headline, concise sans subcopy, and primary pill CTA on the left with an overlapping 2-card tactile composition on the right.
   - **Tadstep adaptation:** Left column holds the H1, subheadline, and working waitlist form; right column layers the **Tier 2 `#FFFFFF` Interactive Focus Session preview** with a tucked **Tier 1 `#F3ECE1` Home Screen Desk Buddy Widget** card at bottom-right.
2. **Editorial Service List (`id 37530`, `editorial-service-list`)**
   - **Why shortlisted:** Clean light-surface numbered index (`01` to `06`) separated by thin `1px` hairlines with subtle hover indent and right-aligned micro-labels, avoiding repetitive icon-in-box bento grids.
   - **Tadstep adaptation:** Powers the left navigation rail of the `#how-it-works` **Interactive Feature Walkthrough**, controlling a single **Tier 2 `#FFFFFF` Live Product Stage** on the right (and expanding smoothly inline on phone widths).
3. **Ghost Accordion (`id 29230`, `accordion-ghost`) + Clean Rail Timeline (`id 2811`, `timeline`)**
   - **Why shortlisted:** Borderless numbered FAQ rows (`01`, `02`, ...) directly on the open canvas with `+` / rotate indicators and crisp hairlines, paired with a clean stepped timeline rail.
   - **Tadstep adaptation:** Replaces the boxed FAQ container in `PricingFaqSection.tsx` (reusing `.t-acc` smooth grid-row CSS transitions in `globals.css`) and adds Tadstep's transparent **14-Day Free Trial Timeline** (`Today` -> `Day 12 reminder` -> `Day 14 billing`) directly above the Monthly/Annual plan cards.

---

## 4. Shared Web Design System (`web/src/app/globals.css` & `layout.tsx`)

### Locked 10-Token Light-Only WCAG AA Palette (1:1 with Mobile `tokens.ts`)
| Role | CSS Variable | Hex | Strict Usage & Contrast Rule |
| :--- | :--- | :--- | :--- |
| Canvas (Tier 0) | `--tadstep-canvas` | `#FAF6F0` | Page ground, open editorial headers, unboxed FAQ & footer |
| Cream Stage (Tier 1 Alcove) | `--tadstep-cream` *(add)* | `#F9F5EA` | Seamless portrait well behind Hazel & Bara (replaces hardcoded `bg-[#F9F5EA]`) |
| Elevated Paper (Tier 2) | `--tadstep-surface` | `#FFFFFF` | **Max 1 primary focal surface per section band** |
| Quiet Sand (Tier 1 Well) | `--tadstep-surface-warm` | `#F3ECE1` | Supporting strips, unselected mascot/plan cards, feature rail band, widget chip |
| Linen Hairline | `--tadstep-border` | `#E8DFD3` | `1px` structural hairlines and section dividers |
| Primary Ink | `--tadstep-ink` | `#2E2620` | Headings, body copy, text on Terracotta (`4.54:1` PASS) |
| Muted Cocoa | `--tadstep-ink-muted` | `#6B5E54` | Subtitles, metadata, legal links (`>= 5.34:1` PASS on `#FAF6F0`/`#FFFFFF`) |
| Forest CTA | `--tadstep-sage-cta` / `-hover` | `#4B6E56` / `#3D5B47` | Primary pill CTAs (`#FFFFFF` text, `5.73:1` PASS), active pills, timer progress ring |
| Sage Accent | `--tadstep-sage` | `#6B8E76` | Decorative only: active borders, subtle check strokes (never behind small white text) |
| Terracotta | `--tadstep-terracotta` | `#C97B4B` | Reward & milestone accents only (Acorn chips, Bond Lv pill, Save 50% tag; strictly `#2E2620` text) |
| Clay Alert | `--tadstep-error` | `#A63D2F` | Inline form validation errors only |

### Additive Token Updates in `web/src/app/globals.css`
- Add `--tadstep-cream: #f9f5ea` and expose `--color-cream: var(--tadstep-cream)` in `@theme inline`.
- Add `--tadstep-radius-input: 1.25rem` (`20px`) and `--tadstep-radius-composer: 1.75rem` (`28px`), mirroring mobile `tokens.ts` (`radii.input: 20`, `radii.card: 24`, `radii.composer: 28`, `radii.sheet: 32`).
- Add `--tadstep-shadow-elevated: 0 10px 24px rgba(46, 38, 32, 0.08)` and utility class `.surface-tier-2` so Tier 2 elevation stays restrained and consistent across every band (zero heavy floating shadows on Tier 1 cards).
- Keep all existing `transitions-dev` motion tokens (`.t-press`, `.t-input`, `.t-success-check`, `.t-acc`), `prefers-reduced-motion` safeguards, base `cursor: pointer`, and `:focus-visible` outlines intact.

### Typography, Rhythm & 3-Breakpoint Responsive Reflow
- **Fonts:** `Fraunces` (`--font-display`, editorial headlines, numerals, prices, timer clock with `tabular-nums`) + `Plus Jakarta Sans` (`--font-sans`, UI copy, buttons, forms, navigation).
- **Fluid Scale:**
  - Hero H1: `clamp(2.35rem, 4.4vw, 3.6rem)` (`leading-[1.08]`, `tracking-[-0.025em]`)
  - Section H2: `clamp(1.75rem, 3vw, 2.5rem)` (`leading-[1.15]`, `tracking-[-0.02em]`)
  - Card / Chapter Title H3: `1.25rem` to `1.375rem` (`Fraunces`)
  - Body: `1rem` (`16px`, `leading-[1.65]`, max measure `60ch`)
- **Three Deliberate Responsive States (No Two-State Collapse):**
  - **Phone (`< 640px`):** `px-5 py-14`, single-column reflow, stacked waitlist form with full-width `48px` CTA, inline accordion expansion for feature chapters, compact sticky header (`h-16`) with labeled `"Menu"` toggle (`>= 44px`).
  - **Tablet / Small Laptop (`640px` to `1023px`):** `px-8 py-20`, balanced 2-column grids for Mascot Vote, Comparison, and Pricing, inline hero waitlist row, cleanly proportioned interactive previews without stretching single columns wall-to-wall.
  - **Desktop (`>= 1024px`):** `max-w-6xl mx-auto px-10 py-24`, asymmetric 12-column Hero (`7/5`) and Feature Walkthrough (`5/7`), generous vertical breathing room between bands.
- **Performance & Accessibility Locks:** Hero mascot `<img>` uses explicit `width` and `height` attributes, `fetchPriority="high"`, and is never lazy-loaded; all interactive targets maintain `>= 44px` hit height with `>= 10px` spacing; full keyboard `Tab` / `Enter` / `Space` / `Escape` support.

---

## 5. Section-by-Section Landing Page Blueprint

Every section uses a distinct composition (`RHYTHM 3`) while holding strictly to **at most one Tier 2 `#FFFFFF` focal surface per band**.

### Band 1: Sticky Header (`web/src/components/Navbar.tsx`)
- **Surface:** Tier 0 `#FAF6F0` (`bg-canvas/95`, `border-b border-border`, zero heavy glass blur).
- **Layout:** Left = `/tadstep-logo.png` (`32x32`) + `Fraunces` `"Tadstep"` wordmark; Center = 3 real anchor links (`How it works` -> `#how-it-works`, `Pricing` -> `#pricing`, `FAQ` -> `#faq`); Right = single `#4B6E56` Forest pill CTA (`Join Early Access`).
- **Mobile Reflow:** Replace bare hamburger icon with a quiet `#F3ECE1` bordered pill button carrying both the icon and visible `"Menu"` label (`min-h-[44px]`), closing cleanly on `Escape` or link selection.

### Band 2: Editorial Collage Hero (`web/src/components/HeroSection.tsx`)
- **Surface:** Tier 0 `#FAF6F0` open canvas; **1 Tier 2 `#FFFFFF` focal card** on the right.
- **Left Column (`lg:col-span-7`):**
  - Remove the standalone eyebrow line above H1.
  - Crisp `Fraunces` H1: `"Finally start the task you've been staring at all day."`
  - Calm cocoa subheadline folding in zero-camera body doubling, 1-tap micro-steps, and zero shame.
  - Inline waitlist form (`#waitlist-form`, preserving `submitWaitlistSignup` + `votedMascot` + `selectedPlanInterest` + idle/loading/success/error states): `#FFFFFF` `rounded-[20px]` input (`min-h-[52px]`, visible label/aria-label) + `#4B6E56` pill `"Join Early Access"` (`min-h-[52px]`).
  - Honest launch microcopy: `"iOS & Android · 14-day free trial, then $29.99/yr or $4.99/mo"`.
- **Right Column (`lg:col-span-5`, adapted from `hero-04` + `slate`):**
  - **Primary Tier 2 `#FFFFFF` Focal Card (`rounded-[28px]`, `border border-border`, `.surface-tier-2`, NO dark phone bezel):**
    - Top interactive 1-Tap Energy pill row (`Foggy · 2m`, `Steady · 15m`, `Wired · 25m`) that dynamically updates the live session timer & mascot speech line when clicked.
    - Circular Forest SVG timer ring (`#4B6E56` arc on `#E8DFD3` track) framing Hazel or Bara (`<img>` on `#F9F5EA` well, `fetchPriority="high"`, synced live to `votedMascot`), paired with `Fraunces` `tabular-nums` clock (`02:00` / `15:00` / `25:00`).
    - Warm `#F3ECE1` speech line + working `Done early` (shows calm `+1 Acorn · Still counts` confirmation state with reset) and `+5 min` buttons (`>= 44px`).
  - **Overlapping Secondary Tier 1 Card (`#F3ECE1` sand, `1px #E8DFD3`, zero shadow, tucked bottom-right on `sm+` / stacked cleanly below on `< 640px`):**
    - Compact **Home Screen Desk Buddy Widget** preview showing mini Hazel/Bara thumbnail, `"Ready for 5 quiet minutes?"`, and subtle `"Widget preview · 1-tap launch"` caption (non-interactive label so there are zero dead buttons).

### Band 3: Relatability & Pick Your Desk Coworker (`web/src/components/MascotVoteSection.tsx`)
- **Surface:** Tier 0 `#FAF6F0` canvas separated by a clean `1px #E8DFD3` top hairline (remove SVG wave divider and remove the giant outer `#FFFFFF` box!).
- **Top Sub-Band (`Sound familiar?`):** 3 asymmetric editorial callouts on Tier 1 `#F3ECE1` quiet sand strips (`rounded-[24px]`, `1px #E8DFD3`, subtle Terracotta opening quote glyph) presenting the 3 relatable ADHD friction truths without heavy boxes.
- **Bottom Sub-Band (`Pick your focus coworker`):**
  - Editorial `Fraunces` H2 + calm 1-line subtitle directly on `#FAF6F0` canvas.
  - 2 side-by-side companion cards (**Hazel** the Focused Squirrel & **Bara** the Chill Capybara, preserving `/images/mascot-squirrel.jpeg` & `/images/mascot-capybara.jpeg` inside `#F9F5EA` rounded portrait wells):
    - Unselected card stays quiet **Tier 1 `#F3ECE1` sand** (`1px #E8DFD3`, zero shadow).
    - Selected/voted card lifts as the band's **sole Tier 2 `#FFFFFF` card** (`border-2 border-sage-cta` + `.surface-tier-2`), updating the Hero, Feature Walkthrough, and Closing CTA mascot live.
  - Preserve the accessible `role="status"` vote confirmation bar with `"Jump to waitlist"` focus action.

### Band 4: Authentic 6-Feature Interactive Walkthrough (`web/src/components/BentoSection.tsx`)
- **Surface:** Tier 1 `#F3ECE1` quiet sand full-width band (`border-y border-border`) anchoring **1 Tier 2 `#FFFFFF` Live Interactive Stage** on the right (remove SVG wave divider and remove the 4 equal white bento cards + dark lock-screen block).
- **Header:** `Fraunces` H2 `"Built to lower the friction of starting"` + concise 1-line subtitle directly on the sand band.
- **Asymmetric 2-Column Layout (`lg:grid-cols-12`, adapted from `editorial-service-list` `37530`):**
  - **Left Rail (`lg:col-span-5`):** 6 numbered interactive chapter buttons (`role="tablist"` on desktop; accordion-like inline preview on `< 1024px` so mobile users see each preview directly beneath the chapter they tap), separated by `1px #E8DFD3` hairlines, covering every shipped mobile feature:
    1. `01` **1-Tap Energy Check-In** (`Foggy / Steady / Wired` sets a `2m`, `15m`, or `25m` start + `+2 Acorns` daily check-in)
    2. `02` **Instant 3-Step Breakdown** (turns one heavy task into 3 editable tiny steps starting at `<= 2 min`, via typing or Voice Brain Dump)
    3. `03` **Camera-Off Body Doubling** (`2m`, `5m`, `15m`, `25m` focus sessions with Hazel or Bara, `+5 min`, and guilt-free `Done early`)
    4. `04` **Cozy Room Sanctuary** (Companion Bond `Lv 1` to `Lv 10` XP, unlockable desk lamp/fern/mug/vinyl decor, cumulative minutes, zero streaks)
    5. `05` **Home Screen Desk Buddy Widget** (warm paper iOS & Android widget evolving across Ready, Celebrating, and Missed-You moods with 1-tap 5m launch)
    6. `06` **Offline Soundscapes & Distraction Parking Lot** (local Brown Noise, Soft Rain, Cozy Cafe loops plus a 1-tap parking modal so intrusive thoughts never derail focus)
  - **Right Stage (`lg:col-span-7`, sole Tier 2 `#FFFFFF` card, `rounded-[28px]`, `border border-border`, `.surface-tier-2`, `p-6 sm:p-8`):**
    - Renders an authentic, interactive warm-paper preview for the active chapter (for example: clicking `02` lets the visitor step through a real 3-step micro-breakdown; clicking `04` lets the visitor toggle a Cozy Room desk item like Warm Desk Lamp or Potted Fern on Hazel/Bara's desk preview; clicking `05` toggles the 3 widget moods `Ready / Celebrating / Missed you`). Every control inside the stage genuinely updates local preview state (zero dead controls).

### Band 5: Before vs After Comparison (`web/src/components/ComparisonSection.tsx`)
- **Surface:** Tier 0 `#FAF6F0` open canvas.
- **Layout:** Crisp 2-column contrast (`md:grid-cols-2`, `gap-6`) matching the exact mobile Tier 1 vs Tier 2 pairing:
  - Left card (`Typical To-Do & Focus Apps`): **Tier 1 `#F3ECE1` quiet sand** (`rounded-[24px]`, `1px #E8DFD3`, zero shadow, muted cocoa copy).
  - Right card (`Tadstep`): **sole Tier 2 `#FFFFFF` elevated card** (`rounded-[28px]`, `border-[1.5px] border-sage`, `.surface-tier-2`, Forest checkmarks, grounded points reflecting actual features like 1-tap Energy Check-In, 3-step micro-starts, and Cozy Room decor).

### Band 6: Transparent Pricing, 14-Day Trial Timeline & Editorial FAQ (`web/src/components/PricingFaqSection.tsx`)
- **Surface:** Tier 0 `#FAF6F0` open canvas (`border-t border-border`).
- **Part A: 14-Day Free Trial Timeline (adapted from `2811` Timeline, matching mobile `paywall.tsx`):**
  - Clean Tier 1 `#F3ECE1` stepped rail (`rounded-[24px]`, `1px #E8DFD3`, horizontal 3-step grid on `md+` / vertical left-rail timeline on phone) directly above the plan cards:
    - **Today:** Full Pro access unlocked. `$0` due today.
    - **Day 12:** Friendly local reminder 2 days before your trial ends.
    - **Day 14:** Your chosen plan begins. Cancel anytime in one tap.
- **Part B: Monthly vs Annual Plan Cards (`md:grid-cols-2`, preserving `$4.99/month` & `$29.99/year`):**
  - Default state: **Monthly (`$4.99/month`)** sits on **Tier 1 `#F3ECE1` quiet sand**; **Annual (`$29.99/year`, Terracotta `Best value · Save 50%` tag with `#2E2620` Ink text)** lifts as the **sole Tier 2 `#FFFFFF` elevated card** (`border-2 border-sage-cta` + `.surface-tier-2`).
  - If the visitor clicks `"Choose Monthly ($4.99/mo)"`, Tier 2 emphasis shifts cleanly to Monthly while passing `plan` to `onSelectPlanInterest` and focusing the closing waitlist form.
- **Part C: Borderless Editorial FAQ (`#faq`, adapted from `29230` Ghost Accordion):**
  - Remove the outer `#FFFFFF` card completely so questions sit directly on open `#FAF6F0` canvas with `1px #E8DFD3` hairline dividers, tabular `01` to `05` numerals in `#6B5E54`, and existing `.t-acc` smooth grid-row expand transitions.
  - Keep the 3 existing real user questions (waitlist cost, ADHD diagnosis requirement, iOS & Android support) and add 2 product-grounded answers matching shipped mobile behavior:
    - `04` *"What happens on Day 12 of the 14-day free trial?"* (explains the friendly reminder and 1-tap App Store / Google Play cancellation).
    - `05` *"Does Tadstep work offline, and what happens to my data?"* (explains local-first SQLite tasks/sessions, offline Brown Noise & default micro-steps, and permanent in-app account deletion).

### Band 7: Closing Waitlist Panel & Clean Footer (`web/src/components/ClosingCtaSection.tsx`)
- **Closing Panel:** One calm **Tier 2 `#FFFFFF` focal card** (`rounded-[32px]`, `border border-border`, `.surface-tier-2`) centered on `#FAF6F0` canvas featuring the `#F9F5EA` Hazel/Bara portrait, active `Coworker` and `Plan` selection pills (`#F3ECE1` sand), and the preserved `#closing-waitlist-form` (`submitWaitlistSignup`, full validation + success check animation + duplicate handling).
- **Footer:** Open `#FAF6F0` canvas (`border-t border-border`) with `/tadstep-logo.png`, calm tagline, copyright (`© 2026 Tadstep`), and all 4 required links preserved cleanly (`Privacy Policy` -> `/privacy`, `Terms of Service` -> `/terms`, `Delete Account` -> `/delete-account`, `support@tadstep.app` -> `mailto:support@tadstep.app`).

---

## 6. Non-Regression Checklist & Phase 15B Implementation Order

When approved for Phase 15B:
1. Update `web/src/app/globals.css` with additive `--tadstep-cream`, `--tadstep-radius-input`, `--tadstep-radius-composer`, and `.surface-tier-2` tokens (preserving all `transitions-dev` animations and reduced-motion rules).
2. Update `web/src/content/landingCopy.ts` to cover all 6 shipped features, 14-day trial timeline steps, and 5 real FAQs (zero em dashes, zero buzzwords, zero fake stats).
3. Refine `Navbar.tsx`, `HeroSection.tsx`, `MascotVoteSection.tsx`, `BentoSection.tsx` (6-chapter interactive walkthrough), `ComparisonSection.tsx`, `PricingFaqSection.tsx` (14-day trial timeline + ghost accordion), and `ClosingCtaSection.tsx`.
4. Leave `web/src/app/api/waitlist/route.ts`, `web/src/lib/waitlistClient.ts`, `web/package.json` (zero new dependencies), and all legal routes (`/privacy`, `/terms`, `/delete-account`) completely untouched.
5. Verify with `npx tsc --noEmit` and `npm run build` inside `web/`, static zero-em-dash check, and interactive browser verification across phone, tablet, and desktop breakpoints before declaring Phase 15B complete.
