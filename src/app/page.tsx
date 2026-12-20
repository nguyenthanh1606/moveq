// Home: upcoming and past events as a simple dated list.
import Link from "next/link";
import { Cover } from "@/components/ui";
import { getDb } from "@/lib/db";
import { when } from "@/lib/format";
import { listEvents } from "@/lib/seats";

export const dynamic = "force-dynamic";

export default function Home() {
  const now = new Date();
  const events = listEvents(getDb());
  const upcoming = events.filter((e) => new Date(e.starts_at) > now);
  const past = events.filter((e) => new Date(e.starts_at) <= now).reverse();

  return (
    <main className="mx-auto max-w-2xl px-5 pt-10 pb-24">
      <h1 className="text-3xl font-semibold tracking-tight">Events</h1>
      <p className="mt-2 text-muted">Limited seats. When it fills up, there&rsquo;s a fair, first-come waitlist.</p>

      <Section title="Upcoming" events={upcoming} empty="Nothing scheduled yet." />
      {past.length > 0 && <Section title="Past" events={past} dim />}
    </main>
  );
}

function Section({
  title,
  events,
  empty,
  dim,
}: {
  title: string;
  events: ReturnType<typeof listEvents>;
  empty?: string;
  dim?: boolean;
}) {
  return (
    <section className="mt-10">
      <h2 className="mb-3 text-sm font-medium text-muted">{title}</h2>
      {events.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line p-8 text-center text-muted">
          {empty}{" "}
          <Link href="/events/new" className="font-medium text-ink underline underline-offset-4">
            Create one
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {events.map((e) => (
            <li key={e.id}>
              <EventRow event={e} dim={dim} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function EventRow({ event: e, dim }: { event: ReturnType<typeof listEvents>[number]; dim?: boolean }) {
  const w = when(e.starts_at);
  const left = e.capacity - e.taken;
  return (
    <Link
      href={`/events/${e.id}`}
      className={`group -mx-3 flex items-center gap-4 rounded-xl px-3 py-3.5 transition hover:bg-white ${dim ? "opacity-60" : ""}`}
    >
      <Cover id={e.id} title={e.title} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] text-muted">
          {w.short}, {w.time}
        </p>
        <p className="truncate font-medium group-hover:underline group-hover:underline-offset-4">{e.title}</p>
        <p className="mt-0.5 text-[13px] text-muted">
          {dim ? (
            `${e.taken} attended`
          ) : left > 0 ? (
            <>
              <span className="font-mono tabular-nums">{left}</span> of {e.capacity} seats left
            </>
          ) : (
            <span className="text-amber-700">
              Full · <span className="font-mono tabular-nums">{e.waiting}</span> on waitlist
            </span>
          )}
        </p>
      </div>
    </Link>
  );
}
