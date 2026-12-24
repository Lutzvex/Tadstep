"use client";

import { useEffect, useRef, useState } from "react";
import { MotionConfig } from "framer-motion";
import { type MascotChoice, type PlanInterest } from "@/content/landingCopy";
import { Navbar } from "@/components/Navbar";
import { HeroSection } from "@/components/HeroSection";
import { MascotVoteSection } from "@/components/MascotVoteSection";
import { BentoSection } from "@/components/BentoSection";
import { ComparisonSection } from "@/components/ComparisonSection";
import { PricingFaqSection } from "@/components/PricingFaqSection";
import { ClosingCtaSection } from "@/components/ClosingCtaSection";

export function LandingPage() {
  const [votedMascot, setVotedMascot] = useState<MascotChoice | null>(null);
  const [selectedPlanInterest, setSelectedPlanInterest] =
    useState<PlanInterest | null>(null);

  const heroEmailInputRef = useRef<HTMLInputElement>(null);
  const closingEmailInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const noop = () => {};
    document.addEventListener("touchstart", noop, { passive: true });
    return () => document.removeEventListener("touchstart", noop);
  }, []);

  function scrollAndFocus(
    targetId: string,
    inputRef: React.RefObject<HTMLInputElement | null>
  ) {
    const targetEl = document.getElementById(targetId);
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    targetEl?.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "center",
    });
    window.setTimeout(
      () => inputRef.current?.focus({ preventScroll: true }),
      prefersReducedMotion ? 0 : 320
    );
  }

  function handleFocusHeroWaitlist() {
    scrollAndFocus("waitlist-form", heroEmailInputRef);
  }

  function handleFocusClosingWaitlist() {
    scrollAndFocus("closing-waitlist-form", closingEmailInputRef);
  }

  function handleSelectPlanInterest(plan: PlanInterest) {
    setSelectedPlanInterest(plan);
    handleFocusClosingWaitlist();
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-full flex-1 flex-col bg-canvas text-ink">
        <Navbar onFocusWaitlist={handleFocusHeroWaitlist} />

        <main id="main-content" className="flex-1">
          <HeroSection
            votedMascot={votedMascot}
            selectedPlanInterest={selectedPlanInterest}
            emailInputRef={heroEmailInputRef}
          />
          <MascotVoteSection
            votedMascot={votedMascot}
            onSelectMascot={setVotedMascot}
            onFocusWaitlist={handleFocusClosingWaitlist}
          />
          <BentoSection votedMascot={votedMascot} />
          <ComparisonSection />
          <PricingFaqSection
            selectedPlanInterest={selectedPlanInterest}
            onSelectPlanInterest={handleSelectPlanInterest}
          />
          <ClosingCtaSection
            votedMascot={votedMascot}
            selectedPlanInterest={selectedPlanInterest}
            closingEmailInputRef={closingEmailInputRef}
          />
        </main>
      </div>
    </MotionConfig>
  );
}
