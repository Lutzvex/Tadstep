import { Check, Minus } from "lucide-react";
import { landingCopy } from "@/content/landingCopy";

export function ComparisonSection() {
  const { comparison } = landingCopy;

  return (
    <section className="border-y border-border bg-tint py-14 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-[1.15] tracking-[-0.02em] text-ink">
            {comparison.heading}
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:mt-12">
          {/* Tier 1 Quiet Sand contrast card */}
          <div className="rounded-card border border-border bg-surface-warm p-7 sm:p-9">
            <h3 className="font-display text-2xl font-medium tracking-[-0.015em] text-ink-muted">
              {comparison.oldWay.title}
            </h3>

            <ul className="mt-6 space-y-4">
              {comparison.oldWay.points.map((point) => (
                <li key={point} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border bg-canvas text-ink-muted">
                    <Minus
                      className="h-3.5 w-3.5"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </span>
                  <span className="text-base leading-[1.6] text-ink-muted">
                    {point}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Sole Tier 2 Elevated Paper focal card */}
          <div className="surface-tier-2 rounded-composer border-[1.5px] border-sage bg-surface p-7 sm:p-9">
            <h3 className="font-display text-2xl font-medium tracking-[-0.015em] text-ink">
              {comparison.tadstepWay.title}
            </h3>

            <ul className="mt-6 space-y-4">
              {comparison.tadstepWay.points.map((point) => (
                <li key={point} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sage-cta text-surface">
                    <Check
                      className="h-3.5 w-3.5"
                      strokeWidth={2.5}
                      aria-hidden="true"
                    />
                  </span>
                  <span className="text-base leading-[1.6] text-ink">
                    {point}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
