"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Check } from "lucide-react";
import { landingCopy, type MascotChoice } from "@/content/landingCopy";

interface MascotVoteSectionProps {
  votedMascot: MascotChoice | null;
  onSelectMascot: (mascot: MascotChoice) => void;
  onFocusWaitlist: () => void;
}

export function MascotVoteSection({
  votedMascot,
  onSelectMascot,
  onFocusWaitlist,
}: MascotVoteSectionProps) {
  const { relatabilityAndVote } = landingCopy;

  return (
    <section id="mascot-vote" className="relative bg-canvas pt-4">
      <div className="mx-auto max-w-6xl px-5 pb-16 sm:px-8 sm:pb-20 lg:px-10 lg:pb-24">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        >
          <h2 className="font-display text-[clamp(1.625rem,2.6vw,2.125rem)] font-medium tracking-[-0.02em] text-ink">
            {relatabilityAndVote.relatabilityHeading}
          </h2>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
            {relatabilityAndVote.relatabilityCards.map((quote) => (
              <blockquote
                key={quote}
                className="flex flex-col justify-between rounded-card border border-border bg-surface-warm p-6 sm:p-7"
              >
                <span
                  aria-hidden="true"
                  className="font-display text-3xl leading-none text-terracotta select-none"
                >
                  “
                </span>
                <p className="mt-2 text-base leading-[1.6] text-ink">{quote}</p>
              </blockquote>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
          className="mt-14 rounded-panel border border-border bg-surface p-6 sm:mt-20 sm:p-10 lg:p-12"
        >
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-medium text-sage-cta">
              {relatabilityAndVote.voteEyebrow}
            </p>
            <h2 className="mt-2 font-display text-[clamp(1.75rem,3vw,2.5rem)] font-medium leading-[1.15] tracking-[-0.02em] text-ink">
              {relatabilityAndVote.voteHeading}
            </h2>
            <p className="mt-3 text-base leading-[1.6] text-ink-muted">
              {relatabilityAndVote.voteSubtitle}
            </p>
          </div>

          <div
            role="group"
            aria-label="Choose your focus coworker"
            className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:mt-10"
          >
            {relatabilityAndVote.mascots.map((mascot) => {
              const isSelected = votedMascot === mascot.id;

              return (
                <motion.button
                  key={mascot.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectMascot(mascot.id)}
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.99 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className={`group relative flex h-full w-full flex-col rounded-card border-2 p-5 text-left transition-colors sm:p-6 ${
                    isSelected
                      ? "border-sage bg-surface shadow-[0_18px_36px_-22px_rgba(46,38,32,0.18)]"
                      : "border-border bg-canvas hover:border-sage"
                  }`}
                >
                  <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-[#F9F5EA]">
                    <Image
                      src={mascot.imageSrc}
                      alt={mascot.imageAlt}
                      width={1024}
                      height={1024}
                      sizes="(max-width: 768px) 88vw, 440px"
                      className="h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.02]"
                    />

                    {isSelected && (
                      <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-sage-cta px-3 py-1 text-xs font-semibold text-surface">
                        <Check
                          className="h-3.5 w-3.5"
                          strokeWidth={2.25}
                          aria-hidden="true"
                        />
                        <span>Selected</span>
                      </span>
                    )}
                  </div>

                  <div className="mt-5 flex flex-1 flex-col">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-2xl font-medium tracking-[-0.015em] text-ink">
                        {mascot.title}
                      </h3>
                      <span className="inline-flex items-center rounded-full bg-surface-warm px-3 py-1 text-xs font-medium text-ink">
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
                      {isSelected && (
                        <Check
                          className="h-4 w-4"
                          strokeWidth={2.25}
                          aria-hidden="true"
                        />
                      )}
                      <span>
                        {isSelected ? `Voted: ${mascot.title}` : mascot.buttonLabel}
                      </span>
                    </span>
                  </div>
                </motion.button>
              );
            })}
          </div>

          <div aria-live="polite">
            <AnimatePresence initial={false}>
              {votedMascot && (
                <motion.div
                  key={votedMascot}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  className="mt-6 flex flex-col items-start justify-between gap-4 rounded-card border border-sage/50 bg-canvas px-5 py-4 sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-3 sm:items-center">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sage-cta text-surface">
                      <span
                        className="t-success-check"
                        data-state="in"
                        aria-hidden="true"
                      >
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 16 16"
                          fill="none"
                        >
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
                    onClick={onFocusWaitlist}
                    className="t-press inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-sage-cta px-5 text-sm font-semibold text-surface hover:bg-sage-cta-hover"
                  >
                    Go to waitlist signup
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>

      <div className="w-full overflow-hidden leading-none" aria-hidden="true">
        <svg
          viewBox="0 0 1440 56"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
          className="block h-8 w-full sm:h-12"
        >
          <path
            d="M0 24C240 54 480 6 720 26C960 46 1200 10 1440 30V56H0V24Z"
            fill="var(--tadstep-surface-warm)"
          />
        </svg>
      </div>
    </section>
  );
}
