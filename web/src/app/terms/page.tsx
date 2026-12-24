import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/LegalPageShell";

export const metadata: Metadata = {
  title: "Terms of Service | Tadstep",
  description:
    "Terms of Service for using Tadstep, including our non-medical disclaimer, Tadstep Pro subscription terms, and account deletion policy.",
};

export default function TermsOfServicePage() {
  return (
    <LegalPageShell
      title="Terms of Service"
      lastUpdated="December 24, 2026"
      subtitle="Clear terms covering how Tadstep works, optional Tadstep Pro subscriptions, and your responsibilities when using the service."
      currentPath="/terms"
    >
      <section className="space-y-3">
        <h2 className="font-display text-xl font-medium text-ink">
          1. Agreement to These Terms
        </h2>
        <p>
          By downloading, accessing, or using the Tadstep mobile app or tadstep.app, you agree
          to these Terms of Service and our{" "}
          <Link
            href="/privacy"
            className="font-medium text-sage-cta underline underline-offset-4 hover:text-sage-cta-hover"
          >
            Privacy Policy
          </Link>
          . If you do not agree, please do not use the service.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-medium text-ink">
          2. Non-Medical Disclaimer
        </h2>
        <p>
          Tadstep is a personal productivity and gentle task-initiation companion. It is not a
          medical device, clinical assessment, diagnostic tool, or treatment for ADHD or any
          mental health condition. Nothing inside Tadstep constitutes medical or therapeutic
          advice, and you should consult a qualified healthcare professional for clinical care.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-medium text-ink">
          3. Account Security
        </h2>
        <p>
          When creating an account, provide a valid email address and keep your password
          private. You are responsible for activity that occurs under your account. If you
          suspect unauthorized access, contact{" "}
          <a
            href="mailto:support@tadstep.app"
            className="font-medium text-sage-cta underline underline-offset-4 hover:text-sage-cta-hover"
          >
            support@tadstep.app
          </a>{" "}
          as soon as possible.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-medium text-ink">
          4. Tadstep Pro Subscriptions & Billing
        </h2>
        <p>
          Tadstep offers optional Tadstep Pro auto-renewing subscriptions at{" "}
          <strong className="font-semibold text-ink">$29.99/year</strong> or{" "}
          <strong className="font-semibold text-ink">$4.99/month</strong>, starting with a
          14-day free trial for eligible new subscribers.
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            Subscriptions are billed through your Apple App Store or Google Play account when
            your 14-day free trial ends, unless you cancel at least 24 hours before the trial
            or current billing period ends.
          </li>
          <li>
            Your subscription renews automatically for the same period and price unless
            auto-renewal is turned off in your Apple App Store or Google Play subscription
            settings.
          </li>
          <li>
            You can manage or cancel your subscription anytime directly in your device store
            settings. Billing disputes and refund requests are handled under Apple App Store or
            Google Play policies.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-medium text-ink">
          5. Acceptable Use
        </h2>
        <p>You agree not to misuse Tadstep or interfere with its operation, including by:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Attempting to bypass authentication, rate limits, or subscription checks.</li>
          <li>Automating abusive sign-up or email verification traffic.</li>
          <li>
            Reverse-engineering, copying, or redistributing Tadstep software, illustrations, or
            brand assets without permission.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-medium text-ink">
          6. Termination & Account Deletion
        </h2>
        <p>
          You can stop using Tadstep or permanently delete your account anytime inside Settings
          or via our{" "}
          <Link
            href="/delete-account"
            className="font-medium text-sage-cta underline underline-offset-4 hover:text-sage-cta-hover"
          >
            Account Deletion
          </Link>{" "}
          page. Remember that deleting your Tadstep account does not automatically cancel an
          active Apple App Store or Google Play subscription.
        </p>
        <p>
          We may suspend or terminate access if an account materially violates these Terms or
          poses a security risk to Tadstep or its users.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-medium text-ink">
          7. Disclaimers & Contact
        </h2>
        <p>
          Tadstep is provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis
          without warranties of uninterrupted availability. To the maximum extent permitted by
          law, Tadstep is not liable for indirect, incidental, or consequential damages arising
          from use of the service.
        </p>
        <p>
          Questions about these Terms can be sent anytime to{" "}
          <a
            href="mailto:support@tadstep.app"
            className="font-medium text-sage-cta underline underline-offset-4 hover:text-sage-cta-hover"
          >
            support@tadstep.app
          </a>
          .
        </p>
      </section>
    </LegalPageShell>
  );
}
