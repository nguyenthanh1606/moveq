// Instant fallback shown while a dynamic page streams in, so clicks respond immediately.
export default function Loading() {
  return (
    <main aria-busy className="mx-auto max-w-5xl px-5 py-10">
      <div className="h-9 w-56 animate-pulse rounded-lg bg-ink/5" />
      <div className="mt-4 h-5 w-80 max-w-full animate-pulse rounded bg-ink/5" />
      <div className="mt-10 grid gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-2xl bg-ink/5" />
        ))}
      </div>
    </main>
  );
}
