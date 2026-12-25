import { landingCopy } from "@/content/landingCopy";
import { PricingPlanCards } from "@/components/PricingPlanCards";
import { FaqAccordion } from "@/components/FaqAccordion";

export function PricingFaqSection() {
  const { pricingAndFaq } = landingCopy;

  return (
    <section className="border-t border-border bg-canvas py-14 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
        <div id={pricingAndFaq.pricingId} className="scroll-mt-24">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-medium leading-[1.15] tracking-[-0.02em] text-ink">
              {pricingAndFaq.heading}
            </h2>
            <p className="mt-3 text-base leading-[1.65] text-ink-muted">
              {pricingAndFaq.subheadline}
            </p>
          </div>

          {/* 14-Day Free Trial Timeline (Tier 1 Quiet Sand stepped rail) */}
          <div className="mx-auto mt-10 max-w-4xl rounded-card border border-border bg-surface-warm p-6 sm:p-7">
            <p className="text-xs font-semibold text-sage-cta">
              14-Day Free Trial Timeline
            </p>
            <ol className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-3 md:gap-6">
              {pricingAndFaq.trialTimeline.map((step, index) => (
                <li
                  key={step.number}
                  className="relative flex flex-col gap-1.5 border-l-2 border-border pl-4 md:border-t md:border-l-0 md:pt-4 md:pl-0"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums ${
                        index === 0
                          ? "bg-sage-cta text-surface"
                          : index === 1
                          ? "bg-terracotta text-ink"
                          : "border border-border bg-canvas text-ink"
                      }`}
                    >
                      {step.number}
                    </span>
                    <span className="font-display text-sm font-semibold text-ink">
                      {step.dayLabel}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-ink">
                    {step.title}
                  </p>
                  <p className="text-xs leading-[1.6] text-ink-muted sm:text-sm">
                    {step.description}
                  </p>
                </li>
              ))}
            </ol>
          </div>

          <PricingPlanCards />
        </div>

        <div
          id={pricingAndFaq.faqId}
          className="mx-auto mt-20 max-w-3xl scroll-mt-24 sm:mt-24"
        >
          <h2 className="font-display text-[clamp(1.625rem,2.6vw,2.125rem)] font-medium tracking-[-0.02em] text-ink">
            Frequently asked questions
          </h2>

          <FaqAccordion />
        </div>
      </div>
    </section>
  );
}
