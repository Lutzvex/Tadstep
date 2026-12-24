import type { Metadata } from "next";
import { Mail } from "lucide-react";
import { LegalPageShell } from "@/components/LegalPageShell";

export const metadata: Metadata = {
  title: "Delete Your Account | Tadstep",
  description:
    "Step-by-step instructions to permanently delete your Tadstep account and associated data in the app or by email request.",
};

export default function DeleteAccountPage() {
  return (
    <LegalPageShell
      title="Delete Your Tadstep Account"
      lastUpdated="December 24, 2026"
      subtitle="You can permanently delete your Tadstep account and associated data directly inside the mobile app or by requesting deletion via email."
      currentPath="/delete-account"
    >
      <section className="space-y-4">
        <h2 className="font-display text-xl font-medium text-ink">
          Option 1: Delete Immediately Inside the Tadstep App
        </h2>
        <p>
          If you have Tadstep installed on your iPhone or Android device, you can permanently
          delete your account immediately in a few taps:
        </p>
        <ol className="list-decimal space-y-2.5 rounded-card border border-border bg-surface-warm px-7 py-5 text-ink">
          <li>
            Open <strong className="font-semibold">Tadstep</strong> and make sure you are
            signed in to the account you want to remove.
          </li>
          <li>
            Tap the <strong className="font-semibold">Room</strong> tab in the bottom
            navigation bar.
          </li>
          <li>
            Tap the <strong className="font-semibold">Settings</strong> gear icon in the
            top-right corner.
          </li>
          <li>
            Scroll to <strong className="font-semibold">Support, Legal &amp; Data</strong> and
            tap <strong className="font-semibold">Delete account &amp; local data</strong>.
          </li>
          <li>
            Read the confirmation summary, tap <strong className="font-semibold">Continue</strong>,
            and tap <strong className="font-semibold">Delete everything</strong> to confirm.
          </li>
        </ol>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-medium text-ink">
          What Data Is Permanently Deleted
        </h2>
        <p>
          When your deletion is processed, the following data is permanently removed and cannot
          be recovered:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Your Tadstep authentication account (Supabase Auth user record).</li>
          <li>Your registered email address and full name or username.</li>
          <li>Any verification OTP records associated with your email address.</li>
          <li>
            All local on-device tasks, focus session history, Acorn balances, Cozy Room
            unlocks, and sensory or onboarding preferences.
          </li>
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-xl font-medium text-ink">
          Option 2: Request Deletion Without the App Installed
        </h2>
        <p>
          If you already uninstalled Tadstep or cannot sign in on your device, send an email
          from the address linked to your Tadstep account to{" "}
          <a
            href="mailto:support@tadstep.app?subject=Tadstep%20Account%20Deletion%20Request"
            className="font-medium text-sage-cta underline underline-offset-4 hover:text-sage-cta-hover"
          >
            support@tadstep.app
          </a>{" "}
          with the subject line{" "}
          <strong className="font-semibold text-ink">
            Tadstep Account Deletion Request
          </strong>
          . We verify ownership and permanently complete email deletion requests within{" "}
          <strong className="font-semibold text-ink">7 days</strong>.
        </p>

        <div>
          <a
            href="mailto:support@tadstep.app?subject=Tadstep%20Account%20Deletion%20Request"
            className="t-press inline-flex min-h-11 items-center gap-2 rounded-full bg-sage-cta px-5 text-sm font-semibold text-surface hover:bg-sage-cta-hover"
          >
            <Mail className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
            <span>Email support@tadstep.app</span>
          </a>
        </div>
      </section>

      <section className="space-y-3 rounded-card border border-border bg-surface-warm p-5">
        <h2 className="font-display text-lg font-medium text-ink">
          Important Note About Store Subscriptions
        </h2>
        <p className="text-sm leading-[1.65] text-ink">
          Deleting your Tadstep account removes your account and data, but it does not
          automatically cancel an active Apple App Store or Google Play subscription. To stop
          future renewals, cancel your Tadstep Pro subscription directly in your Apple Account
          Subscriptions (iOS Settings) or Google Play Payments &amp; Subscriptions settings.
        </p>
      </section>
    </LegalPageShell>
  );
}
