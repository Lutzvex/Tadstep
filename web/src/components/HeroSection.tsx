"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Check } from "lucide-react";
import {
  landingCopy,
  type MascotChoice,
  type PlanInterest,
} from "@/content/landingCopy";
import { submitWaitlistSignup } from "@/lib/waitlistClient";

interface HeroSectionProps {
  votedMascot: MascotChoice | null;
  selectedPlanInterest: PlanInterest | null;
  emailInputRef: React.RefObject<HTMLInputElement | null>;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TIMER_RADIUS = 48;
const TIMER_CIRCUMFERENCE = 2 * Math.PI * TIMER_RADIUS;

export function HeroSection({
  votedMascot,
  selectedPlanInterest,
  emailInputRef,
}: HeroSectionProps) {
  const { hero, relatabilityAndVote, pricingAndFaq } = landingCopy;

  const activeMascotId: MascotChoice = votedMascot ?? "squirrel";
  const activeMascot =
    relatabilityAndVote.mascots.find((m) => m.id === activeMascotId) ??
    relatabilityAndVote.mascots[0];

  const selectedPlan = selectedPlanInterest
    ? pricingAndFaq.plans.find((p) => p.id === selectedPlanInterest)
    : null;

  const [email, setEmail] = useState("");
  const [formStatus, setFormStatus] = useState<
    "idle" | "submitting" | "success" | "duplicate"
  >("idle");
  const [confirmationMessage, setConfirmationMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isShaking, setIsShaking] = useState(false);

  const [extraMinutes, setExtraMinutes] = useState(0);
  const [sessionDoneEarly, setSessionDoneEarly] = useState(false);

  const inputShellRef = useRef<HTMLDivElement>(null);
  const shakeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
    };
  }, []);

  const displayedMinutes = 14 + extraMinutes;
  const displayedTimer = `${displayedMinutes}:20`;
  const progressFraction = Math.min(0.92, (displayedMinutes + 0.33) / 30);
  const strokeDashoffset = TIMER_CIRCUMFERENCE * (1 - progressFraction);

  function triggerShake() {
    setIsShaking(false);
    const el = inputShellRef.current;
    if (el) {
      void el.offsetWidth;
    }
    setIsShaking(true);
    if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
    shakeTimerRef.current = setTimeout(() => setIsShaking(false), 300);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = email.trim();

    if (!trimmed || !EMAIL_PATTERN.test(trimmed)) {
      setErrorMessage(
        "Please enter a valid email address (for example, you@example.com)."
      );
      triggerShake();
      emailInputRef.current?.focus();
      return;
    }

    setErrorMessage(null);
    setFormStatus("submitting");

    const result = await submitWaitlistSignup({
      email: trimmed,
      votedMascot,
      selectedPlanInterest,
    });

    if (!result.ok) {
      setFormStatus("idle");
      setErrorMessage(result.error);
      triggerShake();
      return;
    }

    setConfirmationMessage(result.message);
    setFormStatus(result.alreadyJoined ? "duplicate" : "success");
  }

  function handleResetForm() {
    setFormStatus("idle");
    setConfirmationMessage("");
    setErrorMessage(null);
    setEmail("");
    requestAnimationFrame(() => emailInputRef.current?.focus());
  }

  function handleAddFiveMinutes() {
    setSessionDoneEarly(false);
    setExtraMinutes((prev) => (prev >= 15 ? 0 : prev + 5));
  }

  return (
    <section
      id="top"
      className="relative bg-canvas pt-10 pb-16 sm:pt-14 sm:pb-20 lg:pt-16 lg:pb-24"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-5 sm:px-8 lg:grid-cols-12 lg:gap-12 lg:px-10">
        <div className="lg:col-span-7">
          <p className="text-sm font-medium text-sage-cta">{hero.eyebrow}</p>

          <h1 className="mt-4 max-w-[15ch] font-display text-[clamp(2.25rem,4.5vw,3.5rem)] font-medium leading-[1.1] tracking-[-0.02em] text-ink">
            {hero.headline}
          </h1>

          <p className="mt-5 max-w-[49ch] text-base leading-[1.65] text-ink-muted sm:text-lg">
            {hero.subheadline}
          </p>

          <div id="waitlist-form" className="mt-8 max-w-lg scroll-mt-24">
            {formStatus === "success" || formStatus === "duplicate" ? (
              <div
                role="status"
                aria-live="polite"
                className="rounded-card border border-sage bg-surface px-5 py-4"
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sage-cta text-surface">
                    <span
                      className="t-success-check"
                      data-state="in"
                      aria-hidden="true"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 16 16"
                        fill="none"
                      >
                        <path
                          d="M3.5 8.5L6.5 11.5L12.5 5"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium leading-relaxed text-ink sm:text-base">
                      {confirmationMessage}
                    </p>
                    <p className="mt-1 text-xs text-ink-muted">
                      {formStatus === "duplicate" ? "Already saved for" : "Saved for"}{" "}
                      {email.trim().toLowerCase()}
                      {votedMascot
                        ? ` · Coworker pick: ${activeMascot.title}`
                        : ""}
                      {selectedPlan ? ` · Plan: ${selectedPlan.name}` : ""}
                    </p>
                    <button
                      type="button"
                      onClick={handleResetForm}
                      className="mt-2 inline-flex min-h-11 items-center text-xs font-semibold text-sage-cta underline underline-offset-4 hover:text-sage-cta-hover"
                    >
                      Use a different email
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate>
                <div
                  className={`t-input-wrap ${errorMessage ? "is-error" : ""}`}
                >
                  <label htmlFor="hero-waitlist-email" className="sr-only">
                    Email address
                  </label>

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
                    <div
                      ref={inputShellRef}
                      className={`t-input flex min-h-12 flex-1 items-center rounded-full border border-border bg-surface px-5 focus-within:border-sage-cta focus-within:ring-2 focus-within:ring-ink focus-within:ring-offset-2 focus-within:ring-offset-canvas ${
                        errorMessage ? "is-error" : ""
                      } ${isShaking ? "is-shaking" : ""}`}
                    >
                      <input
                        ref={emailInputRef}
                        id="hero-waitlist-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        inputMode="email"
                        placeholder={hero.emailPlaceholder}
                        value={email}
                        disabled={formStatus === "submitting"}
                        aria-invalid={Boolean(errorMessage)}
                        aria-describedby="hero-waitlist-error"
                        onChange={(event) => {
                          setEmail(event.target.value);
                          if (errorMessage) setErrorMessage(null);
                        }}
                        className="w-full bg-transparent py-2.5 text-base text-ink placeholder:text-ink-muted focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={formStatus === "submitting"}
                      className="t-press inline-flex min-h-12 shrink-0 items-center justify-center rounded-full bg-sage-cta px-6 text-sm font-semibold text-surface hover:bg-sage-cta-hover disabled:opacity-75 sm:text-base"
                    >
                      {formStatus === "submitting"
                        ? "Saving spot..."
                        : hero.ctaLabel}
                    </button>
                  </div>

                  <p
                    id="hero-waitlist-error"
                    role="alert"
                    className="t-error-msg mt-2 min-h-5 pl-2 text-sm font-medium text-error"
                  >
                    {errorMessage ?? ""}
                  </p>
                </div>
              </form>
            )}

            <p className="mt-1.5 text-sm text-ink-muted">{hero.microcopy}</p>

            {votedMascot &&
              formStatus !== "success" &&
              formStatus !== "duplicate" && (
              <p className="mt-2.5 inline-flex items-center gap-1.5 text-sm font-medium text-sage-cta">
                <Check
                  className="h-4 w-4 shrink-0"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <span>Coworker vote selected: {activeMascot.title}</span>
              </p>
            )}
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="relative mx-auto w-full max-w-[392px] rounded-panel border border-border bg-surface-warm p-5 sm:p-7">
            <div
              className="mx-auto w-full max-w-[310px] rounded-[42px] bg-ink p-[10px] shadow-[0_24px_48px_-24px_rgba(46,38,32,0.28)]"
              aria-label="Tadstep active focus session preview"
            >
              <div className="overflow-hidden rounded-[33px] bg-[#F9F5EA] px-4 pt-3 pb-4 text-ink">
                <div className="flex items-center justify-between px-1 text-[11px] font-semibold text-ink">
                  <span>9:41</span>
                  <span
                    className="h-4 w-20 rounded-full bg-ink"
                    aria-hidden="true"
                  />
                  <span className="text-[10px] font-medium text-ink-muted">
                    Focus
                  </span>
                </div>

                <div className="mt-3 flex items-center justify-between px-1">
                  <span className="text-xs font-medium text-ink-muted">
                    Sitting beside you
                  </span>
                  <span className="text-xs font-semibold text-sage-cta">
                    {activeMascot.title}
                  </span>
                </div>

                <div className="mt-2.5 flex justify-center">
                  <div className="relative flex h-[112px] w-[112px] items-center justify-center">
                    <svg
                      width="112"
                      height="112"
                      viewBox="0 0 112 112"
                      className="-rotate-90"
                      aria-hidden="true"
                    >
                      <circle
                        cx="56"
                        cy="56"
                        r={TIMER_RADIUS}
                        fill="none"
                        stroke="#E8DFD3"
                        strokeWidth="6"
                      />
                      <circle
                        cx="56"
                        cy="56"
                        r={TIMER_RADIUS}
                        fill="none"
                        stroke="#6B8E76"
                        strokeWidth="6"
                        strokeLinecap="round"
                        strokeDasharray={TIMER_CIRCUMFERENCE}
                        strokeDashoffset={
                          sessionDoneEarly ? 0 : strokeDashoffset
                        }
                        className="transition-[stroke-dashoffset] duration-300 ease-out"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="font-display text-2xl font-semibold tabular-nums leading-none text-ink">
                        {sessionDoneEarly ? "Done" : displayedTimer}
                      </span>
                      <span className="mt-1 text-[11px] font-medium text-ink-muted">
                        {sessionDoneEarly ? "+1 acorn" : "quiet timer"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="relative mx-auto mt-1.5 aspect-[5/4] w-full max-w-[238px] overflow-hidden rounded-2xl bg-[#F9F5EA]">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={activeMascot.id}
                      initial={{ opacity: 0, scale: 0.97 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.97 }}
                      transition={{
                        duration: 0.25,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="h-full w-full"
                    >
                      <Image
                        src={activeMascot.imageSrc}
                        alt={activeMascot.imageAlt}
                        width={1024}
                        height={1024}
                        priority
                        fetchPriority="high"
                        sizes="240px"
                        className="h-full w-full object-cover object-center"
                      />
                    </motion.div>
                  </AnimatePresence>
                </div>

                <div
                  aria-live="polite"
                  className="mt-2 rounded-2xl border border-border bg-surface px-3.5 py-2.5 text-center"
                >
                  <p className="text-[13px] leading-[1.45] text-ink">
                    {sessionDoneEarly
                      ? "Showing up counts. +1 acorn tucked away for your desk."
                      : `“${hero.phonePreview.speechBubble}”`}
                  </p>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  {sessionDoneEarly ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSessionDoneEarly(false);
                        setExtraMinutes(0);
                      }}
                      className="t-press col-span-2 inline-flex min-h-11 items-center justify-center rounded-full border border-sage bg-surface px-4 text-xs font-semibold text-sage-cta hover:bg-canvas"
                    >
                      Reset session preview
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setSessionDoneEarly(true)}
                        className="t-press inline-flex min-h-11 items-center justify-center rounded-full border border-border bg-surface px-3 text-xs font-semibold text-ink hover:border-sage"
                      >
                        {hero.phonePreview.doneEarlyLabel}
                      </button>
                      <button
                        type="button"
                        onClick={handleAddFiveMinutes}
                        className="t-press inline-flex min-h-11 items-center justify-center rounded-full bg-sage-cta px-3 text-xs font-semibold text-surface hover:bg-sage-cta-hover"
                      >
                        {hero.phonePreview.addFiveMinLabel}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
