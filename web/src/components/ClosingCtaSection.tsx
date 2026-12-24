"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Check } from "lucide-react";
import {
  landingCopy,
  type MascotChoice,
  type PlanInterest,
} from "@/content/landingCopy";
import { submitWaitlistSignup } from "@/lib/waitlistClient";

interface ClosingCtaSectionProps {
  votedMascot: MascotChoice | null;
  selectedPlanInterest: PlanInterest | null;
  closingEmailInputRef: React.RefObject<HTMLInputElement | null>;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ClosingCtaSection({
  votedMascot,
  selectedPlanInterest,
  closingEmailInputRef,
}: ClosingCtaSectionProps) {
  const { closingAndFooter, relatabilityAndVote, pricingAndFaq } = landingCopy;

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

  const inputShellRef = useRef<HTMLDivElement>(null);
  const shakeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
    };
  }, []);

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
      closingEmailInputRef.current?.focus();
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
    requestAnimationFrame(() => closingEmailInputRef.current?.focus());
  }

  return (
    <>
      <section className="bg-canvas pb-14 sm:pb-20">
        <div className="mx-auto max-w-5xl px-5 sm:px-8 lg:px-10">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-panel border border-border bg-surface-warm px-6 py-10 text-center sm:px-12 sm:py-14 lg:py-16"
          >
            <div className="relative mx-auto h-36 w-36 overflow-hidden rounded-card border border-border bg-[#F9F5EA] sm:h-44 sm:w-44">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeMascot.id}
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full w-full"
                >
                  <Image
                    src={activeMascot.imageSrc}
                    alt={activeMascot.imageAlt}
                    width={1024}
                    height={1024}
                    sizes="(max-width: 640px) 144px, 176px"
                    className="h-full w-full object-cover object-center"
                  />
                </motion.div>
              </AnimatePresence>
            </div>

            <h2 className="mx-auto mt-6 max-w-[18ch] font-display text-[clamp(1.75rem,3.2vw,2.625rem)] font-medium leading-[1.12] tracking-[-0.02em] text-ink">
              {closingAndFooter.heading}
            </h2>

            <p className="mx-auto mt-3.5 max-w-[46ch] text-base leading-[1.65] text-ink-muted">
              {closingAndFooter.subheadline}
            </p>

            {(votedMascot || selectedPlan) &&
              formStatus !== "success" &&
              formStatus !== "duplicate" && (
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                {votedMascot && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-ink">
                    <Check
                      className="h-3.5 w-3.5 text-sage-cta"
                      strokeWidth={2.25}
                      aria-hidden="true"
                    />
                    <span>Coworker: {activeMascot.title}</span>
                  </span>
                )}
                {selectedPlan && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-ink">
                    <Check
                      className="h-3.5 w-3.5 text-sage-cta"
                      strokeWidth={2.25}
                      aria-hidden="true"
                    />
                    <span>
                      Plan: {selectedPlan.name} ({selectedPlan.price}
                      {selectedPlan.cadence})
                    </span>
                  </span>
                )}
              </div>
            )}

            <div
              id="closing-waitlist-form"
              className="mx-auto mt-7 max-w-lg scroll-mt-24 text-left"
            >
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
                        {formStatus === "duplicate"
                          ? "Already saved for"
                          : "Saved for"}{" "}
                        {email.trim().toLowerCase()}
                        {votedMascot ? ` · Coworker: ${activeMascot.title}` : ""}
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
                    <label htmlFor="closing-waitlist-email" className="sr-only">
                      Email address
                    </label>

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
                      <div
                        ref={inputShellRef}
                        className={`t-input flex min-h-12 flex-1 items-center rounded-full border border-border bg-surface px-5 focus-within:border-sage-cta focus-within:ring-2 focus-within:ring-ink focus-within:ring-offset-2 focus-within:ring-offset-surface-warm ${
                          errorMessage ? "is-error" : ""
                        } ${isShaking ? "is-shaking" : ""}`}
                      >
                        <input
                          ref={closingEmailInputRef}
                          id="closing-waitlist-email"
                          name="email"
                          type="email"
                          autoComplete="email"
                          inputMode="email"
                          placeholder={closingAndFooter.emailPlaceholder}
                          value={email}
                          disabled={formStatus === "submitting"}
                          aria-invalid={Boolean(errorMessage)}
                          aria-describedby="closing-waitlist-error"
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
                          : closingAndFooter.ctaLabel}
                      </button>
                    </div>

                    <p
                      id="closing-waitlist-error"
                      role="alert"
                      className="t-error-msg mt-2 min-h-5 pl-2 text-sm font-medium text-error"
                    >
                      {errorMessage ?? ""}
                    </p>
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      <footer className="border-t border-border bg-canvas py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-center gap-2.5 px-5 text-center sm:px-8 lg:px-10">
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
              {landingCopy.navbar.brandName}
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
