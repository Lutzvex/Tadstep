"use client";

import { useState } from "react";
import Image from "next/image";
import { Check, Volume2 } from "lucide-react";
import {
  landingCopy,
  type EnergyLevelId,
  type FeatureChapterItem,
  type MascotChoice,
  type MascotOption,
} from "@/content/landingCopy";
import { useLandingState } from "@/components/LandingStateProvider";

const BREAKDOWN_EXAMPLES = [
  {
    id: "room",
    label: "Clean my desk",
    steps: [
      { id: "r1", text: "Carry 3 mugs to the kitchen sink", duration: "2 min" },
      { id: "r2", text: "Toss visible wrappers into the bin", duration: "2 min" },
      { id: "r3", text: "Stack loose papers into one neat pile", duration: "3 min" },
    ],
  },
  {
    id: "email",
    label: "Reply to tough email",
    steps: [
      { id: "e1", text: "Open the thread and read it once", duration: "1 min" },
      { id: "e2", text: "Type 2 rough sentences without editing", duration: "2 min" },
      { id: "e3", text: "Add a warm sign-off and tap send", duration: "2 min" },
    ],
  },
] as const;

const BODY_DOUBLING_DURATIONS = ["2m", "5m", "15m", "25m"] as const;

const COZY_DECOR_ITEMS = [
  { id: "lamp", label: "Warm Desk Lamp", cost: "6 Acorns" },
  { id: "fern", label: "Potted Fern", cost: "8 Acorns" },
  { id: "mug", label: "Ceramic Tea Mug", cost: "10 Acorns" },
  { id: "vinyl", label: "Lo-Fi Vinyl", cost: "14 Acorns" },
] as const;

const WIDGET_MOODS = [
  {
    id: "ready",
    label: "Ready",
    headline: "Ready for 5 quiet minutes?",
    caption: "Tap once to start a calm session right beside your desk.",
  },
  {
    id: "celebrating",
    label: "Celebrating",
    headline: "You showed up today",
    caption: "+3 Acorns saved in your Cozy Room. Zero pressure to do more.",
  },
  {
    id: "missed",
    label: "Missed you",
    headline: "Good to see you back",
    caption: "No broken streaks. Pick up gently with a 5-minute reset.",
  },
] as const;

const SOUNDSCAPE_TRACKS = [
  { id: "brown", label: "Brown Noise", tier: "Free", note: "Warm low-pass room static, built offline." },
  { id: "rain", label: "Soft Rain", tier: "Pro", note: "Gentle rain texture stored locally on device." },
  { id: "cafe", label: "Cozy Cafe", tier: "Pro", note: "Quiet ambient hum with zero distracting lyrics." },
] as const;

interface StageProps {
  chapter: FeatureChapterItem;
  mascot: MascotOption;
  energyId: EnergyLevelId;
  onSelectEnergy: (id: EnergyLevelId) => void;
  breakdownTaskId: "room" | "email";
  onSelectBreakdownTask: (id: "room" | "email") => void;
  checkedStepIds: readonly string[];
  onToggleStep: (stepId: string) => void;
  duration: (typeof BODY_DOUBLING_DURATIONS)[number];
  onSelectDuration: (d: (typeof BODY_DOUBLING_DURATIONS)[number]) => void;
  equippedDecorIds: readonly string[];
  onToggleDecor: (decorId: string) => void;
  widgetMoodId: (typeof WIDGET_MOODS)[number]["id"];
  onSelectWidgetMood: (id: (typeof WIDGET_MOODS)[number]["id"]) => void;
  soundId: (typeof SOUNDSCAPE_TRACKS)[number]["id"];
  onSelectSound: (id: (typeof SOUNDSCAPE_TRACKS)[number]["id"]) => void;
  thoughtParked: boolean;
  onToggleThoughtParked: () => void;
}

function FeatureStageContent({
  chapter,
  mascot,
  energyId,
  onSelectEnergy,
  breakdownTaskId,
  onSelectBreakdownTask,
  checkedStepIds,
  onToggleStep,
  duration,
  onSelectDuration,
  equippedDecorIds,
  onToggleDecor,
  widgetMoodId,
  onSelectWidgetMood,
  soundId,
  onSelectSound,
  thoughtParked,
  onToggleThoughtParked,
}: StageProps) {
  const { hero } = landingCopy;
  const activeEnergy =
    hero.energyPresets.find((p) => p.id === energyId) ?? hero.energyPresets[1];
  const activeBreakdown =
    BREAKDOWN_EXAMPLES.find((ex) => ex.id === breakdownTaskId) ??
    BREAKDOWN_EXAMPLES[0];
  const activeMood =
    WIDGET_MOODS.find((m) => m.id === widgetMoodId) ?? WIDGET_MOODS[0];
  const activeTrack =
    SOUNDSCAPE_TRACKS.find((t) => t.id === soundId) ?? SOUNDSCAPE_TRACKS[0];

  return (
    <div className="flex h-full flex-col justify-between gap-6">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <span className="text-xs font-semibold text-sage-cta">
            {chapter.shortLabel}
          </span>
          <span className="text-xs font-medium text-ink-muted">
            Interactive preview
          </span>
        </div>

        <h3 className="mt-3 font-display text-2xl font-semibold leading-[1.2] tracking-[-0.015em] text-ink sm:text-[1.75rem]">
          {chapter.title}
        </h3>
        <p className="mt-2.5 text-sm leading-[1.65] text-ink-muted sm:text-base">
          {chapter.detail}
        </p>
      </div>

      {/* Chapter 01: 1-Tap Daily Energy Check-In */}
      {chapter.id === "energy-checkin" ? (
        <div className="rounded-card border border-border bg-surface p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="relative h-36 w-full shrink-0 overflow-hidden rounded-input border border-border bg-cream sm:h-28 sm:w-32">
              <Image
                src={mascot.imageSrc}
                alt={mascot.imageAlt}
                width={320}
                height={280}
                sizes="(max-width: 640px) 84vw, 128px"
                className="h-full w-full object-cover object-center"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-ink">
                  How is your energy right now?
                </p>
                <span className="inline-flex items-center rounded-full bg-terracotta px-3 py-1 text-xs font-semibold text-ink">
                  +2 Acorns daily
                </span>
              </div>

              <div
                role="group"
                aria-label="Preview energy check-in options"
                className="mt-3 grid grid-cols-3 gap-2"
              >
                {hero.energyPresets.map((preset) => {
                  const selected = preset.id === energyId;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onSelectEnergy(preset.id)}
                      className={`t-press inline-flex min-h-12 flex-col items-center justify-center rounded-full px-2.5 py-1.5 text-center ${
                        selected
                          ? "bg-sage-cta text-surface"
                          : "border border-border bg-tint text-ink hover:border-sage"
                      }`}
                    >
                      <span className="text-xs font-semibold leading-tight sm:text-sm">
                        {preset.label}
                      </span>
                      <span
                        className={`text-[11px] tabular-nums ${
                          selected ? "text-surface/90" : "text-ink-muted"
                        }`}
                      >
                        {preset.minutes} min
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div
            aria-live="polite"
            className="mt-4 rounded-input border border-border bg-tint px-4 py-3"
          >
            <p className="text-sm font-semibold text-ink">
              Suggested start: {activeEnergy.minutes} minutes with {mascot.name}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              {activeEnergy.helper}
            </p>
          </div>
        </div>
      ) : null}

      {/* Chapter 02: Instant 3-Step Breakdown */}
      {chapter.id === "micro-steps" ? (
        <div className="rounded-card border border-border bg-canvas p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-ink-muted">
              Try a task breakdown
            </span>
            <div className="flex gap-2">
              {BREAKDOWN_EXAMPLES.map((example) => {
                const selected = example.id === breakdownTaskId;
                return (
                  <button
                    key={example.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onSelectBreakdownTask(example.id)}
                    className={`t-press inline-flex min-h-11 items-center rounded-full px-3.5 text-xs font-semibold ${
                      selected
                        ? "bg-sage-cta text-surface"
                        : "border border-border bg-surface-warm text-ink hover:border-sage"
                    }`}
                  >
                    {example.label}
                  </button>
                );
              })}
            </div>
          </div>

          <ul className="mt-4 divide-y divide-border rounded-input border border-border bg-surface">
            {activeBreakdown.steps.map((step, idx) => {
              const checked = checkedStepIds.includes(step.id);
              return (
                <li key={step.id}>
                  <button
                    type="button"
                    aria-pressed={checked}
                    onClick={() => onToggleStep(step.id)}
                    className="flex min-h-12 w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-tint"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                          checked
                            ? "border-sage-cta bg-sage-cta text-surface"
                            : "border-border bg-canvas text-ink-muted"
                        }`}
                      >
                        {checked ? (
                          <Check
                            className="h-3.5 w-3.5"
                            strokeWidth={2.5}
                            aria-hidden="true"
                          />
                        ) : (
                          <span className="text-xs font-semibold tabular-nums">
                            {idx + 1}
                          </span>
                        )}
                      </span>
                      <span
                        className={`text-sm font-medium ${
                          checked ? "text-ink-muted line-through" : "text-ink"
                        }`}
                      >
                        {step.text}
                      </span>
                    </span>

                    <span className="shrink-0 rounded-full bg-surface-warm px-2.5 py-1 text-xs font-medium text-ink tabular-nums">
                      {step.duration}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {/* Chapter 03: Camera-Off Body Doubling */}
      {chapter.id === "body-doubling" ? (
        <div className="rounded-card border border-border bg-surface p-5">
          <div className="relative aspect-[16/9] w-full overflow-hidden rounded-input border border-border bg-cream">
            <Image
              src={mascot.imageSrc}
              alt={mascot.imageAlt}
              width={640}
              height={360}
              sizes="(max-width: 1024px) 88vw, 520px"
              className="h-full w-full object-cover object-center"
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <p className="font-display text-lg font-semibold text-ink">
              {mascot.name} is sitting beside you
            </p>
            <p className="text-sm text-ink-muted">
              Camera off, {duration.replace("m", "")}-minute quiet focus block
            </p>
          </div>

          <div
            role="group"
            aria-label="Preview focus duration"
            className="mt-4 grid grid-cols-4 gap-2"
          >
            {BODY_DOUBLING_DURATIONS.map((item) => {
              const selected = duration === item;
              return (
                <button
                  key={item}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onSelectDuration(item)}
                  className={`t-press inline-flex min-h-11 items-center justify-center rounded-full text-sm font-semibold tabular-nums ${
                    selected
                      ? "bg-sage-cta text-surface"
                      : "border border-border bg-tint text-ink hover:border-sage"
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Chapter 04: Cozy Room Sanctuary */}
      {chapter.id === "cozy-room" ? (
        <div className="rounded-card border border-border bg-surface p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="relative h-40 w-full shrink-0 overflow-hidden rounded-input border border-border bg-cream sm:h-32 sm:w-36">
              <Image
                src={mascot.imageSrc}
                alt={mascot.imageAlt}
                width={360}
                height={320}
                sizes="(max-width: 640px) 84vw, 144px"
                className="h-full w-full object-cover object-center"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center rounded-full bg-terracotta px-2.5 py-1 text-xs font-semibold text-ink">
                    Lv 3
                  </span>
                  <span className="text-sm font-semibold text-ink">
                    Cozy Sidekick at {mascot.name}&apos;s desk
                  </span>
                </div>
                <span className="text-xs font-semibold tabular-nums text-sage-cta">
                  75 / 100 Bond XP
                </span>
              </div>

              <div
                className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-surface-warm"
                aria-hidden="true"
              >
                <div className="h-full w-3/4 rounded-full bg-sage-cta" />
              </div>

              <p className="mt-3 text-xs text-ink-muted tabular-nums">
                142 minutes focused together, {equippedDecorIds.length} items on desk, zero streaks
              </p>
            </div>
          </div>

          <p className="mt-4 text-xs font-semibold text-ink-muted">
            Tap items to place or remove on {mascot.name}&apos;s desk:
          </p>

          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {COZY_DECOR_ITEMS.map((item) => {
              const equipped = equippedDecorIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={equipped}
                  onClick={() => onToggleDecor(item.id)}
                  className={`t-press flex min-h-11 items-center justify-between gap-2 rounded-input px-3.5 py-2 text-left text-xs font-semibold ${
                    equipped
                      ? "border border-sage bg-tint text-ink"
                      : "border border-border bg-surface-warm text-ink-muted hover:border-sage hover:text-ink"
                  }`}
                >
                  <span className="truncate">{item.label}</span>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] ${
                      equipped
                        ? "bg-sage-cta text-surface"
                        : "bg-surface text-ink-muted"
                    }`}
                  >
                    {equipped ? "On desk" : item.cost}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Chapter 05: Home Screen Desk Buddy Widget */}
      {chapter.id === "desk-widget" ? (
        <div className="rounded-card border border-border bg-surface p-5">
          <div
            role="group"
            aria-label="Preview Desk Buddy widget mood"
            className="flex flex-wrap gap-2"
          >
            {WIDGET_MOODS.map((mood) => {
              const selected = mood.id === widgetMoodId;
              return (
                <button
                  key={mood.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onSelectWidgetMood(mood.id)}
                  className={`t-press inline-flex min-h-11 items-center rounded-full px-4 text-xs font-semibold ${
                    selected
                      ? "bg-sage-cta text-surface"
                      : "border border-border bg-tint text-ink hover:border-sage"
                  }`}
                >
                  {mood.label}
                </button>
              );
            })}
          </div>

          <div
            aria-live="polite"
            className="mt-4 flex flex-col gap-4 rounded-card border border-border bg-tint p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
              <div className="h-32 w-full shrink-0 overflow-hidden rounded-input border border-border bg-cream sm:h-24 sm:w-28">
                <Image
                  src={mascot.imageSrc}
                  alt={mascot.imageAlt}
                  width={280}
                  height={240}
                  sizes="(max-width: 640px) 84vw, 112px"
                  className="h-full w-full object-cover object-center"
                />
              </div>
              <div className="min-w-0">
                <p className="font-display text-lg font-semibold text-ink">
                  {activeMood.headline}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted sm:text-sm">
                  {activeMood.caption}
                </p>
              </div>
            </div>

            <span className="shrink-0 self-start rounded-full bg-sage-cta px-4 py-2 text-xs font-semibold text-surface sm:self-center">
              Start 5 min
            </span>
          </div>
        </div>
      ) : null}

      {/* Chapter 06: Offline Soundscapes & Distraction Parking Lot */}
      {chapter.id === "soundscapes-parking" ? (
        <div className="rounded-card border border-border bg-canvas p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
              <Volume2 className="h-4 w-4 text-sage-cta" aria-hidden="true" />
              <span>Offline Focus Soundscapes</span>
            </span>
            <span className="text-xs text-ink-muted">{activeTrack.note}</span>
          </div>

          <div
            role="group"
            aria-label="Preview offline soundscape tracks"
            className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3"
          >
            {SOUNDSCAPE_TRACKS.map((track) => {
              const selected = track.id === soundId;
              return (
                <button
                  key={track.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onSelectSound(track.id)}
                  className={`t-press flex min-h-11 items-center justify-between gap-2 rounded-full px-3.5 text-xs font-semibold ${
                    selected
                      ? "bg-sage-cta text-surface"
                      : "border border-border bg-surface-warm text-ink hover:border-sage"
                  }`}
                >
                  <span>{track.label}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      track.tier === "Pro"
                        ? "bg-terracotta text-ink"
                        : selected
                        ? "bg-surface/20 text-surface"
                        : "bg-canvas text-ink-muted"
                    }`}
                  >
                    {track.tier}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-col items-start justify-between gap-3 rounded-input border border-border bg-tint px-4 py-3 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-ink-muted">
                Distraction Parking Lot
              </p>
              <p className="mt-0.5 text-sm font-medium text-ink">
                {thoughtParked
                  ? "Parked in Brain Dump. Timer never paused."
                  : "“Remember to check parcel delivery...”"}
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleThoughtParked}
              className="t-press inline-flex min-h-11 shrink-0 items-center justify-center rounded-full border border-sage bg-canvas px-4 text-xs font-semibold text-sage-cta hover:bg-surface-warm"
            >
              {thoughtParked ? "Reset thought" : "Park thought"}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function FeatureWalkthrough() {
  const { votedMascot } = useLandingState();
  const { features, relatabilityAndVote } = landingCopy;

  const activeMascotId: MascotChoice = votedMascot ?? "squirrel";
  const activeMascot =
    relatabilityAndVote.mascots.find((m) => m.id === activeMascotId) ??
    relatabilityAndVote.mascots[0];

  const [activeId, setActiveId] = useState<FeatureChapterItem["id"]>(
    features.chapters[0].id
  );
  const [energyId, setEnergyId] = useState<EnergyLevelId>("foggy");
  const [breakdownTaskId, setBreakdownTaskId] = useState<"room" | "email">(
    "room"
  );
  const [checkedStepIds, setCheckedStepIds] = useState<string[]>(["r1"]);
  const [duration, setDuration] =
    useState<(typeof BODY_DOUBLING_DURATIONS)[number]>("15m");
  const [equippedDecorIds, setEquippedDecorIds] = useState<string[]>([
    "lamp",
    "fern",
  ]);
  const [widgetMoodId, setWidgetMoodId] =
    useState<(typeof WIDGET_MOODS)[number]["id"]>("ready");
  const [soundId, setSoundId] =
    useState<(typeof SOUNDSCAPE_TRACKS)[number]["id"]>("brown");
  const [thoughtParked, setThoughtParked] = useState(false);

  const activeChapter =
    features.chapters.find((c) => c.id === activeId) ?? features.chapters[0];

  function handleToggleStep(stepId: string) {
    setCheckedStepIds((prev) =>
      prev.includes(stepId)
        ? prev.filter((id) => id !== stepId)
        : [...prev, stepId]
    );
  }

  function handleToggleDecor(decorId: string) {
    setEquippedDecorIds((prev) =>
      prev.includes(decorId)
        ? prev.filter((id) => id !== decorId)
        : [...prev, decorId]
    );
  }

  const sharedStageProps = {
    mascot: activeMascot,
    energyId,
    onSelectEnergy: setEnergyId,
    breakdownTaskId,
    onSelectBreakdownTask: setBreakdownTaskId,
    checkedStepIds,
    onToggleStep: handleToggleStep,
    duration,
    onSelectDuration: setDuration,
    equippedDecorIds,
    onToggleDecor: handleToggleDecor,
    widgetMoodId,
    onSelectWidgetMood: setWidgetMoodId,
    soundId,
    onSelectSound: setSoundId,
    thoughtParked,
    onToggleThoughtParked: () => setThoughtParked((prev) => !prev),
  };

  function handleTabKeyDown(
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) {
    const total = features.chapters.length;
    let nextIndex: number | null = null;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      nextIndex = (index + 1) % total;
    } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      nextIndex = (index - 1 + total) % total;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = total - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const nextChapter = features.chapters[nextIndex];
      setActiveId(nextChapter.id);
      const nextButton = document.getElementById(
        `feature-tab-${nextChapter.id}`
      );
      nextButton?.focus();
    }
  }

  return (
    <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
      {/* Left column: 6 numbered hairline chapters (Editorial Service List pattern) */}
      <div
        role="tablist"
        aria-label="Tadstep features"
        aria-orientation="vertical"
        className="divide-y divide-border border-y border-border lg:col-span-5"
      >
        {features.chapters.map((chapter, index) => {
          const isActive = chapter.id === activeId;
          return (
            <div key={chapter.id}>
              <button
                type="button"
                role="tab"
                id={`feature-tab-${chapter.id}`}
                tabIndex={isActive ? 0 : -1}
                aria-selected={isActive}
                aria-controls="feature-walkthrough-stage"
                onClick={() => setActiveId(chapter.id)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
                className={`group flex min-h-14 w-full items-start justify-between gap-4 py-4 text-left transition-colors ${
                  isActive ? "text-ink" : "text-ink-muted hover:text-ink"
                }`}
              >
                <div className="min-w-0">
                  <p
                    className={`font-display text-lg font-medium leading-snug tracking-[-0.01em] transition-transform duration-200 ${
                      isActive ? "text-ink" : "group-hover:translate-x-0.5"
                    }`}
                  >
                    {chapter.title}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                    {chapter.summary}
                  </p>
                </div>

                <span
                  aria-hidden="true"
                  className={`mt-1 shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    isActive
                      ? "bg-sage-cta text-surface"
                      : "bg-canvas text-ink-muted"
                  }`}
                >
                  {isActive ? "Active" : "View"}
                </span>
              </button>

              {/* Inline preview on phones and tablets (< 1024px) */}
              {isActive ? (
                <div className="surface-tier-2 mb-5 rounded-composer border border-border bg-tint p-5 lg:hidden">
                  <FeatureStageContent
                    chapter={chapter}
                    {...sharedStageProps}
                  />
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {/* Right column: Tactile warm interactive stage on desktop */}
      <div
        id="feature-walkthrough-stage"
        role="tabpanel"
        aria-labelledby={`feature-tab-${activeChapter.id}`}
        className="surface-tier-2 hidden rounded-composer border border-border bg-tint p-8 lg:sticky lg:top-24 lg:col-span-7 lg:block"
      >
        <FeatureStageContent chapter={activeChapter} {...sharedStageProps} />
      </div>
    </div>
  );
}
