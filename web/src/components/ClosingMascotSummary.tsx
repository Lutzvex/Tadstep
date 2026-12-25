"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Check } from "lucide-react";
import { landingCopy, type MascotChoice } from "@/content/landingCopy";
import { useLandingState } from "@/components/LandingStateProvider";

export function ClosingMascotSummary() {
  const { votedMascot, selectedPlanInterest } = useLandingState();
  const { relatabilityAndVote, pricingAndFaq } = landingCopy;

  const activeMascotId: MascotChoice = votedMascot ?? "squirrel";
  const activeMascot =
    relatabilityAndVote.mascots.find((m) => m.id === activeMascotId) ??
    relatabilityAndVote.mascots[0];

  const selectedPlan = selectedPlanInterest
    ? pricingAndFaq.plans.find((p) => p.id === selectedPlanInterest)
    : null;

  return (
    <div className="flex flex-col items-center">
      <div className="relative h-32 w-32 overflow-hidden rounded-card border border-border bg-cream sm:h-40 sm:w-40">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeMascot.id}
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="h-full w-full"
          >
            <Image
              src={activeMascot.imageSrc}
              alt={activeMascot.imageAlt}
              width={1024}
              height={1024}
              sizes="(max-width: 640px) 128px, 160px"
              className="h-full w-full object-cover object-center"
            />
          </motion.div>
        </AnimatePresence>
      </div>

      {votedMascot || selectedPlan ? (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {votedMascot ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-warm px-3.5 py-1.5 text-xs font-medium text-ink">
              <Check
                className="h-3.5 w-3.5 text-sage-cta"
                strokeWidth={2.25}
                aria-hidden="true"
              />
              <span>Coworker: {activeMascot.title}</span>
            </span>
          ) : null}
          {selectedPlan ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-warm px-3.5 py-1.5 text-xs font-medium text-ink">
              <Check
                className="h-3.5 w-3.5 text-sage-cta"
                strokeWidth={2.25}
                aria-hidden="true"
              />
              <span>
                Plan: {selectedPlan.name} ({selectedPlan.price}
                {selectedPlan.cadence})
              </span>
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
