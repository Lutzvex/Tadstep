"use client";

import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { landingCopy, type MascotChoice } from "@/content/landingCopy";
import { submitWaitlistSignup } from "@/lib/waitlistClient";
import { useLandingState } from "@/components/LandingStateProvider";

interface WaitlistFormProps {
  variant: "hero" | "closing";
  containerId: string;
  inputId: string;
  label: string;
  placeholder: string;
  ctaLabel: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function WaitlistForm({
  variant,
  containerId,
  inputId,
  label,
  placeholder,
  ctaLabel,
}: WaitlistFormProps) {
  const { votedMascot, selectedPlanInterest } = useLandingState();
  const { relatabilityAndVote, pricingAndFaq } = landingCopy;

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

  const inputRef = useRef<HTMLInputElement>(null);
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
      inputRef.current?.focus();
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
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  const errorId = `${inputId}-error`;
  const isClosing = variant === "closing";

  return (
    <div id={containerId} className="w-full scroll-mt-24">
      {formStatus === "success" || formStatus === "duplicate" ? (
        <div
          role="status"
          aria-live="polite"
          className={`rounded-card border border-sage px-5 py-4 text-left ${
            isClosing ? "bg-canvas" : "bg-surface"
          }`}
        >
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sage-cta text-surface">
              <span
                className="t-success-check"
                data-state="in"
                aria-hidden="true"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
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
                {votedMascot ? ` · Coworker: ${activeMascot.name}` : ""}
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
        <form onSubmit={handleSubmit} noValidate className="text-left">
          <div className={`t-input-wrap ${errorMessage ? "is-error" : ""}`}>
            <label
              htmlFor={inputId}
              className="mb-2 block text-xs font-semibold text-ink-muted"
            >
              {label}
            </label>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
              <div
                ref={inputShellRef}
                className={`t-input flex min-h-13 flex-1 items-center rounded-input border border-border px-4 focus-within:border-sage-cta focus-within:ring-2 focus-within:ring-ink focus-within:ring-offset-2 ${
                  isClosing
                    ? "bg-canvas focus-within:ring-offset-surface"
                    : "bg-surface focus-within:ring-offset-canvas"
                } ${errorMessage ? "is-error" : ""} ${
                  isShaking ? "is-shaking" : ""
                }`}
              >
                <input
                  ref={inputRef}
                  id={inputId}
                  name="email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  placeholder={placeholder}
                  value={email}
                  disabled={formStatus === "submitting"}
                  aria-invalid={Boolean(errorMessage)}
                  aria-describedby={errorId}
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
                className="t-press inline-flex min-h-13 shrink-0 items-center justify-center rounded-full bg-sage-cta px-6 text-sm font-semibold text-surface hover:bg-sage-cta-hover disabled:opacity-75 sm:text-base"
              >
                {formStatus === "submitting" ? "Saving spot..." : ctaLabel}
              </button>
            </div>

            <p
              id={errorId}
              role="alert"
              className="t-error-msg mt-2 min-h-5 pl-1 text-sm font-medium text-error"
            >
              {errorMessage ?? ""}
            </p>
          </div>
        </form>
      )}

      {variant === "hero" &&
        votedMascot &&
        formStatus !== "success" &&
        formStatus !== "duplicate" && (
          <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-sage-cta">
            <Check
              className="h-4 w-4 shrink-0"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>Coworker selected: {activeMascot.title}</span>
          </p>
        )}
    </div>
  );
}
