export type MascotChoice = "squirrel" | "capybara";
export type PlanInterest = "monthly" | "annual";

export interface NavLinkItem {
  label: string;
  href: string;
}

export interface MascotOption {
  id: MascotChoice;
  imageSrc: string;
  imageAlt: string;
  title: string;
  badge: string;
  description: string;
  buttonLabel: string;
}

export interface FeatureCardItem {
  id: string;
  size: "wide" | "standard";
  eyebrow: string;
  title: string;
  description: string;
  preview: {
    stepLabel?: string;
    durations?: readonly string[];
    minutesBadge?: string;
    lockScreenNote?: string;
  };
}

export interface PricingPlanItem {
  id: PlanInterest;
  name: string;
  badge?: string;
  price: string;
  cadence: string;
  postLaunchPrice?: string;
  note: string;
  featured: boolean;
}

export interface FaqItem {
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
    eyebrow: "Zero-camera body doubling for ADHD brains",
    headline: "Finally start the task you’ve been staring at all day.",
    subheadline:
      "Tadstep shrinks overwhelming chores and desk work into tiny 2-minute starts, then sits quietly beside you until it’s done. No awkward video calls. No angry red overdue badges.",
    emailPlaceholder: "you@example.com",
    ctaLabel: "Join Early Access",
    microcopy: "iOS & Android · 14-day free trial, then $29.99/yr or $4.99/mo",
    phonePreview: {
      timerDisplay: "14:20",
      speechBubble:
        "Big mess, tiny start. Let’s just move 3 mugs to the sink?",
      doneEarlyLabel: "Done early",
      addFiveMinLabel: "+5 min",
    },
  },

  relatabilityAndVote: {
    relatabilityHeading: "Sound familiar?",
    relatabilityCards: [
      "I know how to clean my room. I just physically can’t start.",
      "Video body doubling works, until being on camera drains my whole battery.",
      "One missed day on a habit app and the red overdue wall makes me uninstall.",
    ] as const,
    voteEyebrow: "Help shape Tadstep",
    voteHeading: "Pick your focus coworker",
    voteSubtitle:
      "Before we launch, vote for the companion you’d actually want sitting on your desk, then drop your email to lock in early access.",
    mascots: [
      {
        id: "squirrel",
        imageSrc: "/images/mascot-squirrel.jpeg",
        imageAlt:
          "Hazel the Focused Squirrel with round glasses typing on a sage laptop at a mini wooden desk",
        title: "Focused Squirrel",
        badge: "Playful & relatable",
        description:
          "Meet Hazel, the only squirrel that won’t distract you. Collects acorns with you for every 2-minute step.",
        buttonLabel: "Vote Squirrel",
      },
      {
        id: "capybara",
        imageSrc: "/images/mascot-capybara.jpeg",
        imageAlt:
          "Bara the Chill Capybara with round glasses sipping warm tea beside a sage laptop at a mini wooden desk",
        title: "Chill Capybara",
        badge: "Calm & grounding",
        description:
          "Meet Bara, unbothered calm energy for noisy brains. Sips tea beside you while you work.",
        buttonLabel: "Vote Capybara",
      },
    ] satisfies readonly MascotOption[],
    voteSavedBanner:
      "Vote saved! Enter your email below to claim early access with your favorite coworker.",
  },

  features: {
    id: "how-it-works",
    heading: "Designed to lower the friction of starting",
    cards: [
      {
        id: "micro-steps",
        size: "wide",
        eyebrow: "1-Tap Micro-Steps",
        title: "Turn “Clean my room” into a 2-minute start",
        description:
          "Tap “I’m stuck” and Tadstep breaks one heavy task into tiny physical steps. You only ever see one step at a time, with no overwhelming lists.",
        preview: {
          stepLabel: "Step 1 of 4 · Toss 3 visible wrappers · 2 min",
        },
      },
      {
        id: "body-doubling",
        size: "standard",
        eyebrow: "Camera-Off Body Doubling",
        title: "Feel accompanied, never watched",
        description:
          "Start a 5, 15, or 25-minute session whenever you need it. Your desk buddy works right alongside you, with no booking slots, no strangers, and no camera.",
        preview: {
          durations: ["5m", "15m", "25m"] as const,
        },
      },
      {
        id: "zero-shame-progress",
        size: "standard",
        eyebrow: "Zero-Shame Progress",
        title: "No red walls. No broken streaks.",
        description:
          "Stopped 6 minutes into a 25-minute session? Still a win. Tadstep tracks your total minutes focused together and celebrates simply showing up.",
        preview: {
          minutesBadge: "142 minutes focused together",
        },
      },
      {
        id: "lock-screen-buddy",
        size: "wide",
        eyebrow: "Lock Screen Buddy",
        title: "Stays with you while your phone stays locked",
        description:
          "With iOS Live Activities and Android Lock Screen timers, Tadstep keeps you gently anchored without pulling you back into notifications.",
        preview: {
          lockScreenNote: "iOS Live Activities & Android Lock Screen timer",
        },
      },
    ] satisfies readonly FeatureCardItem[],
  },

  comparison: {
    heading: "Built for how ADHD brains actually work",
    oldWay: {
      title: "Typical To-Do & Focus Apps",
      points: [
        "Opens to a wall of 27 overdue tasks",
        "Requires live video calls with strangers to feel accountable",
        "Punishes missed days with broken streaks and guilt",
        "Leaves you staring at “Do taxes” with no idea where to start",
      ] as const,
    },
    tadstepWay: {
      title: "Tadstep",
      points: [
        "Opens to one calm prompt: “What are you avoiding right now?”",
        "On-demand cozy companion, with zero camera and zero small talk",
        "Every minute earns acorns & cozy decor for your buddy’s room",
        "Shrinks any daunting task into a ridiculously small 2-minute step",
      ] as const,
    },
  },

  pricingAndFaq: {
    pricingId: "pricing",
    faqId: "faq",
    badge: "14-Day Free Trial",
    heading: "Honest pricing. Zero surprise charges.",
    subheadline:
      "Start with a transparent 14-day free trial on iOS & Android. After your trial, choose $29.99/year (about $2.50/month) or $4.99/month. Cancel anytime.",
    plans: [
      {
        id: "monthly",
        name: "Monthly",
        price: "$4.99",
        cadence: "/month",
        note: "Flexible month-to-month after your 14-day free trial. Cancel in one tap anytime.",
        featured: false,
      },
      {
        id: "annual",
        name: "Annual",
        badge: "Best value · Save 50%",
        price: "$29.99",
        cadence: "/year",
        postLaunchPrice: "$59.88/yr billed monthly",
        note: "About $2.50/month after your 14-day free trial, with full Cozy Room access.",
        featured: true,
      },
    ] satisfies readonly PricingPlanItem[],
    faqs: [
      {
        question: "Do I have to pay today to join the waitlist?",
        answer:
          "Nope. Joining the waitlist is 100% free with no credit card required. When Tadstep launches, every plan starts with a transparent 14-day free trial.",
      },
      {
        question: "Do I need an official ADHD diagnosis to use Tadstep?",
        answer:
          "Not at all. We designed Tadstep around ADHD executive dysfunction, but anyone who struggles with procrastination, overwhelm, or working alone will feel right at home.",
      },
      {
        question: "Will Tadstep work on both iPhone and Android?",
        answer:
          "Yes, we’re building Tadstep for both iOS and Android, with Lock Screen timers and offline-first focus sessions.",
      },
    ] satisfies readonly FaqItem[],
  },

  closingAndFooter: {
    heading: "Ready for a gentler way to get things done?",
    subheadline:
      "Save your early access spot and we’ll let you know the moment Tadstep is ready to sit at your desk.",
    emailPlaceholder: "you@example.com",
    ctaLabel: "Join Early Access",
    successMessage:
      "You’re on the list! We’ll only email you when early access opens. No spam, ever.",
    footerText:
      "Made with calm energy for easily overwhelmed brains. © 2026 Tadstep.",
    supportEmail: "support@tadstep.app",
  },
} as const;
