"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { landingCopy, type PlanInterest } from "@/content/landingCopy";

interface PricingFaqSectionProps {
  selectedPlanInterest: PlanInterest | null;
  onSelectPlanInterest: (plan: PlanInterest) => void;
}

export function PricingFaqSection({
  selectedPlanInterest,
  onSelectPlanInterest,
}: PricingFaqSectionProps) {
  const { pricingAndFaq } = landingCopy;
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  function handleToggleFaq(index: number) {
    setOpenFaqIndex((prev) => (prev === index ? null : index));
  }

  return (
    <section className="bg-canvas pb-16 sm:pb-20 lg:pb-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
        <div id={pricingAndFaq.pricingId} className="scroll-mt-24">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto max-w-2xl text-center"
          >
            <span className="inline-flex items-center rounded-full bg-terracotta px-3.5 py-1 text-xs font-semibold text-ink">
              {pricingAndFaq.badge}
            </span>
            <h2 className="mt-4 font-display text-[clamp(1.75rem,3vw,2.5rem)] font-medium leading-[1.15] tracking-[-0.02em] text-ink">
              {pricingAndFaq.heading}
            </h2>
            <p className="mt-3 text-base leading-[1.65] text-ink-muted">
              {pricingAndFaq.subheadline}
            </p>
          </motion.div>

          <div
            role="group"
            aria-label="Select plan interest"
            className="mx-auto mt-10 grid max-w-4xl grid-cols-1 gap-6 md:grid-cols-2"
          >
            {pricingAndFaq.plans.map((plan) => {
              const isSelected = selectedPlanInterest === plan.id;
              const isHighlighted =
                selectedPlanInterest === null ? plan.featured : isSelected;

              return (
                <motion.button
                  key={plan.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectPlanInterest(plan.id)}
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.99 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className={`group relative flex h-full w-full flex-col justify-between rounded-panel border-2 bg-surface p-7 text-left transition-colors sm:p-8 ${
                    isHighlighted
                      ? "border-sage shadow-[0_18px_36px_-22px_rgba(46,38,32,0.16)]"
                      : "border-border hover:border-sage"
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-2xl font-medium tracking-[-0.015em] text-ink">
                        {plan.name}
                      </h3>

                      <div className="flex items-center gap-2">
                        {plan.badge && (
                          <span className="inline-flex items-center rounded-full bg-terracotta px-3 py-1 text-xs font-semibold text-ink">
                            {plan.badge}
                          </span>
                        )}
                        {isSelected && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-sage-cta px-2.5 py-1 text-xs font-semibold text-surface">
                            <Check
                              className="h-3.5 w-3.5"
                              strokeWidth={2.25}
                              aria-hidden="true"
                            />
                            <span>Picked</span>
                          </span>
                        )}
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

                    {plan.postLaunchPrice ? (
                      <p className="mt-1.5 text-sm text-ink-muted line-through">
                        {plan.postLaunchPrice}
                      </p>
                    ) : null}

                    <p className="mt-4 text-sm leading-[1.6] text-ink-muted sm:text-base">
                      {plan.note}
                    </p>
                  </div>

                  <span
                    className={`t-press mt-7 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold ${
                      isHighlighted
                        ? "bg-sage-cta text-surface group-hover:bg-sage-cta-hover"
                        : "border border-border bg-canvas text-ink group-hover:border-sage-cta group-hover:text-sage-cta"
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
                      {isSelected
                        ? `Selected: ${plan.name}`
                        : `Reserve ${plan.name}`}
                    </span>
                  </span>
                </motion.button>
              );
            })}
          </div>
        </div>

        <div
          id={pricingAndFaq.faqId}
          className="mx-auto mt-20 max-w-3xl scroll-mt-24 sm:mt-24"
        >
          <h2 className="text-center font-display text-[clamp(1.625rem,2.6vw,2.125rem)] font-medium tracking-[-0.02em] text-ink">
            Frequently asked questions
          </h2>

          <div className="mt-8 divide-y divide-border overflow-hidden rounded-panel border border-border bg-surface">
            {pricingAndFaq.faqs.map((faq, index) => {
              const isOpen = openFaqIndex === index;

              return (
                <div
                  key={faq.question}
                  className="t-acc"
                  data-open={isOpen ? "true" : "false"}
                >
                  <h3 className="m-0">
                    <button
                      type="button"
                      id={`faq-trigger-${index}`}
                      aria-expanded={isOpen}
                      aria-controls={`faq-panel-${index}`}
                      onClick={() => handleToggleFaq(index)}
                      className="flex min-h-14 w-full items-center justify-between gap-4 px-6 py-5 text-left font-sans text-base font-semibold text-ink transition-colors hover:bg-canvas/70 sm:px-7 sm:text-lg"
                    >
                      <span>{faq.question}</span>
                      <span className="t-acc-chevron shrink-0 text-ink-muted">
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 16 16"
                          fill="none"
                          aria-hidden="true"
                        >
                          <path
                            d="M4 6.5L8 10.5L12 6.5"
                            stroke="currentColor"
                            strokeWidth="1.75"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </span>
                    </button>
                  </h3>

                  <div
                    id={`faq-panel-${index}`}
                    role="region"
                    aria-labelledby={`faq-trigger-${index}`}
                    className="t-acc-panel"
                  >
                    <div className="t-acc-panel-inner">
                      <p className="px-6 pb-6 text-sm leading-[1.65] text-ink-muted sm:px-7 sm:text-base">
                        {faq.answer}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
