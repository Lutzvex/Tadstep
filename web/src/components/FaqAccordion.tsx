"use client";

import { useState } from "react";
import { landingCopy } from "@/content/landingCopy";

export function FaqAccordion() {
  const { pricingAndFaq } = landingCopy;
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  function handleToggleFaq(index: number) {
    setOpenFaqIndex((prev) => (prev === index ? null : index));
  }

  return (
    <div className="mt-8 divide-y divide-border border-y border-border">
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
                className="flex min-h-14 w-full items-center justify-between gap-4 py-5 text-left font-sans text-base font-semibold text-ink transition-colors hover:text-sage-cta sm:text-lg"
              >
                <span className="flex items-baseline gap-4">
                  <span className="font-display text-sm font-semibold tabular-nums text-ink-muted">
                    {faq.number}
                  </span>
                  <span>{faq.question}</span>
                </span>
                <span className="t-acc-chevron shrink-0 text-ink-muted">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 18 18"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M4.5 7.25L9 11.75L13.5 7.25"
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
                <p className="pb-6 pl-8 text-sm leading-[1.65] text-ink-muted sm:pl-9 sm:text-base">
                  {faq.answer}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
