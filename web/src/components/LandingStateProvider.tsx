"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { MotionConfig } from "framer-motion";
import type { MascotChoice, PlanInterest } from "@/content/landingCopy";

interface LandingStateContextValue {
  votedMascot: MascotChoice | null;
  setVotedMascot: (mascot: MascotChoice) => void;
  selectedPlanInterest: PlanInterest | null;
  setSelectedPlanInterest: (plan: PlanInterest) => void;
  focusWaitlistForm: (target: "hero" | "closing") => void;
  selectPlanAndFocus: (plan: PlanInterest) => void;
}

const LandingStateContext = createContext<LandingStateContextValue | null>(
  null
);

export function LandingStateProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [votedMascot, setVotedMascot] = useState<MascotChoice | null>(null);
  const [selectedPlanInterest, setSelectedPlanInterest] =
    useState<PlanInterest | null>(null);

  useEffect(() => {
    const noop = () => {};
    document.addEventListener("touchstart", noop, { passive: true });
    return () => document.removeEventListener("touchstart", noop);
  }, []);

  const focusWaitlistForm = useCallback((target: "hero" | "closing") => {
    const containerId =
      target === "hero" ? "waitlist-form" : "closing-waitlist-form";
    const inputId =
      target === "hero" ? "hero-waitlist-email" : "closing-waitlist-email";

    const containerEl = document.getElementById(containerId);
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    containerEl?.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "center",
    });

    window.setTimeout(
      () => {
        const inputEl = document.getElementById(inputId);
        if (inputEl instanceof HTMLInputElement) {
          inputEl.focus({ preventScroll: true });
        }
      },
      prefersReducedMotion ? 0 : 320
    );
  }, []);

  const selectPlanAndFocus = useCallback(
    (plan: PlanInterest) => {
      setSelectedPlanInterest(plan);
      focusWaitlistForm("closing");
    },
    [focusWaitlistForm]
  );

  const value = useMemo<LandingStateContextValue>(
    () => ({
      votedMascot,
      setVotedMascot,
      selectedPlanInterest,
      setSelectedPlanInterest,
      focusWaitlistForm,
      selectPlanAndFocus,
    }),
    [votedMascot, selectedPlanInterest, focusWaitlistForm, selectPlanAndFocus]
  );

  return (
    <MotionConfig reducedMotion="user">
      <LandingStateContext.Provider value={value}>
        {children}
      </LandingStateContext.Provider>
    </MotionConfig>
  );
}

export function useLandingState(): LandingStateContextValue {
  const ctx = useContext(LandingStateContext);
  if (!ctx) {
    throw new Error("useLandingState must be used inside LandingStateProvider");
  }
  return ctx;
}
