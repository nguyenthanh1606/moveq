// Events list: grouped by day on a vertical timeline, with an Upcoming / Past switch.
import Link from "next/link";
import { ShareButton } from "@/components/share-dialog";
import { Avatar, Cover } from "@/components/ui";
import { getDb } from "@/lib/db";
import { when } from "@/lib/format";
import { listEvents, type EventSummary } from "@/lib/seats";

export const dynamic = "force-dynamic";

export default async function EventsPage({ searchParams }: { searchParams: Promise<{ period?: string }> }) {
  const past = (await searchParams).period === "past";
  const now = new Date();
  const all = listEvents(getDb());
  const events = past
    ? all.filter((e) => new Date(e.starts_at) <= now).reverse()
    : all.filter((e) => new Date(e.starts_at) > now);

  const days: { key: string; iso: string; events: EventSummary[] }[] = [];
  for (const e of events) {
    const key = when(e.starts_at).key;
    if (days.at(-1)?.key === key) days.at(-1)!.events.push(e);
    else days.push({ key, iso: e.starts_at, events: [e] });
  }

  return (
    <main className="mx-auto max-w-[820px] px-5 pt-8 pb-24">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-[2rem] font-semibold tracking-tight">Events</h1>
        <nav aria-label="Period" className="flex rounded-lg bg-black/[0.05] p-0.5 text-sm font-medium">
          {[
            { label: "Upcoming", href: "/events", active: !past },
            { label: "Past", href: "/events?period=past", active: past },
          ].map((t) => (
            <Link
              key={t.label}
              href={t.href}
              aria-current={t.active ? "page" : undefined}
              className={`rounded-md px-3 py-1 transition ${t.active ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink"}`}
            >
              {t.label}
            </Link>
          ))}
        </nav>
      </div>

      {days.length === 0 ? (
        <EmptyState past={past} />
      ) : (
        <ol className="mt-8">
          {days.map((d, i) => (
            <DayGroup key={d.key} iso={d.iso} events={d.events} last={i === days.length - 1} past={past} />
          ))}
        </ol>
      )}
    </main>
  );
}

function DayGroup({ iso, events, last, past }: { iso: string; events: EventSummary[]; last: boolean; past: boolean }) {
  const w = when(iso);
  return (
    <li className="relative grid gap-3 pb-8 md:grid-cols-[140px_1fr] md:gap-0">
      {/* Timeline rail: a dot per day, joined by a dashed line (desktop only). */}
      <span aria-hidden className="absolute top-2.5 left-[147px] hidden size-2 rounded-full bg-faint md:block" />
      {!last && (
        <span
          aria-hidden
          className="absolute top-6 bottom-0 left-[150px] hidden border-l border-dashed border-faint/70 md:block"
        />
      )}
      <h2 className="md:flex md:flex-col md:pt-1">
        <span className="font-semibold">{w.monthDay}</span> <span className="text-muted">{w.weekday}</span>
      </h2>
      <ul className="space-y-3 md:pl-8">
        {events.map((e) => (
          <li key={e.id}>
            <EventCard event={e} past={past} />
          </li>
        ))}
      </ul>
    </li>
  );
}

function EventCard({ event: e, past }: { event: EventSummary; past: boolean }) {
  const w = when(e.starts_at);
  return (
    <article className="group relative flex gap-4 rounded-xl bg-white/80 p-4 ring-1 ring-line transition hover:bg-white hover:shadow-[0_2px_12px_rgba(0,0,0,0.05)]">
      <div className="min-w-0 flex-1">
        <p className="text-sm text-muted">{w.time}</p>
        <h3 className="mt-0.5 text-lg leading-snug font-semibold tracking-tight">
          {/* Stretched link: the whole card is clickable, while the share button stays its own control. */}
          <Link href={`/events/${e.id}`} className="after:absolute after:inset-0 after:rounded-xl">
            {e.title}
          </Link>
        </h3>

        <div className="mt-2 flex items-center gap-2 text-sm text-muted">
          {e.firstNames.length > 0 && (
            <span className="flex -space-x-1">
              {e.firstNames.map((n, i) => (
                <span key={i} className="rounded-full ring-2 ring-white">
                  <Avatar name={n} seed={`${e.id}${i}`} size="sm" />
                </span>
              ))}
            </span>
          )}
          <span>
            {e.taken === 0 ? "No one going yet" : `${e.taken} ${past ? "attended" : "going"}`}
          </span>
        </div>

        <div className="mt-3 flex items-center justify-between">
          {past ? <Badge tone="muted">Ended</Badge> : <SeatsBadge event={e} />}
          <span className="relative z-10 -my-1">
            <ShareButton path={`/events/${e.id}`} title={e.title} variant="icon" />
          </span>
        </div>
      </div>
      <div className="w-[92px] shrink-0 sm:w-[112px]">
        <Cover id={e.id} title={e.title} size="thumb" />
      </div>
    </article>
  );
}

function SeatsBadge({ event: e }: { event: EventSummary }) {
  const left = e.capacity - e.taken;
  if (left <= 0) return <Badge tone="warn">{e.waiting > 0 ? `Full · ${e.waiting} on waitlist` : "Full · join waitlist"}</Badge>;
  if (left <= Math.max(2, Math.ceil(e.capacity * 0.2)))
    return <Badge tone="warn">{left === 1 ? "1 spot left" : `${left} spots left`}</Badge>;
  return <Badge tone="ok">{left} spots left</Badge>;
}

function Badge({ tone, children }: { tone: "ok" | "warn" | "muted"; children: React.ReactNode }) {
  const tones = {
    ok: "bg-emerald-50 text-emerald-700",
    warn: "bg-amber-50 text-amber-700",
    muted: "bg-black/[0.05] text-muted",
  };
  return <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

function EmptyState({ past }: { past: boolean }) {
  return (
    <div className="mt-16 flex flex-col items-center text-center">
      <div className="grid size-14 place-items-center rounded-2xl bg-black/[0.05] text-2xl" aria-hidden>
        🗓
      </div>
      <h2 className="mt-4 text-lg font-semibold">{past ? "No past events" : "No upcoming events"}</h2>
      <p className="mt-1 text-muted">
        {past ? "Events you've hosted will show up here." : "Set one up and share the link — it takes a minute."}
      </p>
      {!past && (
        <Link
          href="/events/new"
          className="mt-5 rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink/85"
        >
          Create event
        </Link>
      )}
    </div>
  );
}
