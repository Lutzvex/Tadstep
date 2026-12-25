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

          {/* 14-Day Free Trial Timeline: connected horizontal/vertical hairline rail */}
          <div className="mx-auto mt-10 max-w-4xl">
            <p className="text-xs font-semibold text-sage-cta md:text-center">
              How your 14-day free trial works
            </p>

            <div className="relative mt-6">
              {/* Continuous horizontal hairline connector on desktop */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-4 right-[16%] left-[16%] hidden h-px bg-border md:block"
              />
              {/* Continuous vertical hairline connector on mobile */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-4 bottom-4 left-4 w-px bg-border md:hidden"
              />

              <ol className="grid grid-cols-1 gap-7 md:grid-cols-3 md:gap-8">
                {pricingAndFaq.trialTimeline.map((item, index) => (
                  <li
                    key={item.dayLabel}
                    className="relative flex items-start gap-4 md:flex-col md:items-center md:text-center"
                  >
                    <span
                      className={`relative z-10 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums ${
                        index === 0
                          ? "bg-sage-cta text-surface"
                          : index === 1
                          ? "bg-terracotta text-ink"
                          : "border border-border bg-surface-warm text-ink"
                      }`}
                    >
                      {item.step}
                    </span>

                    <div className="min-w-0 pt-0.5 md:pt-0">
                      <p className="font-display text-sm font-semibold text-ink">
                        {item.dayLabel}
                      </p>
                      <p className="mt-1 text-base font-semibold text-ink">
                        {item.title}
                      </p>
                      <p className="mt-1.5 text-sm leading-[1.6] text-ink-muted">
                        {item.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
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
