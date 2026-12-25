import { landingCopy } from "@/content/landingCopy";
import { MascotVoteInteractive } from "@/components/MascotVoteInteractive";

export function MascotVoteSection() {
  const { relatabilityAndVote } = landingCopy;

  return (
    <section
      id="mascot-vote"
      className="border-y border-border bg-tint py-14 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
        {/* Asymmetric editorial pull-quote layout (breaks 3-equal-cards template) */}
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <h2 className="font-display text-[clamp(1.75rem,3vw,2.35rem)] font-semibold leading-[1.15] tracking-[-0.02em] text-ink">
              {relatabilityAndVote.relatabilityHeading}
            </h2>

            <blockquote className="mt-6 border-l-2 border-terracotta pl-5">
              <p className="font-display text-[clamp(1.25rem,2vw,1.625rem)] font-medium leading-[1.35] tracking-[-0.015em] text-ink">
                “{relatabilityAndVote.leadQuote}”
              </p>
            </blockquote>
          </div>

          <div className="divide-y divide-border rounded-card border border-border bg-surface-warm lg:col-span-7">
            {relatabilityAndVote.supportingQuotes.map((item) => (
              <blockquote key={item.tag} className="p-6 sm:p-7">
                <p className="text-xs font-semibold text-sage-cta">
                  {item.tag}
                </p>
                <p className="mt-2 text-base leading-[1.65] text-ink sm:text-lg">
                  “{item.quote}”
                </p>
              </blockquote>
            ))}
          </div>
        </div>

        <div className="mt-16 border-t border-border pt-14 sm:mt-20 sm:pt-16">
          <div className="max-w-2xl">
            <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-[1.15] tracking-[-0.02em] text-ink">
              {relatabilityAndVote.voteHeading}
            </h2>
            <p className="mt-3 text-base leading-[1.65] text-ink-muted">
              {relatabilityAndVote.voteSubtitle}
            </p>
          </div>

          <MascotVoteInteractive />
        </div>
      </div>
    </section>
  );
}
