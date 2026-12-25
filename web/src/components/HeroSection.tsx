import { landingCopy } from "@/content/landingCopy";
import { WaitlistForm } from "@/components/WaitlistForm";
import { HeroSessionPreview } from "@/components/HeroSessionPreview";

export function HeroSection() {
  const { hero } = landingCopy;

  return (
    <section
      id="top"
      className="relative bg-canvas pt-10 pb-14 sm:pt-14 sm:pb-20 lg:pt-20 lg:pb-24"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:gap-12 lg:px-10">
        <div className="lg:col-span-6">
          <h1 className="max-w-[14ch] font-display text-[clamp(2.45rem,4.6vw,3.75rem)] font-semibold leading-[1.06] tracking-[-0.02em] text-ink">
            {hero.headline}
          </h1>

          <p className="mt-5 max-w-[48ch] text-base leading-[1.65] text-ink-muted sm:text-lg">
            {hero.subheadline}
          </p>

          <div className="mt-8 max-w-lg">
            <WaitlistForm
              variant="hero"
              containerId="waitlist-form"
              inputId="hero-waitlist-email"
              label={hero.emailLabel}
              placeholder={hero.emailPlaceholder}
              ctaLabel={hero.ctaLabel}
            />
            <p className="mt-1 text-sm leading-relaxed text-ink-muted">
              {hero.microcopy}
            </p>
          </div>
        </div>

        <div className="lg:col-span-6">
          <HeroSessionPreview />
        </div>
      </div>
    </section>
  );
}
