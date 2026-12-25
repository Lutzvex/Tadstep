"use client";

import { useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  landingCopy,
  type EnergyLevelId,
  type MascotChoice,
} from "@/content/landingCopy";
import { useLandingState } from "@/components/LandingStateProvider";

const TIMER_RADIUS = 64;
const TIMER_CIRCUMFERENCE = 2 * Math.PI * TIMER_RADIUS;

export function HeroSessionPreview() {
  const { votedMascot } = useLandingState();
  const { hero, relatabilityAndVote } = landingCopy;

  const activeMascotId: MascotChoice = votedMascot ?? "squirrel";
  const activeMascot =
    relatabilityAndVote.mascots.find((m) => m.id === activeMascotId) ??
    relatabilityAndVote.mascots[0];

  const [energyId, setEnergyId] = useState<EnergyLevelId>("steady");
  const [extraMinutes, setExtraMinutes] = useState(0);
  const [sessionDoneEarly, setSessionDoneEarly] = useState(false);

  const activePreset =
    hero.energyPresets.find((preset) => preset.id === energyId) ??
    hero.energyPresets[1];

  const totalMinutes = activePreset.minutes + extraMinutes;
  const formattedClock = `${String(totalMinutes).padStart(2, "0")}:00`;
  const progressFraction = Math.min(0.92, totalMinutes / 35);
  const strokeDashoffset = TIMER_CIRCUMFERENCE * (1 - progressFraction);

  function handleSelectEnergy(nextId: EnergyLevelId) {
    setEnergyId(nextId);
    setExtraMinutes(0);
    setSessionDoneEarly(false);
  }

  function handleAddFiveMinutes() {
    setSessionDoneEarly(false);
    setExtraMinutes((prev) => (prev >= 15 ? 0 : prev + 5));
  }

  return (
    <div className="relative mx-auto w-full max-w-[440px] sm:pb-12">
      {/* Sole Tier 2 elevated paper focal card in the hero */}
      <div
        className="surface-tier-2 relative rounded-composer border border-border bg-surface p-5 sm:p-7"
        aria-label="Interactive Tadstep active focus session preview"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-ink-muted">
            Interactive focus preview
          </span>
          <span className="inline-flex items-center rounded-full bg-surface-warm px-3 py-1 text-xs font-semibold text-ink">
            {activeMascot.name} at your desk
          </span>
        </div>

        {/* 1-Tap Energy Check-In selector */}
        <div
          role="group"
          aria-label="Select energy level for preview"
          className="mt-4 grid grid-cols-3 gap-2"
        >
          {hero.energyPresets.map((preset) => {
            const isSelected = preset.id === energyId;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleSelectEnergy(preset.id)}
                className={`t-press inline-flex min-h-11 flex-col items-center justify-center rounded-full px-2.5 py-1.5 text-center transition-colors ${
                  isSelected
                    ? "bg-sage-cta text-surface"
                    : "border border-border bg-surface-warm text-ink hover:border-sage"
                }`}
              >
                <span className="text-xs font-semibold leading-tight">
                  {preset.label}
                </span>
                <span
                  className={`text-[11px] font-medium leading-tight tabular-nums ${
                    isSelected ? "text-surface/90" : "text-ink-muted"
                  }`}
                >
                  {preset.minutes}m
                </span>
              </button>
            );
          })}
        </div>

        {/* Centerpiece Forest Timer Ring + Hazel/Bara portrait on #F9F5EA well */}
        <div className="mt-6 flex flex-col items-center">
          <div className="relative flex h-[156px] w-[156px] items-center justify-center">
            <svg
              width="156"
              height="156"
              viewBox="0 0 156 156"
              className="-rotate-90"
              aria-hidden="true"
            >
              <circle
                cx="78"
                cy="78"
                r={TIMER_RADIUS}
                fill="none"
                stroke="#E8DFD3"
                strokeWidth="7"
              />
              <circle
                cx="78"
                cy="78"
                r={TIMER_RADIUS}
                fill="none"
                stroke="#4B6E56"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={TIMER_CIRCUMFERENCE}
                strokeDashoffset={sessionDoneEarly ? 0 : strokeDashoffset}
                className="transition-[stroke-dashoffset] duration-300 ease-out"
              />
            </svg>

            <div className="absolute inset-[17px] overflow-hidden rounded-full border border-border bg-cream">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeMascot.id}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full w-full"
                >
                  <Image
                    src={activeMascot.imageSrc}
                    alt={activeMascot.imageAlt}
                    width={1024}
                    height={1024}
                    priority
                    fetchPriority="high"
                    sizes="128px"
                    className="h-full w-full object-cover object-center"
                  />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          <div className="mt-4 text-center">
            <p className="font-display text-4xl font-semibold leading-none tracking-[-0.02em] text-ink tabular-nums">
              {sessionDoneEarly ? "Done" : formattedClock}
            </p>
            <p className="mt-1.5 text-xs font-medium text-ink-muted">
              {sessionDoneEarly
                ? "+1 Acorn · Showing up always counts"
                : activePreset.helper}
            </p>
          </div>
        </div>

        {/* Mascot prompt line */}
        <div
          aria-live="polite"
          className="mt-4 rounded-input border border-border bg-surface-warm px-4 py-3 text-center"
        >
          <p className="text-sm leading-[1.5] text-ink">
            {sessionDoneEarly
              ? `Nice work. ${activeMascot.name} tucked +1 Acorn onto your cozy desk.`
              : `“${activePreset.speech}”`}
          </p>
        </div>

        {/* Interactive session controls */}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {sessionDoneEarly ? (
            <button
              type="button"
              onClick={() => {
                setSessionDoneEarly(false);
                setExtraMinutes(0);
              }}
              className="t-press col-span-2 inline-flex min-h-11 items-center justify-center rounded-full border border-sage bg-canvas px-4 text-sm font-semibold text-sage-cta hover:bg-surface-warm"
            >
              Reset session preview
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={handleAddFiveMinutes}
                className="t-press inline-flex min-h-11 items-center justify-center rounded-full border border-border bg-surface-warm px-4 text-sm font-semibold text-ink hover:border-sage"
              >
                {hero.phonePreview.addFiveMinLabel}
              </button>
              <button
                type="button"
                onClick={() => setSessionDoneEarly(true)}
                className="t-press inline-flex min-h-11 items-center justify-center rounded-full bg-sage-cta px-4 text-sm font-semibold text-surface hover:bg-sage-cta-hover"
              >
                {hero.phonePreview.doneEarlyLabel}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Tucked Tier 1 Home Screen Desk Buddy Widget preview */}
      <div className="mt-4 rounded-card border border-border bg-surface-warm p-3.5 sm:absolute sm:right-3 sm:bottom-0 sm:mt-0 sm:w-[272px]">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-2xl border border-border bg-cream">
            <Image
              src={activeMascot.imageSrc}
              alt=""
              width={96}
              height={96}
              sizes="48px"
              className="h-full w-full object-cover object-center"
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold leading-snug text-ink">
              {hero.phonePreview.widgetTitle}
            </p>
            <p className="mt-0.5 text-[11px] leading-snug text-ink-muted">
              {hero.phonePreview.widgetCaption}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
