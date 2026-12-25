"use client";

import { Check } from "lucide-react";
import { landingCopy } from "@/content/landingCopy";
import { useLandingState } from "@/components/LandingStateProvider";

export function PricingPlanCards() {
  const { selectedPlanInterest, selectPlanAndFocus } = useLandingState();
  const { pricingAndFaq } = landingCopy;

  return (
    <div
      role="group"
      aria-label="Select plan interest"
      className="mx-auto mt-8 grid max-w-4xl grid-cols-1 gap-6 md:grid-cols-2"
    >
      {pricingAndFaq.plans.map((plan) => {
        const isSelected = selectedPlanInterest === plan.id;
        const isElevated =
          selectedPlanInterest === null ? plan.featured : isSelected;

        return (
          <button
            key={plan.id}
            type="button"
            aria-pressed={isSelected}
            onClick={() => selectPlanAndFocus(plan.id)}
            className={`group relative flex h-full w-full flex-col justify-between rounded-composer p-7 text-left transition-colors sm:p-8 ${
              isElevated
                ? "surface-tier-2 border-2 border-sage-cta bg-surface"
                : "border border-border bg-surface-warm hover:border-sage"
            }`}
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-2xl font-medium tracking-[-0.015em] text-ink">
                  {plan.name}
                </h3>

                <div className="flex items-center gap-2">
                  {plan.badge ? (
                    <span className="inline-flex items-center rounded-full bg-terracotta px-3 py-1 text-xs font-semibold text-ink">
                      {plan.badge}
                    </span>
                  ) : null}
                  {isSelected ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-sage-cta px-2.5 py-1 text-xs font-semibold text-surface">
                      <Check
                        className="h-3.5 w-3.5"
                        strokeWidth={2.25}
                        aria-hidden="true"
                      />
                      <span>Picked</span>
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="mt-6 flex items-baseline gap-1">
                <span className="font-display text-4xl font-semibold tracking-[-0.02em] text-ink tabular-nums sm:text-5xl">
                  {plan.price}
                </span>
                <span className="text-base font-medium text-ink-muted">
                  {plan.cadence}
                </span>
              </div>

              {plan.comparisonPrice ? (
                <p className="mt-1.5 text-sm text-ink-muted line-through">
                  {plan.comparisonPrice}
                </p>
              ) : null}

              <p className="mt-4 text-sm leading-[1.6] text-ink-muted sm:text-base">
                {plan.note}
              </p>
            </div>

            <span
              className={`t-press mt-7 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold ${
                isElevated
                  ? "bg-sage-cta text-surface group-hover:bg-sage-cta-hover"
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
                  ? `Selected: ${plan.name}`
                  : `Reserve ${plan.name} (${plan.price}${plan.cadence})`}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
