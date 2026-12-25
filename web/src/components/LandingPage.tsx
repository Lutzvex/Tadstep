import { LandingStateProvider } from "@/components/LandingStateProvider";
import { Navbar } from "@/components/Navbar";
import { HeroSection } from "@/components/HeroSection";
import { MascotVoteSection } from "@/components/MascotVoteSection";
import { BentoSection } from "@/components/BentoSection";
import { ComparisonSection } from "@/components/ComparisonSection";
import { PricingFaqSection } from "@/components/PricingFaqSection";
import { ClosingCtaSection } from "@/components/ClosingCtaSection";

export function LandingPage() {
  return (
    <LandingStateProvider>
      <div className="flex min-h-full flex-1 flex-col bg-canvas text-ink">
        <Navbar />

        <main id="main-content" className="flex-1">
          <HeroSection />
          <MascotVoteSection />
          <BentoSection />
          <ComparisonSection />
          <PricingFaqSection />
          <ClosingCtaSection />
        </main>
      </div>
    </LandingStateProvider>
  );
}
