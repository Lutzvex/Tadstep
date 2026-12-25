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

const TIMER_RADIUS = 24;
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
    <div className="relative mx-auto w-full max-w-[520px] sm:pb-10">
      {/* Tactile warm card on crisp white ground, putting illustrated Hazel/Bara front-and-center */}
      <div
        className="surface-tier-2 relative overflow-hidden rounded-composer border border-border bg-tint p-4 sm:p-6"
        aria-label="Interactive Tadstep active focus session preview"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
          <span className="text-xs font-medium text-ink-muted">
            Interactive focus preview
          </span>
          <span className="text-xs font-medium text-ink-muted">
            {activeMascot.name} at your desk
          </span>
        </div>

        {/* Large front-and-center illustrated mascot artwork */}
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-card border border-border bg-cream">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeMascot.id}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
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
                sizes="(max-width: 640px) 92vw, 480px"
                className="h-full w-full object-cover object-center"
              />
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Live timer + energy bar cleanly integrated below the artwork */}
        <div className="mt-4 rounded-card border border-border bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
                <svg
                  width="56"
                  height="56"
                  viewBox="0 0 56 56"
                  className="-rotate-90"
                  aria-hidden="true"
                >
                  <circle
                    cx="28"
                    cy="28"
                    r={TIMER_RADIUS}
                    fill="none"
                    stroke="#E8DFD3"
                    strokeWidth="5"
                  />
                  <circle
                    cx="28"
                    cy="28"
                    r={TIMER_RADIUS}
                    fill="none"
                    stroke="#4B6E56"
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeDasharray={TIMER_CIRCUMFERENCE}
                    strokeDashoffset={sessionDoneEarly ? 0 : strokeDashoffset}
                    className="transition-[stroke-dashoffset] duration-300 ease-out"
                  />
                </svg>
                <span className="font-display text-xs font-semibold tabular-nums text-sage-cta">
                  {sessionDoneEarly ? "Done" : `${totalMinutes}m`}
                </span>
              </div>

              <div className="min-w-0">
                <p className="font-display text-2xl font-semibold leading-none tracking-[-0.02em] text-ink tabular-nums sm:text-3xl">
                  {sessionDoneEarly ? "Done" : formattedClock}
                </p>
                <p className="mt-1 text-xs font-medium text-ink-muted">
                  {sessionDoneEarly
                    ? "+1 Acorn earned. Showing up always counts."
                    : activePreset.helper}
                </p>
              </div>
            </div>

            <div
              role="group"
              aria-label="Select energy level for preview"
              className="flex w-full gap-1.5 sm:w-auto"
            >
              {hero.energyPresets.map((preset) => {
                const isSelected = preset.id === energyId;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleSelectEnergy(preset.id)}
                    className={`t-press inline-flex min-h-11 flex-1 items-center justify-center rounded-full px-3 text-xs font-semibold transition-colors sm:flex-none ${
                      isSelected
                        ? "bg-sage-cta text-surface"
                        : "border border-border bg-tint text-ink hover:border-sage"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            aria-live="polite"
            className="mt-3 rounded-input bg-surface-warm px-3.5 py-2.5"
          >
            <p className="text-sm leading-[1.5] text-ink">
              {sessionDoneEarly
                ? `Nice work. ${activeMascot.name} tucked +1 Acorn onto your cozy desk.`
                : `“${activePreset.speech}”`}
            </p>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2.5">
            {sessionDoneEarly ? (
              <button
                type="button"
                onClick={() => {
                  setSessionDoneEarly(false);
                  setExtraMinutes(0);
                }}
                className="t-press col-span-2 inline-flex min-h-11 items-center justify-center rounded-full border border-sage bg-tint px-4 text-sm font-semibold text-sage-cta hover:bg-surface-warm"
              >
                Reset session preview
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleAddFiveMinutes}
                  className="t-press inline-flex min-h-11 items-center justify-center rounded-full border border-border bg-tint px-4 text-sm font-semibold text-ink hover:border-sage"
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
      </div>

      {/* Tucked Desk Buddy Widget preview */}
      <div className="mt-3.5 rounded-card border border-border bg-surface-warm p-3.5 sm:absolute sm:right-4 sm:bottom-0 sm:mt-0 sm:w-[292px]">
        <div className="flex items-center gap-3">
          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-border bg-cream">
            <Image
              src={activeMascot.imageSrc}
              alt=""
              width={112}
              height={112}
              sizes="56px"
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
