"use client";

import { useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { landingCopy, type MascotChoice } from "@/content/landingCopy";

interface BentoSectionProps {
  votedMascot: MascotChoice | null;
}

const MICRO_STEPS = [
  { label: "Step 1 of 4", task: "Toss 3 visible wrappers", duration: "2 min" },
  { label: "Step 2 of 4", task: "Drop laundry into hamper", duration: "2 min" },
  { label: "Step 3 of 4", task: "Carry 3 mugs to the sink", duration: "2 min" },
  { label: "Step 4 of 4", task: "Clear one corner of desk", duration: "2 min" },
] as const;

function AcornCounterMark() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M12 4V6.8"
        stroke="#2E2620"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M6.2 10.2C6.2 8.1 8.8 6.8 12 6.8C15.2 6.8 17.8 8.1 17.8 10.2C17.8 10.9 17.3 11.4 16.6 11.4H7.4C6.7 11.4 6.2 10.9 6.2 10.2Z"
        fill="#2E2620"
      />
      <path
        d="M7.5 11.4H16.5V14.3C16.5 17.5 14.5 19.9 12 20.8C9.5 19.9 7.5 17.5 7.5 14.3V11.4Z"
        fill="#C97B4B"
      />
    </svg>
  );
}

export function BentoSection({ votedMascot }: BentoSectionProps) {
  const { features, relatabilityAndVote } = landingCopy;
  const [stepIndex, setStepIndex] = useState(0);
  const [selectedDuration, setSelectedDuration] = useState("15m");

  const activeMascotId: MascotChoice = votedMascot ?? "squirrel";
  const activeMascot =
    relatabilityAndVote.mascots.find((m) => m.id === activeMascotId) ??
    relatabilityAndVote.mascots[0];

  const currentStep = MICRO_STEPS[stepIndex];
  const durationMinutes = selectedDuration.replace("m", "");

  return (
    <section
      id={features.id}
      className="relative scroll-mt-16 bg-surface-warm pt-12 sm:pt-16 lg:pt-20"
    >
      <div className="mx-auto max-w-6xl px-5 pb-16 sm:px-8 sm:pb-20 lg:px-10 lg:pb-24">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-xl"
        >
          <p className="text-sm font-medium text-sage-cta">How it works</p>
          <h2 className="mt-2 font-display text-[clamp(1.75rem,3vw,2.5rem)] font-medium leading-[1.15] tracking-[-0.02em] text-ink">
            {features.heading}
          </h2>
        </motion.div>

        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-12 lg:gap-6">
          {features.cards.map((card, index) => {
            const colSpanClass =
              card.size === "wide" ? "lg:col-span-7" : "lg:col-span-5";

            return (
              <motion.article
                key={card.id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.36,
                  delay: index * 0.05,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className={`flex flex-col justify-between gap-6 rounded-card border border-border bg-surface p-6 sm:p-8 ${colSpanClass}`}
              >
                <div>
                  <p className="text-sm font-medium text-sage-cta">
                    {card.eyebrow}
                  </p>
                  <h3 className="mt-2 font-display text-2xl font-medium leading-[1.2] tracking-[-0.015em] text-ink">
                    {card.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-[1.65] text-ink-muted sm:text-base">
                    {card.description}
                  </p>
                </div>

                {card.id === "micro-steps" && (
                  <div className="rounded-2xl border border-border bg-canvas p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-sage-cta">
                        {currentStep.label}
                      </span>
                      <span className="inline-flex items-center rounded-full bg-surface-warm px-2.5 py-0.5 text-xs font-medium text-ink">
                        {currentStep.duration}
                      </span>
                    </div>

                    <div className="mt-2.5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-base font-medium text-ink">
                        {currentStep.task}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setStepIndex((prev) => (prev + 1) % MICRO_STEPS.length)
                        }
                        className="t-press inline-flex min-h-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface px-4 text-xs font-semibold text-ink hover:border-sage-cta hover:text-sage-cta"
                      >
                        Next tiny step
                      </button>
                    </div>
                  </div>
                )}

                {card.id === "body-doubling" && card.preview.durations && (
                  <div className="rounded-2xl border border-border bg-canvas p-4 sm:p-5">
                    <div
                      role="group"
                      aria-label="Quick-start session duration"
                      className="flex flex-wrap gap-2"
                    >
                      {card.preview.durations.map((duration) => {
                        const isSelected = selectedDuration === duration;
                        return (
                          <button
                            key={duration}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => setSelectedDuration(duration)}
                            className={`t-press inline-flex min-h-11 min-w-[68px] flex-1 items-center justify-center rounded-full px-4 text-sm font-semibold ${
                              isSelected
                                ? "bg-sage-cta text-surface"
                                : "border border-border bg-surface text-ink hover:border-sage"
                            }`}
                          >
                            {duration}
                          </button>
                        );
                      })}
                    </div>
                    <p
                      aria-live="polite"
                      className="mt-3 text-xs font-medium text-ink-muted"
                    >
                      {durationMinutes} min quiet desk session · camera off
                    </p>
                  </div>
                )}

                {card.id === "zero-shame-progress" && (
                  <div className="rounded-2xl border border-border bg-canvas p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <span className="inline-flex items-center rounded-full bg-surface-warm px-3.5 py-1.5 text-sm font-semibold text-ink">
                        {card.preview.minutesBadge}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink">
                        <AcornCounterMark />
                        <span>18 acorns</span>
                      </span>
                    </div>

                    <div
                      className="mt-4 grid grid-cols-7 gap-1.5"
                      aria-hidden="true"
                    >
                      <span className="h-2.5 rounded-full bg-sage" />
                      <span className="h-2.5 rounded-full bg-sage" />
                      <span className="h-2.5 rounded-full bg-sage/45" />
                      <span className="h-2.5 rounded-full bg-sage" />
                      <span className="h-2.5 rounded-full bg-sage/75" />
                      <span className="h-2.5 rounded-full bg-sage" />
                      <span className="h-2.5 rounded-full bg-border" />
                    </div>
                  </div>
                )}

                {card.id === "lock-screen-buddy" && (
                  <div className="rounded-2xl border border-border bg-canvas p-4 sm:p-5">
                    <div className="rounded-[24px] bg-ink px-4 py-3.5 text-surface">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full bg-[#F9F5EA]">
                            <Image
                              src={activeMascot.imageSrc}
                              alt={activeMascot.imageAlt}
                              width={80}
                              height={80}
                              sizes="36px"
                              className="h-full w-full object-cover object-center"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold leading-tight text-canvas">
                              Tadstep
                            </p>
                            <p className="text-xs leading-tight text-border">
                              {activeMascot.title}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <svg
                            width="22"
                            height="22"
                            viewBox="0 0 24 24"
                            className="-rotate-90"
                            aria-hidden="true"
                          >
                            <circle
                              cx="12"
                              cy="12"
                              r="9"
                              fill="none"
                              stroke="#6B5E54"
                              strokeWidth="2.5"
                            />
                            <circle
                              cx="12"
                              cy="12"
                              r="9"
                              fill="none"
                              stroke="#9FC1A9"
                              strokeWidth="2.5"
                              strokeLinecap="round"
                              strokeDasharray="56.55"
                              strokeDashoffset="22"
                            />
                          </svg>
                          <span className="font-display text-base font-semibold tabular-nums text-canvas">
                            14:20
                          </span>
                        </div>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-surface/15 pt-2.5">
                        <p className="text-sm font-medium leading-snug text-canvas">
                          Toss 3 visible wrappers
                        </p>
                        <span className="shrink-0 text-xs font-medium text-border">
                          2 min
                        </span>
                      </div>
                    </div>

                    <p className="mt-2.5 text-xs font-medium text-ink-muted">
                      {card.preview.lockScreenNote}
                    </p>
                  </div>
                )}
              </motion.article>
            );
          })}
        </div>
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
            d="M0 30C280 4 560 48 840 24C1080 4 1280 40 1440 18V56H0V30Z"
            fill="var(--tadstep-canvas)"
          />
        </svg>
      </div>
    </section>
  );
}
