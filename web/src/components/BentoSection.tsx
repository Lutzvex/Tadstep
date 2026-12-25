import { landingCopy } from "@/content/landingCopy";
import { FeatureWalkthrough } from "@/components/FeatureWalkthrough";

export function BentoSection() {
  const { features } = landingCopy;

  return (
    <section
      id={features.id}
      className="scroll-mt-16 border-y border-border bg-surface-warm py-14 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
        <div className="max-w-2xl">
          <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-medium leading-[1.15] tracking-[-0.02em] text-ink">
            {features.heading}
          </h2>
          <p className="mt-3 text-base leading-[1.65] text-ink-muted">
            {features.subtitle}
          </p>
        </div>

        <FeatureWalkthrough />
      </div>
    </section>
  );
}
