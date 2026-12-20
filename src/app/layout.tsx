// Root layout: fonts, top bar and page shell.
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geist = Geist({ subsets: ["latin", "latin-ext", "vietnamese"], variable: "--font-geist" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

export const metadata: Metadata = {
  title: "Seats",
  description: "Small events with limited seats and a fair waitlist.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} ${geistMono.variable}`}>
      <body className="min-h-dvh font-sans">
        <header className="mx-auto flex h-14 max-w-5xl items-center justify-between px-5">
          <Link href="/" className="font-semibold tracking-tight text-ink/80 hover:text-ink">
            seats<span className="text-faint">*</span>
          </Link>
          <nav className="flex items-center gap-1 text-sm font-medium">
            <Link href="/events" className="rounded-full px-3 py-1.5 text-muted transition hover:text-ink">
              Discover
            </Link>
            <Link
              href="/events/new"
              className="rounded-full bg-surface/70 px-3.5 py-1.5 text-ink/80 ring-1 ring-ink/10 backdrop-blur hover:bg-surface hover:text-ink"
            >
              Create event
            </Link>
          </nav>
        </header>
        {children}
      </body>
    </html>
  );
}
