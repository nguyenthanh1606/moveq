// Ticket page: an attendee's private link to see their status / waitlist position and cancel.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToCalendar, Cover, DateChip } from "@/components/ui";
import { getDb } from "@/lib/db";
import { hueOf, when } from "@/lib/format";
import { getTicket, type Ticket } from "@/lib/seats";
import { CancelTicket, TicketQr } from "./client";

export const dynamic = "force-dynamic";
// The URL is a bearer secret: keep it out of search engines and outgoing Referer headers.
export const metadata: Metadata = { title: "Your spot · Seats", robots: { index: false }, referrer: "no-referrer" };

export default async function TicketPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const ticket = await getTicket(await getDb(), token);
  if (!ticket) notFound();
  const { event } = ticket;
  const w = when(event.starts_at);
  const isPast = new Date(event.starts_at) <= new Date();

  return (
    <div className="event-glow -mt-14 min-h-dvh pt-14" style={{ "--hue": hueOf(event.id) } as React.CSSProperties}>
      <main className="mx-auto max-w-md px-5 pt-10 pb-24">
        <Headline ticket={ticket} />

        <Link
          href={`/events/${event.id}`}
          className="mt-8 flex items-center gap-4 rounded-xl bg-surface/80 p-3 ring-1 ring-line transition hover:bg-surface"
        >
          <Cover id={event.id} title={event.title} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{event.title}</p>
            <p className="text-sm text-muted">
              {w.short} · {w.time}
            </p>
          </div>
          <DateChip iso={event.starts_at} />
        </Link>

        {ticket.status !== "cancelled" && (
          <>
            <div className="mt-6 rounded-xl bg-surface/80 p-4 ring-1 ring-line">
              <p className="text-sm font-medium">Your ticket</p>
              <p className="mt-0.5 text-sm text-muted">
                Show this QR at the door. Keep the link — it&rsquo;s the only way to check your spot or cancel, and anyone with it can cancel for you.
              </p>
              <TicketQr path={`/t/${token}`} />
            </div>

            {!isPast && (
              <div className="mt-4 rounded-xl bg-surface/80 p-4 ring-1 ring-line">
                <AddToCalendar event={event} />
              </div>
            )}

            {!isPast && (
              <div className="mt-8 text-center">
                <CancelTicket
                  token={token}
                  label={ticket.status === "confirmed" ? "Cancel my seat" : "Leave the waitlist"}
                  confirmText={
                    ticket.status === "confirmed"
                      ? "Give up your seat? It goes to the next person on the waitlist and you can't get it back."
                      : "Leave the waitlist? You'll lose your place in line."
                  }
                />
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

function Headline({ ticket }: { ticket: Ticket }) {
  if (ticket.status === "cancelled") {
    return (
      <>
        <p className="text-sm font-medium text-muted">Cancelled</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">Your spot was released.</h1>
        <p className="mt-2 text-muted">Changed your mind? You can sign up again from the event page.</p>
      </>
    );
  }
  if (ticket.status === "confirmed") {
    return (
      <>
        <p className="text-sm font-medium text-ok">Confirmed</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">You&rsquo;re in, {ticket.name.split(" ")[0]}.</h1>
        <p className="mt-2 text-muted">Your seat is reserved. See you there.</p>
      </>
    );
  }
  return (
    <>
      <p className="text-sm font-medium text-warn">On the waitlist</p>
      <h1 className="mt-1 flex items-baseline gap-3 text-3xl font-semibold tracking-tight">
        You&rsquo;re <span className="font-mono text-5xl tabular-nums">#{ticket.position}</span> in line.
      </h1>
      <p className="mt-2 text-muted">
        The event is full. If someone cancels, the first person in line gets their seat automatically — check back
        here to see where you stand.
      </p>
    </>
  );
}
