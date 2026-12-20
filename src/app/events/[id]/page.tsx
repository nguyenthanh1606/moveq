// Event page: cover and guest list on the left; title, date, seats and the registration card on the right.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ShareButton } from "@/components/share-dialog";
import { Avatar, Cover, DateChip } from "@/components/ui";
import { getDb } from "@/lib/db";
import { hueOf, when } from "@/lib/format";
import { readMine } from "@/lib/mine";
import { getEventView, getTicket, type Attendee, type EventView } from "@/lib/seats";
import { RegisterButton } from "./register";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const view = await getEventView(await getDb(), id);
  if (!view) return { title: "Event not found", robots: { index: false } };
  const { event, seatsLeft, isPast } = view;
  const w = when(event.starts_at);
  const status = isPast ? "This event has ended." : seatsLeft > 0 ? `${seatsLeft} of ${event.capacity} seats left.` : "Full — join the waitlist.";
  const description = `${w.long}, ${w.time}. ${status}`;
  const path = `/events/${event.id}`;
  return {
    title: event.title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "article", url: path, title: event.title, description },
    twitter: { title: event.title, description },
  };
}

export default async function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = await getDb();
  const view = await getEventView(db, id);
  if (!view) notFound();
  const { event, confirmed, waitlist, isPast } = view;
  const myTicket = (
    await Promise.all((await readMine("tickets")).map(async (token) => ({ token, ticket: await getTicket(db, token) })))
  ).find(({ ticket }) => ticket?.event.id === id && ticket.status !== "cancelled");
  const hosting = (await readMine("hosted")).includes(id);
  const w = when(event.starts_at);

  return (
    <div className="event-glow -mt-14 min-h-dvh pt-14" style={{ "--hue": hueOf(event.id) } as React.CSSProperties}>
      <main className="mx-auto grid max-w-[860px] gap-8 px-5 pt-6 pb-24 md:grid-cols-[300px_1fr] md:gap-10 md:pt-10">
        <aside className="space-y-8">
          <Cover id={event.id} title={event.title} />
          <div className="hidden md:block">
            <Guests confirmed={confirmed} waitlist={waitlist} capacity={event.capacity} isPast={isPast} />
          </div>
        </aside>

        <div className="reveal" style={{ "--i": 1 } as React.CSSProperties}>
          <h1 className="text-[2.25rem] leading-[1.08] font-bold tracking-tight md:text-[2.6rem]">{event.title}</h1>
          <div className="mt-3">
            <ShareButton path={`/events/${event.id}`} title={event.title} />
          </div>

          <dl className="mt-6 space-y-4">
            <div className="flex items-center gap-3.5">
              <DateChip iso={event.starts_at} />
              <div>
                <dt className="sr-only">Date</dt>
                <dd className="font-medium">{w.long}</dd>
                <dd className="text-sm text-muted">{w.time}</dd>
              </div>
            </div>
            <div className="flex items-center gap-3.5">
              <IconBox>
                <SeatIcon />
              </IconBox>
              <div>
                <dt className="sr-only">Seats</dt>
                <dd className="font-medium">
                  <span className="tabular-nums">{confirmed.length}</span> / {event.capacity} seats taken
                </dd>
                <dd className="text-sm text-muted">
                  {waitlist.length > 0 ? `${waitlist.length} on the waitlist` : "First come, first served"}
                </dd>
              </div>
            </div>
          </dl>

          <Registration view={view} myTicket={myTicket?.token} hosting={hosting} />

          <section className="mt-10 md:hidden">
            <Guests confirmed={confirmed} waitlist={waitlist} capacity={event.capacity} isPast={isPast} />
          </section>

          <section className="mt-10">
            <SectionTitle>How the waitlist works</SectionTitle>
            <ol className="mt-4 space-y-3 text-[15px] text-ink/85">
              <li>
                <b className="font-semibold">Seats go in order.</b> The first {event.capacity}{" "}
                {event.capacity === 1 ? "person" : "people"} to sign up are confirmed.
              </li>
              <li>
                <b className="font-semibold">Then a line forms.</b> Later sign-ups join the waitlist and can see their
                place in it.
              </li>
              <li>
                <b className="font-semibold">Cancellations move the line.</b> When a confirmed guest cancels, the
                first person waiting gets the seat automatically. No one has to refresh or race for it.
              </li>
            </ol>
          </section>
        </div>
      </main>
    </div>
  );
}

function Registration({
  view: { event, seatsLeft, waitlist, isPast },
  myTicket,
  hosting,
}: {
  view: EventView;
  myTicket?: string;
  hosting: boolean;
}) {
  const full = seatsLeft === 0;
  return (
    <section
      aria-labelledby="registration"
      className="mt-7 overflow-hidden rounded-xl bg-surface/70 ring-1 ring-ink/10 backdrop-blur"
    >
      <h2 id="registration" className="bg-ink/[0.035] px-4 py-2 text-sm font-medium text-muted">
        Registration
      </h2>

      <div className="space-y-3.5 px-4 pt-4">
        {hosting && <StatusRow icon={<SeatIcon />} title="You're hosting" body="You created this event in this browser." />}
        {myTicket && (
          <StatusRow
            icon={<TicketIcon />}
            title="You have a ticket"
            body={<Link href={`/t/${myTicket}`} className="font-medium text-ink underline underline-offset-4">View my ticket →</Link>}
            tone="ok"
          />
        )}
        {isPast ? (
          <StatusRow icon={<LockIcon />} title="Registration Closed" body="This event has already started." />
        ) : full ? (
          <>
            <StatusRow
              icon={<SeatIcon />}
              title="Event Full"
              body={`All ${event.capacity} seats are taken. ${
                waitlist.length === 0
                  ? "No one is waiting yet."
                  : `${waitlist.length} ${waitlist.length === 1 ? "person is" : "people are"} waiting.`
              }`}
              tone="warn"
            />
            <StatusRow
              icon={<QueueIcon />}
              title="Automatic Waitlist"
              body={`Join now and you'll be #${waitlist.length + 1}. If a seat opens up, it's yours without doing anything.`}
            />
          </>
        ) : (
          <StatusRow
            icon={<ClockIcon />}
            title={seatsLeft === 1 ? "One Spot Remaining" : `${seatsLeft} Spots Remaining`}
            body={
              seatsLeft <= Math.max(2, Math.ceil(event.capacity * 0.2))
                ? "Hurry up and register before the event fills up!"
                : "Register below to confirm your seat."
            }
            tone={seatsLeft <= 2 ? "warn" : undefined}
          />
        )}
      </div>

      {isPast ? (
        <div className="h-4" />
      ) : (
        <div className="mt-4 border-t border-line px-4 py-4">
          <p className="mb-3">
            {full
              ? "Welcome! This event is full, but you can join the waitlist."
              : "Welcome! To join the event, please register below."}
          </p>
          <RegisterButton event={event} cta={full ? "Join Waitlist" : "Register"} />
        </div>
      )}
    </section>
  );
}

const TONES = { warn: "bg-warn-bg text-warn", ok: "bg-ok-bg text-ok" };

function StatusRow({
  icon,
  title,
  body,
  tone,
}: {
  icon: React.ReactNode;
  title: string;
  body: React.ReactNode;
  tone?: "warn" | "ok";
}) {
  return (
    <div className="flex gap-3">
      <span
        className={`grid size-8 shrink-0 place-items-center rounded-full ${tone ? TONES[tone] : "bg-ink/[0.06] text-muted"}`}
      >
        {icon}
      </span>
      <div>
        <p className={`font-medium ${tone === "warn" ? "text-warn" : ""}`}>{title}</p>
        <div className="text-sm text-muted">{body}</div>
      </div>
    </div>
  );
}

function Guests({
  confirmed,
  waitlist,
  capacity,
  isPast,
}: {
  confirmed: Attendee[];
  waitlist: Attendee[];
  capacity: number;
  isPast: boolean;
}) {
  return (
    <div className="space-y-8">
      <div>
        <SectionTitle>
          {confirmed.length} {isPast ? "Went" : "Going"}
          <span className="font-normal text-faint"> · {capacity} seats</span>
        </SectionTitle>
        {confirmed.length === 0 ? (
          <p className="pt-3 text-sm text-muted">No one yet. Be the first.</p>
        ) : (
          <ul className="pt-2">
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
          <SectionTitle>{waitlist.length} on Waitlist</SectionTitle>
          <ol className="pt-2">
            {waitlist.map((a, i) => (
              <li key={a.id} className="flex items-center gap-2.5 py-1.5 text-[15px] text-ink/70">
                <span className="grid size-7 place-items-center rounded-full bg-ink/[0.06] font-mono text-xs text-muted tabular-nums">
                  {i + 1}
                </span>
                {a.name}
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="border-b border-line pb-2 text-sm font-medium text-muted">{children}</h2>;
}

function IconBox({ children }: { children: React.ReactNode }) {
  return (
    <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-surface/70 text-muted ring-1 ring-ink/10">
      {children}
    </span>
  );
}

const iconProps = {
  width: 16,
  height: 16,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

function SeatIcon() {
  return (
    <svg {...iconProps}>
      <path d="M6 19v-3m12 3v-3M5 12V7a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v5M4 12h16v4H4z" />
    </svg>
  );
}
function ClockIcon() {
  return (
    <svg {...iconProps}>
      <circle cx="12" cy="13" r="8" />
      <path d="M12 9v4l2 2M5 3 2 6m17-3 3 3" />
    </svg>
  );
}
function QueueIcon() {
  return (
    <svg {...iconProps}>
      <circle cx="6" cy="8" r="2.5" />
      <circle cx="12" cy="8" r="2.5" />
      <circle cx="18" cy="8" r="2.5" />
      <path d="M3 18c0-2 1.5-4 3-4s3 2 3 4m3 0c0-2 1.5-4 3-4s3 2 3 4" />
    </svg>
  );
}
function TicketIcon() {
  return (
    <svg {...iconProps}>
      <path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z" />
      <path d="M10 6v12" strokeDasharray="2 2" />
    </svg>
  );
}
function LockIcon() {
  return (
    <svg {...iconProps}>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}
