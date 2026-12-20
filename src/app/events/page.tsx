// Discover page: soonest events up top, then every event on a dated timeline with an Upcoming / Past switch.
import type { Metadata } from "next";
import Link from "next/link";
import { ShareButton } from "@/components/share-dialog";
import { Avatar, Cover } from "@/components/ui";
import { getDb } from "@/lib/db";
import { relativeWhen, when } from "@/lib/format";
import { readMine } from "@/lib/mine";
import { getTicket, listEvents, type EventSummary, type Ticket } from "@/lib/seats";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Discover events",
  description: "Browse upcoming small events with limited seats. Grab a seat while it's open, or join the fair waitlist.",
  alternates: { canonical: "/events" },
};

export default async function EventsPage({ searchParams }: { searchParams: Promise<{ period?: string }> }) {
  const past = (await searchParams).period === "past";
  const now = new Date();
  const db = await getDb();
  const all = await listEvents(db);
  const byStart = (a: { starts_at: string }, b: { starts_at: string }) => a.starts_at.localeCompare(b.starts_at);
  const myTickets = (
    await Promise.all((await readMine("tickets")).map(async (token) => ({ token, ticket: await getTicket(db, token) })))
  )
    .filter((t): t is { token: string; ticket: Ticket } => !!t.ticket && t.ticket.status !== "cancelled")
    .sort((a, b) => byStart(a.ticket.event, b.ticket.event));
  const hostedIds = await readMine("hosted");
  const hosted = all.filter((e) => hostedIds.includes(e.id));
  const events = past
    ? all.filter((e) => new Date(e.starts_at) <= now).reverse()
    : all.filter((e) => new Date(e.starts_at) > now);

  const days: { key: string; iso: string; events: EventSummary[] }[] = [];
  for (const e of events) {
    const key = when(e.starts_at).key;
    if (days.at(-1)?.key === key) days.at(-1)!.events.push(e);
    else days.push({ key, iso: e.starts_at, events: [e] });
  }

  // Featured = the next few events that still take sign-ups, soonest first.
  const featured = past ? [] : events.slice(0, 4);

  return (
    <main className="mx-auto max-w-[820px] px-5 pt-10 pb-24">
      <h1 className="text-[2rem] font-semibold tracking-tight">Discover events</h1>
      <p className="reveal mt-2 max-w-xl text-lg text-muted">
        Small meetups with real seats. Grab one while it&rsquo;s open, or join the line — it moves on its own.
      </p>

      {(myTickets.length > 0 || hosted.length > 0) && (
        <section className="mt-12 grid gap-8 border-b border-line pb-10 sm:grid-cols-2" aria-label="Yours">
          {myTickets.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold tracking-tight">Your tickets</h2>
              <ul className="mt-4 space-y-4">
                {myTickets.map(({ token, ticket }) => (
                  <li key={token}>
                    <MineRow
                      href={`/t/${token}`}
                      event={ticket.event}
                      now={now}
                      note={ticket.status === "confirmed" ? "Confirmed" : `Waitlist #${ticket.position}`}
                      warn={ticket.status !== "confirmed"}
                    />
                  </li>
                ))}
              </ul>
            </div>
          )}
          {hosted.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold tracking-tight">Your events</h2>
              <ul className="mt-4 space-y-4">
                {hosted.map((e) => (
                  <li key={e.id}>
                    <MineRow
                      href={`/events/${e.id}`}
                      event={e}
                      now={now}
                      note={`${e.taken} / ${e.capacity} going${e.waiting ? ` · ${e.waiting} waiting` : ""}`}
                    />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {featured.length > 0 && (
        <section className="mt-12 border-b border-line pb-10" aria-labelledby="featured">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 id="featured" className="text-xl font-semibold tracking-tight">
                Happening soon
              </h2>
              <p className="text-lg text-faint">Next {featured.length === 1 ? "event" : `${featured.length} events`}</p>
            </div>
            <a
              href="#all-events"
              className="rounded-lg bg-ink/[0.05] px-3 py-2 text-sm font-medium text-muted transition hover:bg-ink/[0.09] hover:text-ink"
            >
              View all →
            </a>
          </div>
          <ul className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2">
            {featured.map((e, i) => (
              <li key={e.id} className="reveal" style={{ "--i": i + 1 } as React.CSSProperties}>
                <FeaturedRow event={e} now={now} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <div id="all-events" className="mt-12 flex scroll-mt-6 items-center justify-between gap-4">
        <h2 className="text-xl font-semibold tracking-tight">All events</h2>
        <nav aria-label="Period" className="flex rounded-lg bg-ink/[0.05] p-0.5 text-sm font-medium">
          {[
            { label: "Upcoming", href: "/events", active: !past },
            { label: "Past", href: "/events?period=past", active: past },
          ].map((t) => (
            <Link
              key={t.label}
              href={t.href}
              aria-current={t.active ? "page" : undefined}
              className={`rounded-md px-3 py-1.5 transition ${t.active ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"}`}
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

function MineRow({
  href,
  event: e,
  now,
  note,
  warn,
}: {
  href: string;
  event: { id: string; title: string; starts_at: string };
  now: Date;
  note: string;
  warn?: boolean;
}) {
  const past = new Date(e.starts_at) <= now;
  return (
    <Link href={href} className={`group flex items-center gap-3 ${past ? "opacity-60" : ""}`}>
      <div className="w-14 shrink-0">
        <Cover id={e.id} title="" size="thumb" />
      </div>
      <div className="min-w-0">
        <p className="truncate font-semibold group-hover:underline group-hover:underline-offset-4">{e.title}</p>
        <p className="truncate text-sm text-muted">
          {past ? `Ended · ${when(e.starts_at).monthDay}` : relativeWhen(e.starts_at, now)} ·{" "}
          <span className={warn ? "text-warn" : ""}>{note}</span>
        </p>
      </div>
    </Link>
  );
}

function FeaturedRow({ event: e, now }: { event: EventSummary; now: Date }) {
  const left = e.capacity - e.taken;
  return (
    <Link href={`/events/${e.id}`} className="group flex items-center gap-4">
      <div className="w-[88px] shrink-0 transition group-hover:scale-[1.03]">
        <Cover id={e.id} title={e.title} size="thumb" />
      </div>
      <div className="min-w-0">
        <p className="text-sm text-muted">{relativeWhen(e.starts_at, now)}</p>
        <p className="line-clamp-2 font-semibold leading-snug group-hover:underline group-hover:underline-offset-4">
          {e.title}
        </p>
        <p className={`mt-0.5 truncate text-sm ${left > 0 ? "text-muted" : "text-warn"}`}>
          {left > 0 ? `${left} of ${e.capacity} seats left` : `Full · ${e.waiting} waiting`}
        </p>
      </div>
    </Link>
  );
}

function DayGroup({ iso, events, last, past }: { iso: string; events: EventSummary[]; last: boolean; past: boolean }) {
  const w = when(iso);
  return (
    <li className="reveal-on-scroll relative grid gap-3 pb-8 md:grid-cols-[140px_1fr] md:gap-0">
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
    <article className="group relative flex gap-4 rounded-xl bg-surface/80 p-4 ring-1 ring-line transition hover:bg-surface hover:shadow-[0_2px_12px_rgba(0,0,0,0.05)]">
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
                <span key={i} className="rounded-full ring-2 ring-surface">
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
    ok: "bg-ok-bg text-ok",
    warn: "bg-warn-bg text-warn",
    muted: "bg-ink/[0.05] text-muted",
  };
  return <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

function EmptyState({ past }: { past: boolean }) {
  return (
    <div className="mt-16 flex flex-col items-center text-center">
      <div className="grid size-14 place-items-center rounded-2xl bg-ink/[0.05] text-2xl" aria-hidden>
        🗓
      </div>
      <h2 className="mt-4 text-lg font-semibold">{past ? "No past events" : "No upcoming events"}</h2>
      <p className="mt-1 text-muted">
        {past ? "Events you've hosted will show up here." : "Set one up and share the link — it takes a minute."}
      </p>
      {!past && (
        <Link
          href="/events/new"
          className="mt-5 rounded-lg bg-ink px-4 py-2 text-sm font-medium text-on-ink hover:bg-ink/85"
        >
          Create event
        </Link>
      )}
    </div>
  );
}
