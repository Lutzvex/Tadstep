import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/LegalPageShell";

export const metadata: Metadata = {
  title: "Privacy Policy | Tadstep",
  description:
    "How Tadstep collects, stores, protects, and deletes personal data across our mobile app and early access website.",
};

export default function PrivacyPolicyPage() {
  return (
    <LegalPageShell
      title="Privacy Policy"
      lastUpdated="December 24, 2026"
      subtitle="Plain-language details on what Tadstep stores, which service providers help run the app, and how to delete your data anytime."
      currentPath="/privacy"
    >
      <section className="space-y-3">
        <h2 className="font-display text-xl font-medium text-ink">
          1. Local-First, Non-Medical Design
        </h2>
        <p>
          Tadstep is a personal productivity and task-initiation companion built for easily
          overwhelmed brains. It is not a medical device, does not provide clinical ADHD
          diagnosis or healthcare treatment, and never accesses your camera or microphone.
        </p>
        <p>
          We do not sell your personal data and we do not run third-party behavioral ad
          trackers inside the Tadstep app.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-medium text-ink">
          2. Information We Collect
        </h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="font-semibold text-ink">Account details:</strong> When you
            create a Tadstep account, we collect your email address and full name or username
            to verify your email and maintain your account.
          </li>
          <li>
            <strong className="font-semibold text-ink">Waitlist details:</strong> If you join
            early access on tadstep.app, we store your email address along with any optional
            coworker vote or plan interest you choose to share.
          </li>
          <li>
            <strong className="font-semibold text-ink">
              On-device focus and preference data:
            </strong>{" "}
            Your focus sessions, tasks, Acorn rewards, Cozy Room unlocks, onboarding quiz
            answers, energy settings, and sensory preferences are stored locally on your device
            in SQLite and local key-value storage.
          </li>
          <li>
            <strong className="font-semibold text-ink">
              Optional AI micro-step requests:
            </strong>{" "}
            When you use online micro-step breakdowns, only the single task title you type is
            sent to generate short action steps. Offline presets and cached breakdowns stay on
            your device.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-medium text-ink">
          3. Infrastructure & Service Providers
        </h2>
        <p>
          Tadstep relies on a small set of trusted infrastructure processors to deliver core
          account and billing functionality:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="font-semibold text-ink">Supabase:</strong> Provides user
            authentication, database storage for waitlist sign-ups, and server-side Edge
            Functions.
          </li>
          <li>
            <strong className="font-semibold text-ink">Resend:</strong> Sends transactional
            6-digit email verification (OTP) codes during account registration.
          </li>
          <li>
            <strong className="font-semibold text-ink">
              Apple App Store, Google Play, and RevenueCat:
            </strong>{" "}
            Process optional Tadstep Pro subscriptions, free trials, receipts, and subscription
            status without sharing your payment card numbers with Tadstep.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-medium text-ink">
          4. Data Retention & Permanent Deletion Rights
        </h2>
        <p>
          We keep your account record only while your account remains active. Temporary email
          verification codes expire automatically after 10 minutes and are cleared when your
          account is deleted. On-device focus logs and tasks remain on your phone until you
          delete them or remove the app.
        </p>
        <p>
          You can permanently delete your Tadstep account and all associated local data anytime
          from inside the app or by following the instructions on our{" "}
          <Link
            href="/delete-account"
            className="font-medium text-sage-cta underline underline-offset-4 hover:text-sage-cta-hover"
          >
            Account Deletion
          </Link>{" "}
          page.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-medium text-ink">
          5. Children&apos;s Privacy
        </h2>
        <p>
          Tadstep is not intended for children under 13 (or the applicable digital consent age
          in your country), and we do not knowingly collect personal information from children.
          If you believe a child has created an account or submitted an email address, contact{" "}
          <a
            href="mailto:support@tadstep.app"
            className="font-medium text-sage-cta underline underline-offset-4 hover:text-sage-cta-hover"
          >
            support@tadstep.app
          </a>{" "}
          and we will delete the data promptly.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-medium text-ink">
          6. Changes & Contact
        </h2>
        <p>
          We may update this Privacy Policy as Tadstep evolves. When we make material updates,
          we revise the &ldquo;Last updated&rdquo; date at the top of this page. For privacy
          questions or data requests, email{" "}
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
