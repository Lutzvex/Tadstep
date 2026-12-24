# Design System: Nibble

**Product:** Nibble (iOS & Android zero-camera ADHD body doubling and 1-tap micro-step companion)  
**Aesthetic Direction:** Warm Cozy Minimalism  
**Design Read:** Consumer wellness waitlist landing page for adults with ADHD and executive dysfunction, in a Warm Cozy Minimalism editorial language.  
**Dial:** `ENERGY 2 / RHYTHM 3 / MOTION 2`

---

## 1. Visual Theme & Atmosphere

Nibble feels like sitting down at a sunlit wooden desk beside a quiet, unhurried friend. Every visual choice lowers cognitive friction for easily overwhelmed brains: low visual stimulation, wide breathing room, warm paper tones, tactile rounded shapes, and zero guilt or urgency.

### Grounding in Inspected Visual References
Four live reference sites were inspected directly alongside the adaptation notes in `docs/LANDING_PAGE_SPEC.md`:

- **Soma (`onepagelove.com/soma`):** Borrow the ultra-airy warm ivory negative space, unhurried editorial pacing, soft medium-weight serif display headings, and short 2 to 4 line copy blocks. Reject its dark floating UI cards.
- **SafeStep (`onepagelove.com/safestep`):** Borrow the sunlit sage-green accent on an ivory canvas, flat bordered cards with generous corner rounding, and a realistic iPhone mockup (`~45%` hero column width) framed inside a soft sage-tinted container that shows the real in-app screen above the fold. Reject its dark forest-charcoal bands and wide-tracked uppercase monospace labels.
- **Finch (`finchcare.com`):** Borrow the emotionally grounded companion framing where caring for a cozy buddy mirrors caring for yourself. Reject its high-saturation sky-blue/emerald game palette and thick sticker-outlined display text.
- **Focus Friend (`yourfocusfriend.com`):** Borrow the handcrafted oatmeal-cream warmth, flat 1px bordered surfaces (no heavy drop shadows), cozy terracotta and sage accents nested harmoniously on a single warm canvas, and candid, human waitlist tone free of startup hype. Keep Nibble's soft circular radii (`24px` to `32px`) instead of Focus Friend's sharp-angled leaf corners.
- **Additional Spec Anchors (`Great Minds`, `ALTS Digital`, `Mobbin Streak Study`):** Carry a consistent mascot presence across sections, separate major bands with subtle organic SVG wavy dividers, make the Mascot A/B Vote cards feel tactile on hover and selection, and invert punishing streak UI into Zero-Shame Progress (total minutes focused together plus acorns).

### Identity Motif & Liveliness Levers
- **One focal point per screen:** Each viewport anchors around a single clear action or moment (the hero email form + live buddy phone, the two mascot vote cards, the wide micro-step preview, the Nibble comparison card, the Founding Annual offer, the closing sand banner).
- **Whitespace as structure:** Generous warm-cream margins separate ideas instead of nested boxes or heavy horizontal rules.
- **One deliberate accent:** Warm Acorn Terracotta (`#C97B4B`) appears sparingly at key moments (the Founding Member / `Best value` callout and acorn highlights) so it lands with warmth rather than flooding the page.
- **Repeated motif:** Soft organic wave transitions paired with warm linen borders (`#E8DFD3`) and desk-buddy character moments.

---

## 2. Color Palette & Roles

The active palette stays strictly light-only (`color-scheme: light`) and is capped at two chromatic families (Sage and Terracotta) over warm cream/espresso neutrals (antislop R-21, R-29).

| Descriptive Name | CSS Variable / Tailwind Token | Hex | Functional Role |
|---|---|---|---|
| **Warm Cream Canvas** | `--nibble-canvas` / `bg-canvas` | `#FAF6F0` | Primary page background; replaces harsh `#FFFFFF` glare with calm paper warmth. |
| **Soft Paper** | `--nibble-surface` / `bg-surface` | `#FFFFFF` | Elevated cards, email inputs, pricing cards, and active phone preview surfaces. |
| **Sand Tint** | `--nibble-surface-warm` / `bg-surface-warm` | `#F3ECE1` | Secondary calm surface for relatability cards, alternating wavy bands, and the closing CTA banner. |
| **Warm Linen Border** | `--nibble-border` / `border-border` | `#E8DFD3` | Crisp `1px` structural hairline separating paper surfaces without heavy drop shadows. |
| **Deep Espresso Ink** | `--nibble-ink` / `text-ink` | `#2E2620` | Primary headings, primary body copy, keyboard focus rings, and text on terracotta badges. |
| **Muted Cocoa Ink** | `--nibble-ink-muted` / `text-ink-muted` | `#6B5E54` | Subheadlines, helper microcopy, post-launch strikethrough prices, and footer text. |
| **Calming Sage Accent** | `--nibble-sage` / `bg-sage` / `border-sage` | `#6B8E76` | Decorative accents, selected card borders, soft circular timer ring, subtle badges/illustrations, and UI highlights. Never used behind small white text. |
| **Deep Sage CTA** | `--nibble-sage-cta` / `bg-sage-cta` | `#4B6E56` | Accessible primary CTA button fills (`Join Early Access`, `Save my Founding spot`, vote actions) and interactive sage text links. |
| **Forest Sage Hover** | `--nibble-sage-cta-hover` / `bg-sage-cta-hover` | `#3D5B47` | Hover and pressed fill state for Deep Sage CTA buttons. |
| **Warm Acorn Terracotta** | `--nibble-terracotta` / `bg-terracotta` | `#C97B4B` | Deliberate warm accent for `Best value` / Founding badges and acorn markers. Always paired with Deep Espresso (`#2E2620`) text. |

### Verified WCAG 2.x Contrast Matrix (antislop R-25)
Computed with `.agents/skills/antislop-human/contrast-check.py`:

| Pairing (Foreground on Background) | Ratio | Normal Text (4.5:1) | Large Text (3.0:1) | Usage Rule |
|---|---|---|---|---|
| Deep Espresso (`#2E2620`) on Warm Cream (`#FAF6F0`) | `13.79:1` | PASS | PASS | Primary page copy and headings |
| Deep Espresso (`#2E2620`) on Soft Paper (`#FFFFFF`) | `14.85:1` | PASS | PASS | Card headings and input text |
| Deep Espresso (`#2E2620`) on Sand Tint (`#F3ECE1`) | `12.65:1` | PASS | PASS | Relatability quotes and closing banner |
| Muted Cocoa (`#6B5E54`) on Warm Cream (`#FAF6F0`) | `5.82:1` | PASS | PASS | Subheadlines and microcopy |
| Muted Cocoa (`#6B5E54`) on Soft Paper (`#FFFFFF`) | `6.26:1` | PASS | PASS | Card descriptions and FAQ answers |
| Muted Cocoa (`#6B5E54`) on Sand Tint (`#F3ECE1`) | `5.34:1` | PASS | PASS | Sand-surface supporting copy |
| Soft Paper (`#FFFFFF`) on Deep Sage CTA (`#4B6E56`) | `5.73:1` | PASS | PASS | Primary CTA buttons and small white labels |
| Soft Paper (`#FFFFFF`) on Forest Sage Hover (`#3D5B47`) | `7.54:1` | PASS | PASS | Primary CTA hover/active state |
| Deep Sage CTA (`#4B6E56`) on Warm Cream (`#FAF6F0`) | `5.32:1` | PASS | PASS | Interactive sage links and small sage labels |
| Deep Sage CTA (`#4B6E56`) on Sand Tint (`#F3ECE1`) | `4.88:1` | PASS | PASS | Interactive sage labels on sand bands |
| Deep Espresso (`#2E2620`) on Terracotta (`#C97B4B`) | `4.54:1` | PASS | PASS | Terracotta badges (`Best value`) and pills |
| Calming Sage (`#6B8E76`) on Warm Cream (`#FAF6F0`) | `3.39:1` | FAIL | PASS | Decorative borders, timer rings, icons, and large accents only |

---

## 3. Typography Rules

Typography pairs an approachable editorial serif with an open humanist sans-serif, loaded via `next/font/google` in `web/src/app/layout.tsx` (zero external font FOUT or unstyled fallback flashes).

- **Display & Section Headings:** `Fraunces` (`--font-fraunces`, variable font with `SOFT`, `WONK`, and `opsz` optical axes).
  - **Why this typeface (R-06):** Soft optical serifs feel hand-crafted, editorial, and comforting rather than sterile corporate sans or generic developer monospace.
  - **Weights & Tracking:** Medium (`500`) to Semi-Bold (`600`), tight calm display tracking (`-0.02em`), line-height `1.12` to `1.22`.
  - **Responsive Scale (fluid `clamp()`):**
    - Hero `H1`: `clamp(2.25rem, 4.5vw, 3.5rem)` (`36px` mobile to `56px` desktop)
    - Section `H2`: `clamp(1.75rem, 3vw, 2.5rem)` (`28px` mobile to `40px` desktop)
    - Card `H3`: `1.25rem` to `1.5rem` (`20px` to `24px`)
- **Body, Controls & UI Copy:** `Plus Jakarta Sans` (`--font-plus-jakarta-sans`).
  - **Why this typeface (R-06):** Generous x-height and open geometric counters keep instructions scannable at a glance for ADHD readers without visual crowding.
  - **Weights & Leading:** Regular (`400`) for body paragraphs with generous `1.6` line-height (`16px` to `18px`), Medium (`500`) and Semi-Bold (`600`) for buttons, form labels, and navigation items.
  - **Case Discipline:** Use natural sentence case for labels, badges, and buttons. Avoid wide-tracked ALL-CAPS tech eyebrows (`HOW IT WORKS`, `FEATURES`) and large monospace headings.

---

## 4. Component Stylings

- **Buttons:**
  - **Shape:** Full pill-shaped (`9999px`) for primary CTAs and quick-duration chips (`5m`, `15m`, `25m`), keeping minimum `44px` tap target height (`48px` for main CTA buttons, R-03).
  - **Primary CTA:** Solid Deep Sage CTA (`#4B6E56`) fill with Soft Paper (`#FFFFFF`) semi-bold text (`5.73:1`). Hover transitions smoothly to Forest Sage Hover (`#3D5B47`, `7.54:1`) with a gentle tactile press (`scale(0.98)`). No decorative trailing arrows by default (R-08).
  - **Secondary / Quiet Controls:** Soft Paper (`#FFFFFF`) or Sand Tint (`#F3ECE1`) fill with a `1px solid #E8DFD3` Warm Linen border and Deep Espresso (`#2E2620`) text; hover deepens the border to Calming Sage (`#6B8E76`).
  - **Disabled & Focus States:** Disabled buttons show `cursor: not-allowed` with reduced contrast feedback and blocked submission; keyboard focus always renders a `2px solid #2E2620` outline offset `2px` (R-32, R-39).
- **Cards & Containers:**
  - **Corner Roundness:** Generously rounded corners (`24px` / `1.5rem` via `rounded-card` for standard cards; `32px` / `2rem` via `rounded-panel` for the hero phone frame, mascot vote container, and closing sand banner). Never pill-shaped cards (R-11).
  - **Depth & Elevation:** Mostly flat paper architecture separated by Warm Linen borders (`1px solid #E8DFD3`) and background tone shifts (`#FAF6F0` <-> `#FFFFFF` <-> `#F3ECE1`). Reserve one whisper-soft warm shadow (`0 18px 40px -24px rgba(46, 38, 32, 0.14)`) solely for the Hero iPhone mockup and the actively selected Mascot/Pricing card so elevation signals real priority (R-12).
  - **Selection State (Mascot Vote & Pricing):** Selected cards swap to a crisp `2px solid #6B8E76` Calming Sage border, a subtle `#FAF6F0` warm tint, and a clear text/check confirmation state (never color-only, never neon glow; R-13, C-4).
  - **Flat Container Discipline:** Keep one container layer per group. Avoid bordered cards stacked inside bordered cards with icons boxed inside tinted squares (antislop Nested Boxes).
- **Inputs & Waitlist Forms:**
  - **Shape & Stroke:** Pill-shaped (`9999px`) on desktop inline forms or softly rounded (`20px` to `24px`) stacked full-width inputs on mobile, filled with Soft Paper (`#FFFFFF`) and a `1px solid #E8DFD3` border (strengthened to `#4B6E56` on focus alongside the `:focus-visible` ring).
  - **Labels & States:** Always pair every input with an explicit `<label>` (visible or `.sr-only` paired with clear helper copy), honest placeholder (`you@example.com`), and all three live states: loading spinner with text (`Saving your spot...`), specific inline error message with `role="alert"`, and calm confirmation message on success (R-27, R-39).
- **Badges & Callouts:**
  - **Terracotta Accent Pill (`Best value`):** Solid Warm Acorn Terracotta (`#C97B4B`) pill with Deep Espresso (`#2E2620`) medium text (`4.54:1` PASS).
  - **Soft Sage / Sand Tags:** Soft sand (`#F3ECE1`) or pale sage-tinted pill with Deep Espresso (`#2E2620`) or Deep Sage CTA (`#4B6E56`) text (`>= 4.88:1`). Zero pulsing status dots, zero glow, zero generic "AI Powered" badges (R-09).
- **Organic Section Dividers:**
  - Subtle single-curve inline SVG waves (`height: 32px` to `48px`, `preserveAspectRatio="none"`, `aria-hidden="true"`) bridging Warm Cream (`#FAF6F0`) and Sand Tint (`#F3ECE1`) sections so horizontal bands feel soft and editorial instead of stacked SaaS rectangles.
- **Hero Live App Preview Mockup & Mascot Art:**
  - Realistic matte Deep Espresso (`#2E2620`) phone frame (`~42%` to `45%` desktop width) nestled on a gently rounded Sand Tint (`#F3ECE1`) backdrop, displaying the Active Body Doubling Session immediately (mascot at desk, soft circular `#6B8E76` sage timer ring showing `14:20` with zero stressful ticking seconds, friendly speech bubble, and quiet `Done early` / `+5 min` actions).
  - Mascot artwork (`/images/mascot-squirrel.jpeg`, `/images/mascot-capybara.jpeg`, native `1024x1024`) renders with explicit `width` and `height`, `object-cover`, soft `20px` to `24px` corners, and `priority` (`fetchPriority="high"`) on the above-the-fold Hero image (R-40).
- **Iconography:**
  - Custom minimal acorn/leaf SVG brand mark in the navbar alongside the `Nibble` Fraunces wordmark.
  - Selective `lucide-react` icons strictly where functionally meaningful (e.g., chevron for FAQ accordion, check for selected card/comparison rows, lock/clock for Lock Screen preview) with `strokeWidth={1.75}` and `aria-hidden="true"`. Strictly ban generic AI glyphs (sparkle, magic wand, lightning, robot, orb) and decorative emoji (R-04).

---

## 5. Layout Principles & Responsive Rhythm

- **Container & Spacing Scale:** Centered `max-w-6xl` (`1152px`) container with `px-5` (`20px`) mobile, `px-8` (`32px`) tablet, and `px-10` (`40px`) desktop gutters. Vertical section padding scales deliberately from `py-14` (`56px`) on phones to `py-24` (`96px`) on desktop so mobile never scrolls through empty padding deserts (antislop `antislop-layoutmobile`). Never lock sections to `100vh`.
- **Sticky Minimal Navbar:** Compact `64px` height on `#FAF6F0/95` with a crisp `1px solid #E8DFD3` bottom border (no heavy glassmorphism blur stacks, R-10). Links strictly match real on-page anchors (`#how-it-works`, `#pricing`, `#faq`) plus `Join Early Access` scrolling to `#waitlist-form` (R-24). Reflows cleanly on mobile with a labeled `Menu` toggle or compact single-row action bar.
- **Section Composition Variety (`RHYTHM 3`):**
  1. **Hero:** Asymmetric 2-column split (55% benefit copy + inline waitlist form / 45% live interactive iPhone mockup); stacks cleanly on mobile with hero form reachable before deep scrolling.
  2. **Relatability Bar + Mascot A/B Vote:** Horizontal 3-card sand quote strip transitioning into a wide centered 2-column tactile character voting panel (`Focused Squirrel` vs `Chill Capybara`) synced to state and the Hero phone preview.
  3. **Modular 4-Card Bento Grid (`#how-it-works`):** Asymmetric 12-column grid (`7 + 5` on row 1, `5 + 7` on row 2; collapses to 2-col on tablet and 1-col on phone) where wide cards host richer mini-UI previews (1-Tap Micro-Steps card and iOS Lock Screen Live Activity pill) and compact cards host quick-start duration pills and the Zero-Shame total-minutes badge.
  4. **Old Way vs. Nibble:** Side-by-side 2-column contrast pairing a subdued sand-border neutral card against a warm cream card bordered in Calming Sage (`#6B8E76`).
  5. **Founding Member Pricing + FAQ (`#pricing`, `#faq`):** Two selectable Founding plan cards (`Founding Monthly` and highlighted `Founding Annual` with terracotta `Best value` pill) followed by a narrow single-column (`max-w-3xl`) 3-item accessible FAQ accordion.
  6. **Closing CTA + Quiet Footer:** Centered Sand Tint (`#F3ECE1`) `32px`-rounded closing banner with mascot artwork and second waitlist form, ending in a single quiet one-line footer (never a 4-column template footer, R-05).
- **Motion Choreography (`MOTION 2`):**
  - Gentle Framer Motion spring transitions (`stiffness: 260, damping: 26`, duration `~220ms` to `350ms`) for mascot selection, Hero phone character swap, FAQ accordion height reveal, and restrained once-only scroll reveals.
  - Zero infinite bounce/float/pulse loops, zero ticking countdown animation, and complete `prefers-reduced-motion: reduce` opt-out (R-19, R-39).

---

## 6. Strict Anti-Slop Guardrails & Spec Alignment Notes

### Hard Bans for This Project
- **No dark mode:** Strictly light Warm Cozy Minimalism (`#FAF6F0`). Remove any `prefers-color-scheme: dark` overrides.
- **No AI color defaults:** No blue-to-purple gradients, neon accents, glowing orbs, rainbow cards, or background dot/blueprint grids (R-01, R-07).
- **No SaaS template clutter:** No "Trusted By" fake logo bar, no invented user stats (`10K+ users`), no fabricated testimonials, no 3-column generic pricing, no 4-column boilerplate footer, no placebo controls (R-05, R-17, R-18, R-26, R-36, R-38).
- **No decorative emoji or generic AI icons:** Never put sparkles, rockets, or check emojis inside headings, buttons, or bullets (R-04).
- **No guilt or urgency patterns:** No red overdue badges, no countdown urgency banners, no broken-streak visuals.

### Spec-to-Antislop Decisions (antislop R-37 Sign-Off)
1. **Em dashes (R-02):** Owner chose to apply R-02; all 9 em dashes in `web/src/content/landingCopy.ts` were replaced with natural commas and periods.
2. **Hero eyebrow above `H1` (R-09):** Owner chose to drop the pill border and status dot; styled as quiet, clean plain text matching Soma's editorial restraint.
3. **Asymmetric 2x2 Bento Grid in Section 3 (R-05):** Owner approved keeping the 2-wide / 2-compact layout for Section 3, justified by the larger micro-step and Lock Screen Live Activity previews.
