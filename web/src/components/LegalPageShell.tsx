import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export type LegalPath = "/privacy" | "/terms" | "/delete-account";

interface LegalPageShellProps {
  title: string;
  lastUpdated?: string;
  subtitle?: string;
  currentPath: LegalPath;
  children: ReactNode;
}

const LEGAL_LINKS: readonly { href: LegalPath; label: string }[] = [
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms of Service" },
  { href: "/delete-account", label: "Account Deletion" },
];

export function LegalPageShell({
  title,
  lastUpdated = "December 24, 2026",
  subtitle,
  currentPath,
  children,
}: LegalPageShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-surface"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-40 border-b border-border bg-canvas">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-8">
          <Link
            href="/"
            className="inline-flex min-h-11 shrink-0 items-center gap-2.5 rounded-full text-ink"
          >
            <Image
              src="/tadstep-logo.png"
              alt="Tadstep logo"
              width={32}
              height={32}
              priority
              className="h-8 w-8 shrink-0 object-contain"
            />
            <span className="font-display text-xl font-semibold tracking-[-0.02em] text-ink sm:text-2xl">
              Tadstep
            </span>
          </Link>

          <Link
            href="/"
            className="t-press inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-surface px-4 text-sm font-medium text-ink hover:border-sage"
          >
            <ArrowLeft className="h-4 w-4 text-sage-cta" strokeWidth={1.85} aria-hidden="true" />
            <span>Back to home</span>
          </Link>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-8 sm:py-14"
      >
        <article className="rounded-panel border border-border bg-surface px-6 py-8 sm:px-10 sm:py-12">
          <header className="border-b border-border pb-6">
            <p className="text-xs font-semibold tracking-[0.04em] text-sage-cta uppercase">
              Tadstep Legal
            </p>
            <h1 className="mt-2 font-display text-[clamp(1.85rem,3.4vw,2.5rem)] font-medium leading-[1.15] tracking-[-0.02em] text-ink">
              {title}
            </h1>
            {subtitle ? (
              <p className="mt-3 text-base leading-[1.65] text-ink-muted">
                {subtitle}
              </p>
            ) : null}
            <p className="mt-4 inline-flex items-center rounded-full border border-border bg-surface-warm px-3.5 py-1 text-xs font-medium text-ink-muted">
              Last updated: {lastUpdated}
            </p>
          </header>

          <div className="mt-8 space-y-8 text-[15px] leading-[1.7] text-ink-muted sm:text-base">
            {children}
          </div>
        </article>
      </main>

      <footer className="border-t border-border bg-canvas py-8">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-3 px-4 text-center sm:px-8">
          <nav
            aria-label="Legal navigation"
            className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1"
          >
            {LEGAL_LINKS.map((item) => {
              const isCurrent = item.href === currentPath;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isCurrent ? "page" : undefined}
                  className={
                    isCurrent
                      ? "inline-flex min-h-11 items-center text-sm font-semibold text-ink"
                      : "inline-flex min-h-11 items-center text-sm font-medium text-sage-cta underline underline-offset-4 hover:text-sage-cta-hover"
                  }
                >
                  {item.label}
                </Link>
              );
            })}
            <a
              href="mailto:support@tadstep.app"
              className="inline-flex min-h-11 items-center text-sm font-medium text-sage-cta underline underline-offset-4 hover:text-sage-cta-hover"
            >
              support@tadstep.app
            </a>
          </nav>

          <p className="text-sm text-ink-muted">
            Made with calm energy for easily overwhelmed brains. © 2026 Tadstep.
          </p>
        </div>
      </footer>
    </div>
  );
}
