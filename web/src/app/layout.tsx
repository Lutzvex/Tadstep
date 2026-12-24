import type { Metadata } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-fraunces",
  axes: ["SOFT", "WONK", "opsz"],
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-plus-jakarta-sans",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://tadstep.app"),
  title: "Tadstep | Zero-camera ADHD body doubling & 1-tap micro-step companion",
  description:
    "Shrink overwhelming tasks into tiny 2-minute starts and sit quietly beside a desk companion until done. Join the Tadstep early access waitlist for iOS and Android.",
  openGraph: {
    title: "Tadstep | Zero-camera ADHD body doubling & 1-tap micro-step companion",
    description:
      "Shrink overwhelming tasks into tiny 2-minute starts and sit quietly beside a desk companion until done. Join the Tadstep early access waitlist for iOS and Android.",
    url: "https://tadstep.app",
    siteName: "Tadstep",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Tadstep | Zero-camera ADHD body doubling & 1-tap micro-step companion",
    description:
      "Shrink overwhelming tasks into tiny 2-minute starts and sit quietly beside a desk companion until done.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${plusJakartaSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-canvas text-ink font-sans">
        {children}
      </body>
    </html>
  );
}
