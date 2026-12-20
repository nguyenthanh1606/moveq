// Event page: details, seats left, registration card, attendee list and waitlist.
import { notFound } from "next/navigation";
import { ShareButton } from "@/components/share-dialog";
import { Avatar, Cover, DateChip } from "@/components/ui";
import { getDb } from "@/lib/db";
import { hueOf, when } from "@/lib/format";
import { getEventView, type Attendee, type EventView } from "@/lib/seats";
import { SignUpForm } from "./signup-form";

export const dynamic = "force-dynamic";

export default async function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const view = getEventView(getDb(), id);
  if (!view) notFound();
  const { event, confirmed, waitlist, seatsLeft } = view;
  const w = when(event.starts_at);

  return (
    <div className="event-glow -mt-14 min-h-dvh pt-14" style={{ "--hue": hueOf(event.id) } as React.CSSProperties}>
      <main className="mx-auto grid max-w-[860px] gap-8 px-5 pt-8 pb-24 md:grid-cols-[300px_1fr] md:gap-10">
        <div className="space-y-8">
          <Cover id={event.id} title={event.title} />
          <div className="hidden space-y-8 md:block">
            <People confirmed={confirmed} waitlist={waitlist} capacity={event.capacity} />
          </div>
        </div>

        <div>
          <h1 className="text-[2.5rem] leading-[1.08] font-semibold tracking-tight">{event.title}</h1>
          <div className="mt-3">
            <ShareButton path={`/events/${event.id}`} title={event.title} />
          </div>

          <div className="mt-6 space-y-4">
            <div className="flex items-center gap-3">
              <DateChip iso={event.starts_at} />
              <div>
                <p className="font-medium">{w.long}</p>
                <p className="text-sm text-muted">{w.time}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-lg bg-white ring-1 ring-line">
                <SeatIcon />
              </span>
              <div>
                <p className="font-medium">
                  <span className="font-mono tabular-nums">{confirmed.length}</span> / {event.capacity} seats taken
                </p>
                <p className="text-sm text-muted">
                  {waitlist.length > 0 ? `${waitlist.length} on the waitlist` : "First come, first served"}
                </p>
              </div>
            </div>
          </div>

          <section className="mt-7 overflow-hidden rounded-xl bg-white/80 ring-1 ring-line backdrop-blur">
            <h2 className="border-b border-line bg-black/[0.02] px-4 py-2.5 text-sm font-medium text-muted">
              Registration
            </h2>
            <div className="p-4">
              <Status view={view} />
              {!view.isPast && (
                <SignUpForm eventId={event.id} cta={seatsLeft > 0 ? "Reserve a seat" : "Join the waitlist"} />
              )}
            </div>
          </section>

          <div className="mt-10 space-y-8 md:hidden">
            <People confirmed={confirmed} waitlist={waitlist} capacity={event.capacity} />
          </div>
        </div>
      </main>
    </div>
  );
}

function Status({ view: { seatsLeft, waitlist, isPast } }: { view: EventView }) {
  if (isPast) {
    return <StatusLine title="Registration closed" body="This event has already started." />;
  }
  if (seatsLeft > 0) {
    return (
      <StatusLine
        title={seatsLeft === 1 ? "One seat left" : `${seatsLeft} seats left`}
        body={seatsLeft === 1 ? "Grab it before someone else does." : "Sign up below to confirm your seat."}
      />
    );
  }
  return (
    <StatusLine
      title="Event is full"
      body={`Join the waitlist — you'd be #${waitlist.length + 1}. If someone cancels, the first person in line gets their seat automatically.`}
      tone="warn"
    />
  );
}

function StatusLine({ title, body, tone }: { title: string; body: string; tone?: "warn" }) {
  return (
    <div className="mb-4">
      <p className={`font-medium ${tone === "warn" ? "text-amber-700" : ""}`}>{title}</p>
      <p className="text-sm text-muted">{body}</p>
    </div>
  );
}

function People({ confirmed, waitlist, capacity }: { confirmed: Attendee[]; waitlist: Attendee[]; capacity: number }) {
  return (
    <>
      <div>
        <h2 className="border-b border-line pb-2 text-sm font-medium text-muted">
          Going · <span className="font-mono tabular-nums">{confirmed.length}</span>
          <span className="text-faint">/{capacity}</span>
        </h2>
        {confirmed.length === 0 ? (
          <p className="pt-3 text-sm text-muted">No one yet. Be the first.</p>
        ) : (
          <ul className="pt-1">
            {confirmed.map((a) => (
              <li key={a.id} className="flex items-center gap-2.5 py-1.5 text-[15px]">
                <Avatar name={a.name} seed={String(a.id)} />
                {a.name}
              </li>
            ))}
          </ul>
        )}
      </div>
      {waitlist.length > 0 && (
        <div>
          <h2 className="border-b border-line pb-2 text-sm font-medium text-muted">
            Waitlist · <span className="font-mono tabular-nums">{waitlist.length}</span>
          </h2>
          <ol className="pt-1">
            {waitlist.map((a, i) => (
              <li key={a.id} className="flex items-center gap-2.5 py-1.5 text-[15px] text-ink/70">
                <span className="w-7 text-center font-mono text-xs text-faint tabular-nums">#{i + 1}</span>
                {a.name}
              </li>
            ))}
          </ol>
        </div>
      )}
    </>
  );
}

function SeatIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M6 19v-3m12 3v-3M5 12V7a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v5M4 12h16v4H4z" strokeLinecap="round" />
    </svg>
  );
}
