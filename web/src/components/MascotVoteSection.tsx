import { landingCopy } from "@/content/landingCopy";
import { MascotVoteInteractive } from "@/components/MascotVoteInteractive";

export function MascotVoteSection() {
  const { relatabilityAndVote } = landingCopy;

  return (
    <section
      id="mascot-vote"
      className="border-t border-border bg-canvas py-14 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
        <div>
          <h2 className="font-display text-[clamp(1.75rem,3vw,2.35rem)] font-medium leading-[1.15] tracking-[-0.02em] text-ink">
            {relatabilityAndVote.relatabilityHeading}
          </h2>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
            {relatabilityAndVote.relatabilityCards.map((quote) => (
              <blockquote
                key={quote}
                className="flex flex-col justify-between rounded-card border border-border bg-surface-warm p-6 sm:p-7"
              >
                <span
                  aria-hidden="true"
                  className="font-display text-3xl leading-none text-terracotta select-none"
                >
                  “
                </span>
                <p className="mt-2 text-base leading-[1.6] text-ink">{quote}</p>
              </blockquote>
            ))}
          </div>
        </div>

        <div className="mt-16 border-t border-border pt-14 sm:mt-20 sm:pt-16">
          <div className="max-w-2xl">
            <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-medium leading-[1.15] tracking-[-0.02em] text-ink">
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
