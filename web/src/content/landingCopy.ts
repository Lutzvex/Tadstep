export type MascotChoice = "squirrel" | "capybara";
export type PlanInterest = "monthly" | "annual";
export type EnergyLevelId = "foggy" | "steady" | "wired";

export interface NavLinkItem {
  label: string;
  href: string;
}

export interface MascotOption {
  id: MascotChoice;
  name: string;
  imageSrc: string;
  imageAlt: string;
  title: string;
  badge: string;
  description: string;
  buttonLabel: string;
}

export interface EnergyPreset {
  id: EnergyLevelId;
  label: string;
  minutes: number;
  timerDisplay: string;
  speech: string;
  helper: string;
}

export interface FeatureChapterItem {
  id:
    | "energy-checkin"
    | "micro-steps"
    | "body-doubling"
    | "cozy-room"
    | "desk-widget"
    | "soundscapes-parking";
  number: string;
  shortLabel: string;
  title: string;
  summary: string;
  detail: string;
}

export interface TrialTimelineStep {
  number: string;
  dayLabel: string;
  title: string;
  description: string;
}

export interface PricingPlanItem {
  id: PlanInterest;
  name: string;
  badge?: string;
  price: string;
  cadence: string;
  comparisonPrice?: string;
  note: string;
  featured: boolean;
}

export interface FaqItem {
  number: string;
  question: string;
  answer: string;
}

export const landingCopy = {
  navbar: {
    brandName: "Tadstep",
    links: [
      { label: "How it works", href: "#how-it-works" },
      { label: "Pricing", href: "#pricing" },
      { label: "FAQ", href: "#faq" },
    ] satisfies readonly NavLinkItem[],
    ctaLabel: "Join Early Access",
    ctaHref: "#waitlist-form",
  },

  hero: {
    headline: "Finally start the task you've been staring at all day.",
    subheadline:
      "Tadstep pairs zero-camera body doubling with tiny 2-minute starts, so your desk companion sits quietly beside you until it is done. No video calls. No angry red overdue walls.",
    emailLabel: "Email address for early access",
    emailPlaceholder: "you@example.com",
    ctaLabel: "Join Early Access",
    microcopy:
      "Android launching first on Google Play, with iOS following next · 14-day free trial, then US$29.99/yr or US$4.99/mo",
    energyPresets: [
      {
        id: "foggy",
        label: "Foggy",
        minutes: 2,
        timerDisplay: "02:00",
        speech: "Heavy morning? Let's just clear 3 mugs to the sink together.",
        helper: "Low-friction 2m start · +2 Acorns daily check-in",
      },
      {
        id: "steady",
        label: "Steady",
        minutes: 15,
        timerDisplay: "15:00",
        speech: "One step at a time. I'll sit right here while you reply to that thread.",
        helper: "Gentle 15m block · camera off, zero small talk",
      },
      {
        id: "wired",
        label: "Wired",
        minutes: 25,
        timerDisplay: "25:00",
        speech: "Good momentum. Park stray thoughts anytime and keep rolling.",
        helper: "Deep 25m sprint · distraction parking lot ready",
      },
    ] satisfies readonly EnergyPreset[],
    phonePreview: {
      doneEarlyLabel: "Done early",
      addFiveMinLabel: "+5 min",
      widgetTitle: "Ready for 5 quiet minutes?",
      widgetCaption: "Home Screen Desk Buddy preview · 1-tap launch",
    },
  },

  relatabilityAndVote: {
    relatabilityHeading: "Sound familiar?",
    relatabilityCards: [
      "I know how to clean my room. I just physically cannot get over the starting line.",
      "Video body doubling helps, until being on camera drains my entire social battery.",
      "One missed day on a habit app and the red broken streak makes me close it for good.",
    ] as const,
    voteHeading: "Pick your focus coworker",
    voteSubtitle:
      "Choose who you want sitting beside your desk when early access opens, and watch the previews update across the page.",
    mascots: [
      {
        id: "squirrel",
        name: "Hazel",
        imageSrc: "/images/mascot-squirrel.jpeg",
        imageAlt:
          "Hazel the Focused Squirrel with round glasses typing on a sage laptop at a mini wooden desk",
        title: "Hazel the Squirrel",
        badge: "Playful & focused",
        description:
          "The only squirrel that will not distract you. Collects acorns beside you for every 2-minute start.",
        buttonLabel: "Choose Hazel",
      },
      {
        id: "capybara",
        name: "Bara",
        imageSrc: "/images/mascot-capybara.jpeg",
        imageAlt:
          "Bara the Chill Capybara with round glasses sipping warm tea beside a sage laptop at a mini wooden desk",
        title: "Bara the Capybara",
        badge: "Calm & grounding",
        description:
          "Unbothered calm energy for noisy brains. Sips warm tea beside your desk while you work at your pace.",
        buttonLabel: "Choose Bara",
      },
    ] satisfies readonly MascotOption[],
    voteSavedBanner:
      "Coworker saved. Drop your email below to keep this pick with your early access spot.",
  },

  features: {
    id: "how-it-works",
    heading: "Built to lower the friction of starting",
    subtitle:
      "Six calm tools working together inside one warm paper companion, with zero clutter and zero guilt.",
    chapters: [
      {
        id: "energy-checkin",
        number: "01",
        shortLabel: "Energy check-in",
        title: "1-Tap Daily Energy Check-In",
        summary: "Foggy (2m), Steady (15m), or Wired (25m) in one tap.",
        detail:
          "Tell Hazel or Bara how your head feels right now. Tadstep adjusts your suggested session window automatically and rewards your daily check-in with +2 Acorns.",
      },
      {
        id: "micro-steps",
        number: "02",
        shortLabel: "3-Step Breakdown",
        title: "Instant 3-Step Breakdown",
        summary: "Turn one heavy task into 3 editable steps starting under 2 minutes.",
        detail:
          "Type or speak a sprawling task into Voice Brain Dump. Tadstep splits it into 3 bite-sized physical steps so you only ever look at the very next move.",
      },
      {
        id: "body-doubling",
        number: "03",
        shortLabel: "Body doubling",
        title: "Camera-Off Body Doubling",
        summary: "Quiet 2m, 5m, 15m, or 25m focus blocks with zero video calls.",
        detail:
          "Start immediately without booking slots or talking to strangers. Tap +5 min if you find flow, or tap Done early without losing credit for showing up.",
      },
      {
        id: "cozy-room",
        number: "04",
        shortLabel: "Cozy Room",
        title: "Cozy Room Sanctuary & Bond XP",
        summary: "Earn Acorns and unlock desk decor with zero broken streaks.",
        detail:
          "Every focused minute grows your Companion Bond level (Lv 1 to Lv 10) and unlocks warm desk items like a brass lamp, potted fern, ceramic mug, or vinyl player.",
      },
      {
        id: "desk-widget",
        number: "05",
        shortLabel: "Desk widget",
        title: "Home Screen Desk Buddy Widget",
        summary: "A calm desk buddy on your home screen that launches a 5m focus block.",
        detail:
          "Hazel or Bara shifts gently between Ready, Celebrating, and Missed-You moods right on your home screen, with a single tap to open a quiet 5-minute session.",
      },
      {
        id: "soundscapes-parking",
        number: "06",
        shortLabel: "Sound & Parking",
        title: "Offline Soundscapes & Distraction Parking",
        summary: "Local Brown Noise plus a 1-tap lot for intrusive thoughts.",
        detail:
          "Play built-in offline Brown Noise, Soft Rain, or Cozy Cafe loops, and drop sudden stray thoughts into your Brain Dump without pausing your active timer.",
      },
    ] satisfies readonly FeatureChapterItem[],
  },

  comparison: {
    heading: "Built for how ADHD brains actually start",
    oldWay: {
      title: "Typical To-Do & Focus Apps",
      points: [
        "Opens to a wall of 27 overdue tasks screaming in red",
        "Requires booking live video calls with strangers just to feel accountable",
        "Punishes one low-energy day by wiping out your streak",
        "Leaves you staring at 'Do taxes' with no idea what the first 2 minutes look like",
      ] as const,
    },
    tadstepWay: {
      title: "Tadstep",
      points: [
        "Opens to a 1-tap Energy Check-In and one calm prompt for right now",
        "On-demand cozy desk buddy with zero camera and zero small talk",
        "Every minute builds cumulative focus time, Bond XP, and Cozy Room decor",
        "Splits daunting tasks into 3 editable tiny steps starting under 2 minutes",
      ] as const,
    },
  },

  pricingAndFaq: {
    pricingId: "pricing",
    faqId: "faq",
    heading: "Honest pricing. Zero surprise charges.",
    subheadline:
      "Every plan starts with a transparent 14-day free trial. Android launches first on Google Play, with iOS following next. Cancel anytime in one tap.",
    trialTimeline: [
      {
        number: "01",
        dayLabel: "Today",
        title: "Full Pro access unlocked",
        description:
          "Try Cozy Room items, guided routines, and extra focus soundscapes with US$0 due today.",
      },
      {
        number: "02",
        dayLabel: "Day 12",
        title: "Friendly reminder before billing",
        description:
          "Tadstep sends a calm reminder two days before your trial ends so nothing catches you off guard.",
      },
      {
        number: "03",
        dayLabel: "Day 14",
        title: "Your chosen plan begins",
        description:
          "Continue on US$29.99/year or US$4.99/month, or cancel before Day 14 in one tap with zero fees.",
      },
    ] satisfies readonly TrialTimelineStep[],
    plans: [
      {
        id: "monthly",
        name: "Monthly",
        price: "US$4.99",
        cadence: "/month",
        note: "Flexible month-to-month after your 14-day free trial. Cancel anytime through Google Play or App Store.",
        featured: false,
      },
      {
        id: "annual",
        name: "Annual",
        badge: "Best value · Save 50%",
        price: "US$29.99",
        cadence: "/year",
        comparisonPrice: "US$59.88/yr billed monthly",
        note: "About US$2.50/month after your 14-day free trial, with full Cozy Room decor and soundscape access.",
        featured: true,
      },
    ] satisfies readonly PricingPlanItem[],
    faqs: [
      {
        number: "01",
        question: "Do I have to pay today to join the waitlist?",
        answer:
          "No. Joining early access is completely free and requires no payment card. When Tadstep opens, every subscription starts with a 14-day free trial.",
      },
      {
        number: "02",
        question: "Which platforms are launching first?",
        answer:
          "Android on Google Play is launching first, with iOS following next. Early access emails will go out as soon as downloads open so you never miss your invite.",
      },
      {
        number: "03",
        question: "Do I need an official ADHD diagnosis to use Tadstep?",
        answer:
          "Not at all. Tadstep is a non-medical focus companion designed around executive friction, task overwhelm, and working alone, helpful for anyone who struggles to get started.",
      },
      {
        number: "04",
        question: "What happens on Day 12 of the 14-day free trial?",
        answer:
          "On Day 12, Tadstep sends a gentle local reminder two days before your trial converts. If it is not for you, cancel in one tap via Google Play or App Store before Day 14 and you will pay US$0.",
      },
      {
        number: "05",
        question: "Does Tadstep work offline, and can I delete my data?",
        answer:
          "Yes. Your tasks, focus history, default micro-steps, and built-in Brown Noise soundscapes live locally on your phone, and you can permanently delete your account and local data anytime inside Settings.",
      },
    ] satisfies readonly FaqItem[],
  },

  closingAndFooter: {
    heading: "Ready for a gentler way to get things done?",
    subheadline:
      "Save your early access spot and we will email you once when Android early access opens on Google Play.",
    emailLabel: "Email address for early access",
    emailPlaceholder: "you@example.com",
    ctaLabel: "Join Early Access",
    successMessage:
      "You're on the list! We'll only email you when early access opens. No spam, ever.",
    footerText:
      "Made with calm energy for easily overwhelmed brains. © 2026 Tadstep.",
    supportEmail: "support@tadstep.app",
  },
} as const;
