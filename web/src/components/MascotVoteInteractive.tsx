"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Check } from "lucide-react";
import { landingCopy } from "@/content/landingCopy";
import { useLandingState } from "@/components/LandingStateProvider";

export function MascotVoteInteractive() {
  const { votedMascot, setVotedMascot, focusWaitlistForm } = useLandingState();
  const { relatabilityAndVote } = landingCopy;

  return (
    <div>
      <div
        role="group"
        aria-label="Choose your focus coworker"
        className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:mt-10 lg:gap-7"
      >
        {relatabilityAndVote.mascots.map((mascot) => {
          const isSelected = votedMascot === mascot.id;

          return (
            <button
              key={mascot.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setVotedMascot(mascot.id)}
              className={`group relative flex h-full w-full flex-col rounded-composer p-5 text-left transition-colors sm:p-6 ${
                isSelected
                  ? "surface-tier-2 border-2 border-sage-cta bg-surface"
                  : "border border-border bg-surface-warm hover:border-sage"
              }`}
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-input border border-border bg-cream">
                <Image
                  src={mascot.imageSrc}
                  alt={mascot.imageAlt}
                  width={1024}
                  height={1024}
                  sizes="(max-width: 640px) 90vw, 480px"
                  className="h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.02]"
                />

                {isSelected ? (
                  <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-sage-cta px-3 py-1 text-xs font-semibold text-surface">
                    <Check
                      className="h-3.5 w-3.5"
                      strokeWidth={2.25}
                      aria-hidden="true"
                    />
                    <span>Selected</span>
                  </span>
                ) : null}
              </div>

              <div className="mt-5 flex flex-1 flex-col">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-2xl font-medium tracking-[-0.015em] text-ink">
                    {mascot.title}
                  </h3>
                  <span className="inline-flex items-center rounded-full border border-border bg-canvas px-3 py-1 text-xs font-medium text-ink">
                    {mascot.badge}
                  </span>
                </div>

                <p className="mt-2.5 flex-1 text-sm leading-[1.6] text-ink-muted sm:text-base">
                  {mascot.description}
                </p>

                <span
                  className={`t-press mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold ${
                    isSelected
                      ? "bg-sage-cta text-surface"
                      : "border border-border bg-surface text-ink group-hover:border-sage-cta group-hover:text-sage-cta"
                  }`}
                >
                  {isSelected ? (
                    <Check
                      className="h-4 w-4"
                      strokeWidth={2.25}
                      aria-hidden="true"
                    />
                  ) : null}
                  <span>
                    {isSelected
                      ? `Selected: ${mascot.name}`
                      : mascot.buttonLabel}
                  </span>
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div aria-live="polite">
        <AnimatePresence initial={false}>
          {votedMascot ? (
            <motion.div
              key={votedMascot}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="mt-6 flex flex-col items-start justify-between gap-4 rounded-card border border-sage bg-surface-warm px-5 py-4 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-3 sm:items-center">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sage-cta text-surface">
                  <span
                    className="t-success-check"
                    data-state="in"
                    aria-hidden="true"
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path
                        d="M3.5 8.5L6.5 11.5L12.5 5"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                </span>
                <p className="text-sm font-medium leading-relaxed text-ink sm:text-base">
                  {relatabilityAndVote.voteSavedBanner}
                </p>
              </div>

              <button
                type="button"
                onClick={() => focusWaitlistForm("closing")}
                className="t-press inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-sage-cta px-5 text-sm font-semibold text-surface hover:bg-sage-cta-hover"
              >
                Go to waitlist signup
              </button>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}
