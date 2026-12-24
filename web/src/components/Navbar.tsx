"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Menu, X } from "lucide-react";
import { landingCopy } from "@/content/landingCopy";

interface NavbarProps {
  onFocusWaitlist: () => void;
}

export function Navbar({ onFocusWaitlist }: NavbarProps) {
  const { navbar } = landingCopy;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  function handleCtaClick(event: React.MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    setMobileMenuOpen(false);
    onFocusWaitlist();
  }

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-surface"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-40 border-b border-border bg-canvas">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-8 lg:px-10">
          <a
            href="#top"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full text-ink sm:gap-2.5 sm:pr-2"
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
              {navbar.brandName}
            </span>
          </a>

          <div className="hidden items-center gap-2 md:flex">
            <nav aria-label="Primary" className="flex items-center gap-1">
              {navbar.links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="inline-flex min-h-11 items-center rounded-full px-3.5 text-sm font-medium text-ink-muted transition-colors hover:text-ink"
                >
                  {link.label}
                </a>
              ))}
            </nav>

            <a
              href={navbar.ctaHref}
              onClick={handleCtaClick}
              className="t-press ml-2 inline-flex min-h-11 items-center justify-center rounded-full bg-sage-cta px-5 text-sm font-semibold text-surface hover:bg-sage-cta-hover"
            >
              {navbar.ctaLabel}
            </a>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 md:hidden">
            <a
              href={navbar.ctaHref}
              onClick={handleCtaClick}
              className="t-press inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-full bg-sage-cta px-3.5 text-xs font-semibold text-surface hover:bg-sage-cta-hover sm:px-4 sm:text-sm"
            >
              {navbar.ctaLabel}
            </a>

            <button
              ref={menuButtonRef}
              type="button"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-menu"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="t-press inline-flex min-h-11 items-center gap-1 whitespace-nowrap rounded-full border border-border bg-surface px-3 text-xs font-medium text-ink hover:border-sage sm:gap-1.5 sm:px-3.5"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Menu
                  className="h-4 w-4"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              )}
              <span>{mobileMenuOpen ? "Close" : "Menu"}</span>
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            id="mobile-nav-menu"
            aria-label="Mobile navigation"
            className="border-t border-border bg-surface px-5 py-3 md:hidden"
          >
            <ul className="flex flex-col gap-1">
              {navbar.links.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex min-h-11 items-center rounded-2xl px-3 text-base font-medium text-ink hover:bg-canvas"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </header>
    </>
  );
}
