"use client";

import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import type { NavLinkItem } from "@/content/landingCopy";
import { useLandingState } from "@/components/LandingStateProvider";

interface DesktopNavCtaProps {
  label: string;
  href: string;
}

export function DesktopNavCta({ label, href }: DesktopNavCtaProps) {
  const { focusWaitlistForm } = useLandingState();

  return (
    <a
      href={href}
      onClick={(event) => {
        event.preventDefault();
        focusWaitlistForm("hero");
      }}
      className="t-press ml-2 inline-flex min-h-11 items-center justify-center rounded-full bg-sage-cta px-5 text-sm font-semibold text-surface hover:bg-sage-cta-hover"
    >
      {label}
    </a>
  );
}

interface MobileNavMenuProps {
  links: readonly NavLinkItem[];
  ctaLabel: string;
  ctaHref: string;
}

export function MobileNavMenu({
  links,
  ctaLabel,
  ctaHref,
}: MobileNavMenuProps) {
  const { focusWaitlistForm } = useLandingState();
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

  return (
    <div className="flex shrink-0 items-center gap-2 md:hidden">
      <a
        href={ctaHref}
        onClick={(event) => {
          event.preventDefault();
          setMobileMenuOpen(false);
          focusWaitlistForm("hero");
        }}
        className="t-press inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-full bg-sage-cta px-3.5 text-xs font-semibold text-surface hover:bg-sage-cta-hover sm:px-4 sm:text-sm"
      >
        {ctaLabel}
      </a>

      <button
        ref={menuButtonRef}
        type="button"
        aria-expanded={mobileMenuOpen}
        aria-controls="mobile-nav-menu"
        onClick={() => setMobileMenuOpen((prev) => !prev)}
        className="t-press inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-surface-warm px-3.5 text-xs font-semibold text-ink hover:border-sage sm:text-sm"
      >
        {mobileMenuOpen ? (
          <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        ) : (
          <Menu className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        )}
        <span>{mobileMenuOpen ? "Close" : "Menu"}</span>
      </button>

      {mobileMenuOpen ? (
        <nav
          id="mobile-nav-menu"
          aria-label="Mobile navigation"
          className="surface-tier-2 absolute top-full right-0 left-0 border-b border-border bg-surface px-5 py-3"
        >
          <ul className="flex flex-col gap-1">
            {links.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-11 items-center rounded-input px-3 text-base font-medium text-ink hover:bg-canvas"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </div>
  );
}
