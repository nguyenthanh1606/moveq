// 404 page for unknown events and ticket links.
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-md px-5 pt-24 text-center">
      <p className="font-mono text-sm text-muted">404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">We couldn&rsquo;t find that.</h1>
      <p className="mt-2 text-muted">The event may have been removed, or the link is incomplete.</p>
      <Link href="/events" className="mt-6 inline-block font-medium underline underline-offset-4">
        Back to events
      </Link>
    </main>
  );
}
