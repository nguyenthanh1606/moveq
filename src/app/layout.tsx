// Root layout: font, site-wide metadata, top bar and page shell.
import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import { ViewTransition } from "react";
import { SITE_DESCRIPTION, SITE_URL } from "@/lib/site";
import "./globals.css";

const geist = Geist({ subsets: ["latin", "latin-ext", "vietnamese"], variable: "--font-geist" });

export const metadata: Metadata = {
  metadataBase: SITE_URL,
  title: { default: "Seats — events with a fair waitlist", template: "%s · Seats" },
  description: SITE_DESCRIPTION,
  applicationName: "Seats",
  openGraph: { type: "website", siteName: "Seats", description: SITE_DESCRIPTION },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#111113" },
  ],
};

const navLink = "inline-flex h-10 items-center rounded-full px-3 transition";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={geist.variable}>
      <body className="min-h-dvh font-sans">
        <header className="mx-auto flex h-14 max-w-5xl items-center justify-between px-[max(1.25rem,env(safe-area-inset-left))]">
          <Link href="/" className="-ml-2 inline-flex h-10 items-center px-2 font-semibold tracking-tight text-ink/80 hover:text-ink">
            seats<span className="text-faint">*</span>
          </Link>
          <nav className="flex items-center gap-1 text-sm font-medium">
            <Link href="/events" className={`${navLink} text-muted hover:text-ink`}>
              Discover
            </Link>
            <Link
              href="/events/new"
              className={`${navLink} bg-surface/70 px-3.5 text-ink/80 ring-1 ring-ink/10 backdrop-blur hover:bg-surface hover:text-ink`}
            >
              Create event
            </Link>
          </nav>
        </header>
        <ViewTransition>{children}</ViewTransition>
      </body>
    </html>
  );
}
