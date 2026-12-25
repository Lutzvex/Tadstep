import Image from "next/image";
import { landingCopy } from "@/content/landingCopy";
import { DesktopNavCta, MobileNavMenu } from "@/components/NavbarControls";

export function Navbar() {
  const { navbar } = landingCopy;

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-surface"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-40 border-b border-border bg-canvas/95">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-5 sm:gap-4 sm:px-8 lg:px-10">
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

            <DesktopNavCta label={navbar.ctaLabel} href={navbar.ctaHref} />
          </div>

          <MobileNavMenu
            links={navbar.links}
            ctaLabel={navbar.ctaLabel}
            ctaHref={navbar.ctaHref}
          />
        </div>
      </header>
    </>
  );
}
