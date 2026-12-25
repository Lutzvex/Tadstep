import Image from "next/image";
import Link from "next/link";
import { landingCopy } from "@/content/landingCopy";
import { ClosingMascotSummary } from "@/components/ClosingMascotSummary";
import { WaitlistForm } from "@/components/WaitlistForm";

export function ClosingCtaSection() {
  const { closingAndFooter, navbar } = landingCopy;

  return (
    <>
      <section className="bg-canvas pb-14 sm:pb-20">
        <div className="mx-auto max-w-5xl px-5 sm:px-8 lg:px-10">
          {/* Sole Tier 2 Elevated Paper focal card in the closing band */}
          <div className="surface-tier-2 rounded-panel border border-border bg-surface px-6 py-10 text-center sm:px-12 sm:py-14 lg:py-16">
            <ClosingMascotSummary />

            <h2 className="mx-auto mt-6 max-w-[18ch] font-display text-[clamp(1.75rem,3.2vw,2.625rem)] font-medium leading-[1.12] tracking-[-0.02em] text-ink">
              {closingAndFooter.heading}
            </h2>

            <p className="mx-auto mt-3.5 max-w-[46ch] text-base leading-[1.65] text-ink-muted">
              {closingAndFooter.subheadline}
            </p>

            <div className="mx-auto mt-7 max-w-lg">
              <WaitlistForm
                variant="closing"
                containerId="closing-waitlist-form"
                inputId="closing-waitlist-email"
                label={closingAndFooter.emailLabel}
                placeholder={closingAndFooter.emailPlaceholder}
                ctaLabel={closingAndFooter.ctaLabel}
              />
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-border bg-canvas py-9">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-center gap-3 px-5 text-center sm:px-8 lg:px-10">
          <a
            href="#top"
            className="inline-flex min-h-11 items-center gap-2 rounded-full text-ink"
          >
            <Image
              src="/tadstep-logo.png"
              alt="Tadstep logo"
              width={28}
              height={28}
              className="h-7 w-7 shrink-0 object-contain"
            />
            <span className="font-display text-lg font-semibold tracking-[-0.02em] text-ink">
              {navbar.brandName}
            </span>
          </a>

          <nav
            aria-label="Legal and support"
            className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1"
          >
            <Link
              href="/privacy"
              className="inline-flex min-h-11 items-center text-sm font-medium text-sage-cta underline underline-offset-4 hover:text-sage-cta-hover"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              className="inline-flex min-h-11 items-center text-sm font-medium text-sage-cta underline underline-offset-4 hover:text-sage-cta-hover"
            >
              Terms of Service
            </Link>
            <Link
              href="/delete-account"
              className="inline-flex min-h-11 items-center text-sm font-medium text-sage-cta underline underline-offset-4 hover:text-sage-cta-hover"
            >
              Delete Account
            </Link>
            <a
              href={`mailto:${closingAndFooter.supportEmail}`}
              className="inline-flex min-h-11 items-center text-sm font-medium text-sage-cta underline underline-offset-4 hover:text-sage-cta-hover"
            >
              {closingAndFooter.supportEmail}
            </a>
          </nav>

          <p className="text-sm text-ink-muted">
            {closingAndFooter.footerText}
          </p>
        </div>
      </footer>
    </>
  );
}
