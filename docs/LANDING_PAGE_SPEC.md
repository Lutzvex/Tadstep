# MASTER PROMPT: Build the High-Converting Waitlist Landing Page for "Nibble"

## 1. Role, Active Skills & Execution Rules
Act as a senior product designer and frontend engineer. Before writing UI code, activate and strictly follow the installed project/global skills:
- `antislop`, `antislop-ui`, `antislop-copywriting`, `antislop-human`, `antislop-code`
- `impeccable`, `design-md`, `transitions-dev`
- `vercel-react-best-practices`, `supabase`

**Anti-Slop Mandate:**
- Do NOT produce generic dark-mode SaaS, purple/blue neon gradients, glassmorphism, robotic stock icons, or walls of text.
- Every visual decision must feel hand-crafted, warm, editorial, and calm for ADHD brains (low visual stimulation, zero guilt, high scannability).

---

## 2. Product Context
- **App Name:** Nibble (iOS & Android mobile subscription app, global English market)
- **Core Value Prop:** Zero-camera ADHD body doubling & 1-tap micro-step companion. Shrinks overwhelming tasks into tiny 2-minute starts and sits quietly beside the user until done.
- **Validation Goal (14-Day Fake Door Test):**
  1. Capture early waitlist emails.
  2. Run a live **Mascot A/B Vote** (`Focused Squirrel` vs `Chill Capybara`).
  3. Measure Founding Member plan interest (`$4.99/mo` vs `$39/yr`).

---

## 3. Curated Human-Designed References & Adaptation Notes
Study the aesthetic principles and layout rhythm of these verified references (borrow their restraint, warmth, and character integration—never copy verbatim):

### Warm Editorial Waitlist & Wellness References
- **Soma (Quaev Studios):** https://onepagelove.com/soma
  - *Adopt:* Refined ivory/cream canvas, generous whitespace, calm editorial serif typography, and unhurried pacing for a mental-state waitlist page.
- **SafeStep (Hannah King):** https://onepagelove.com/safestep
  - *Adopt:* Soft green accents, approachable illustrative feel, and realistic device mockups showing the actual in-app experience early on the page.
- **Great Minds (Compass):** https://onepagelove.com/great-minds
  - *Adopt:* Consistent mascot character presence across sections and subtle organic wavy section dividers to break rigid horizontal boxes.
- **Dawn (Lapa Ninja):** https://www.lapa.ninja/post/joindawn/
  - *Adopt:* Warm serif headings paired with earthy tones for judgement-free emotional support; clean Hero -> Features -> FAQ rhythm.
- **Helti (Juno Studio / Land-book):** https://land-book.com/websites/28614-helti-wellness-html5-responsive-website-template
  - *Adopt:* Clean whitespace ratios and delicate outline-style visual rhythm.
- **Lapa Ninja Wellness Gallery:** https://www.lapa.ninja/category/wellness/

### Mascot Motion, Interactive Character & Real-World Conversion References
- **Finch:** https://finchcare.com/
  - *Adopt:* Ultra-short emotional hero framing centered on caring for a companion while caring for yourself.
- **Focus Friend (Hank Green):** https://www.yourfocusfriend.com/
  - *Adopt:* Honest, cozy, human-feeling beta/waitlist signup tone—zero stiff startup hype.
- **ALTS Digital Cartoon Avatar (Bürocratik / Awwwards):** https://www.awwwards.com/inspiration/alts-digital-cartoon-avatar-team-page
  - *Adopt:* Playful interactive hover/selection micro-interactions for the **Mascot A/B Vote** cards so choosing Squirrel vs Capybara feels tactile and alive.
- **Mobbin Streak Study & Duolingo Motion System:**
  - https://mobbin.com/blog/streaks-are-about-losing-a-study-of-859-streak-designs
  - https://mobbin.com/awards/app/688f6e68-12be-4b63-80b7-8377c8482911
  - *Adopt:* Deliberately invert punishing streak mechanics into Nibble's "Zero-Shame Progress" (total minutes focused together + acorns).
- **Dribbble Minimalist Mascot & Onboarding References:**
  - https://dribbble.com/search/mascot-minimal
  - https://dribbble.com/shots/27964394-AI-Productivity-Assistant-Modern-Mobile-App-Animation

---

## 4. Visual Design System (Save as `DESIGN.md` First)
- **Palette:**
  - Canvas Background: `#FAF6F0` (Warm Cream)
  - Elevated Surface: `#FFFFFF` (Soft Paper) & `#F3ECE1` (Sand Tint)
  - Borders: `1px solid #E8DFD3`
  - Primary Text: `#2E2620` (Deep Espresso)
  - Secondary Text: `#6B5E54` (Muted Cocoa)
  - Primary CTA & Positive Highlight: `#6B8E76` (Calming Sage Green, hover `#587862`)
  - Accent / Badges: `#C97B4B` (Warm Acorn Terracotta)
- **Typography:**
  - Headings: `Fraunces` (soft optical serif, friendly weights 500–600)
  - Body & UI: `Plus Jakarta Sans` (clean, legible, generous line-height `1.6`)
- **Shape & Motion:**
  - Cards: `rounded-3xl` (`24px–32px`), buttons: `rounded-full` (pill).
  - Subtle organic SVG wavy dividers between major sections.
  - Gentle spring transitions (`transitions-dev` principles, respecting `prefers-reduced-motion`). No jittery or flashing animations.

---

## 5. Page Architecture (6 Sections + Exact English Copy)

### Top Navbar (Minimal & Sticky)
- Left: `Nibble` wordmark + small acorn/leaf SVG mark.
- Right: Anchor links (`How it works`, `Pricing`, `FAQ`) + 1 Sage Green pill CTA (`Join Early Access`) that smooth-scrolls to the waitlist input.

### Section 1: Benefit-First Hero (Above the Fold, 2-Column Split)
- **Left Column:**
  - Eyebrow pill: `Zero-camera body doubling for ADHD brains`
  - H1: `Finally start the task you’ve been staring at all day.`
  - Subheadline: `Nibble shrinks overwhelming chores and desk work into tiny 2-minute starts—then sits quietly beside you until it’s done. No awkward video calls. No angry red overdue badges.`
  - Inline Waitlist Form: Email input (`you@example.com`) + Sage Green button (`Join Early Access`).
  - Microcopy: `iOS & Android · Lock in 50% off Founding Member pricing`
- **Right Column (Live Interactive App Preview Mockup):**
  - Realistic iPhone frame displaying Nibble's **Active Body Doubling Session** (NOT a login screen):
    - Mascot image (`/images/mascot-squirrel.jpg` or toggleable with `/images/mascot-capybara.jpg`) sitting at the mini wooden desk.
    - Soft circular sage-green timer (`14:20`, no stressful ticking seconds).
    - Speech bubble: `"Big mess, tiny start. Let’s just move 3 mugs to the sink?"`
    - Subtle bottom controls: `Done early` and `+5 min`.

### Section 2: Early Relatability Bar + Interactive Mascot A/B Vote
- **Relatability Strip (`Sound familiar?`):** 3 sand-tinted cards:
  1. `"I know how to clean my room. I just physically can’t start."`
  2. `"Video body doubling works—until being on camera drains my whole battery."`
  3. `"One missed day on a habit app and the red overdue wall makes me uninstall."`
- **Interactive Mascot A/B Vote Card (`Help shape Nibble` / `Pick your focus coworker`):**
  - Subtitle: `Before we launch, vote for the companion you’d actually want sitting on your desk—then drop your email to lock in early access.`
  - 2 large, tactile selectable cards side-by-side (selecting one highlights the card with a sage border, stores `voted_mascot` in React state, and optionally updates the Hero phone preview):
    - **Card A (`squirrel`):** Image `/images/mascot-squirrel.jpg` · Title `Focused Squirrel` · Badge `Playful & relatable` · Copy: `The only squirrel that won’t distract you. Collects acorns with you for every 2-minute step.` · Button: `Vote Squirrel`
    - **Card B (`capybara`):** Image `/images/mascot-capybara.jpg` · Title `Chill Capybara` · Badge `Calm & grounding` · Copy: `Unbothered calm energy for noisy brains. Sips tea beside you while you work.` · Button: `Vote Capybara`
  - Selected confirmation banner: `Vote saved! Enter your email below to claim early access with your favorite coworker.`

### Section 3: Modular 4-Card Bento Grid (`Designed to lower the friction of starting`)
Asymmetric 2x2 Bento Grid where each card includes a crisp custom mini-UI preview:
1. **Wide Card — `1-Tap Micro-Steps`:** `Turn “Clean my room” into a 2-minute start` — `Tap “I’m stuck” and Nibble breaks one heavy task into tiny physical steps. You only ever see one step at a time—no overwhelming lists.` *(Mini-UI: single calm step card `Step 1 of 4 · Toss 3 visible wrappers · 2 min`)*
2. **Card — `Camera-Off Body Doubling`:** `Feel accompanied, never watched` — `Start a 5, 15, or 25-minute session whenever you need it. Your desk buddy works right alongside you—no booking slots, no strangers, no camera.` *(Mini-UI: 5m / 15m / 25m quick-start pills)*
3. **Card — `Zero-Shame Progress`:** `No red walls. No broken streaks.` — `Stopped 6 minutes into a 25-minute session? Still a win. Nibble tracks your total minutes focused together and celebrates simply showing up.` *(Mini-UI: warm badge `142 minutes focused together` + acorn counter)*
4. **Wide Card — `Lock Screen Buddy`:** `Stays with you while your phone stays locked` — `With iOS Live Activities and Android Lock Screen timers, Nibble keeps you gently anchored without pulling you back into notifications.` *(Mini-UI: compact iOS Lock Screen Live Activity pill preview)*

### Section 4: Old Way vs. Nibble (`Built for how ADHD brains actually work`)
Two side-by-side cards:
- **Left (Muted neutral): `Typical To-Do & Focus Apps`**
  - Opens to a wall of 27 overdue tasks
  - Requires live video calls with strangers to feel accountable
  - Punishes missed days with broken streaks and guilt
  - Leaves you staring at “Do taxes” with no idea where to start
- **Right (Warm cream with sage border): `Nibble`**
  - Opens to one calm prompt: “What are you avoiding right now?”
  - On-demand cozy companion—zero camera, zero small talk
  - Every minute earns acorns & cozy decor for your buddy’s room
  - Shrinks any daunting task into a ridiculously small 2-minute step

### Section 5: Founding Member Pricing + 3-Item FAQ
- Header: Badge `Founding Member Offer` · H2 `Honest pricing. Zero surprise charges.` · Subheadline `We’re launching soon on iOS & Android. Early waitlist members lock in 50% off for life—starting with a 14-day free trial.`
- **2 Selectable Pricing Cards** (clicking a card records `selected_plan_interest` in state and scrolls to email signup):
  - **Founding Monthly:** `$4.99 /month` (strikethrough `$9.99/mo after launch`) · `Cancel in one tap anytime.`
  - **Founding Annual** (highlighted with sage border + terracotta `Best value` pill): `$39 /year` (strikethrough `$79/yr after launch`) · `14-day free trial + exclusive Founding Room decor.`
- **3 Expandable FAQ Accordions:**
  1. `Do I have to pay today to join the waitlist?` -> `Nope. Joining the waitlist is 100% free with no credit card required. You’ll simply get first access and your 50% Founding Member rate when we launch.`
  2. `Do I need an official ADHD diagnosis to use Nibble?` -> `Not at all. We designed Nibble around ADHD executive dysfunction, but anyone who struggles with procrastination, overwhelm, or working alone will feel right at home.`
  3. `Will Nibble work on both iPhone and Android?` -> `Yes—we’re building Nibble for both iOS and Android, with Lock Screen timers and offline-first focus sessions.`

### Section 6: Closing CTA + Quiet Footer
- Centered sand-tinted rounded banner with mascot artwork:
  - H2: `Ready for a gentler way to get things done?`
  - Subheadline: `Save your Founding spot and we’ll let you know the moment Nibble is ready to sit at your desk.`
  - Email input (`you@example.com`) + button (`Save my Founding spot`).
  - Success state: `You’re on the list! We’ll only email you when early access opens—no spam, ever.`
- Footer: `Made with calm energy for easily overwhelmed brains. © 2026 Nibble.`

---

## 6. Technical Deliverables & Implementation Steps
1. **Stack:** Next.js (App Router) + TypeScript + Tailwind CSS + Framer Motion (lightweight animations only) + Supabase JS client.
2. **Step 1:** Generate `DESIGN.md` and `src/content/landingCopy.ts` first.
3. **Step 2:** Create the Supabase migration SQL for `waitlist_signups`:
   - `id uuid primary key default gen_random_uuid()`
   - `email text unique not null`
   - `voted_mascot text check (voted_mascot in ('squirrel', 'capybara'))`
   - `selected_plan_interest text check (selected_plan_interest in ('monthly', 'annual'))`
   - `created_at timestamptz default now()`
   - Enable RLS with an `INSERT`-only policy for `anon` (never allow `SELECT` on emails from client).
4. **Step 3:** Build a Next.js Route Handler (`app/api/waitlist/route.ts`) with email validation, graceful duplicate-email handling, and clean error states.
5. **Step 4:** Build modular, accessible components (`HeroSection`, `MascotVoteSection`, `BentoSection`, `ComparisonSection`, `PricingFaqSection`, `ClosingCtaSection`), fully responsive down to `375px` mobile screens.
6. **Step 5:** Run a final visual & code audit against `impeccable` and `antislop-ui` (check contrast ratios, mobile padding, typography hierarchy, and zero console/hydration warnings).