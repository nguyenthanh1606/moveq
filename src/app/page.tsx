// Landing page: headline, calls to action and a wall of event posters (real events first).
import type { Metadata } from "next";
import Link from "next/link";
import { Poster } from "@/components/ui";
import { getDb } from "@/lib/db";
import { when } from "@/lib/format";
import { listEvents } from "@/lib/seats";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { alternates: { canonical: "/" } };

// Where posters float on wide screens; tuned to keep the centre column clear for the headline.
const SLOTS = [
  { top: "-13%", left: "38%", w: 220 },
  { top: "15%", left: "19%", w: 160 },
  { top: "34%", left: "4%", w: 130 },
  { top: "53%", left: "10%", w: 200 },
  { top: "79%", left: "26%", w: 175 },
  { top: "9%", right: "15%", w: 190 },
  { top: "34%", right: "3%", w: 165 },
  { top: "54%", right: "21%", w: 150 },
  { top: "70%", right: "8%", w: 170 },
  { top: "86%", right: "33%", w: 220 },
  { top: "84%", left: "-2%", w: 170 },
];

// Fill-ins so the wall looks full on a fresh install; purely decorative.
const DECOR = [
  { title: "Pottery Night", kicker: "Bring an apron" },
  { title: "Book Club", kicker: "Chapter 4–9" },
  { title: "Sunrise Yoga", kicker: "Mats provided" },
  { title: "Board Games", kicker: "Fri · 7 PM" },
  { title: "Jazz & Wine", kicker: "Live trio" },
  { title: "Demo Day", kicker: "8 teams" },
  { title: "Film Club", kicker: "Double feature" },
  { title: "Karaoke", kicker: "No talent needed" },
];

export default async function Landing() {
  const now = new Date();
  const events = (await listEvents(await getDb())).sort(
    (a, b) => Number(new Date(b.starts_at) > now) - Number(new Date(a.starts_at) > now),
  );
  const posters = SLOTS.map((_, i) => {
    const e = events[i];
    return e
      ? { key: e.id, id: e.id, title: e.title, kicker: when(e.starts_at).short, href: `/events/${e.id}` }
      : { key: `decor-${i}`, id: DECOR[i % DECOR.length].title, ...DECOR[i % DECOR.length], href: null };
  });

  return (
    <main className="-mt-14 overflow-hidden bg-surface pt-14">
      <section className="relative isolate flex min-h-[calc(100dvh-3.5rem)] flex-col items-center justify-center px-5 py-16">
        {/* Desktop: posters scattered around the headline. */}
        <div className="absolute inset-0 -z-10 hidden lg:block">
          {posters.map((p, i) => {
            const { w, ...pos } = SLOTS[i];
            const card = <Poster id={p.id} title={p.title} kicker={p.kicker} variant={i} />;
            return (
              <div key={p.key} className="reveal absolute" style={{ ...pos, width: w, animationDelay: `${i * 70}ms` }}>
                <div className="drift" style={{ animationDelay: `${-i * 0.7}s` }}>
                {p.href ? (
                  <Link href={p.href} title={p.title} className="block transition hover:-translate-y-1 hover:scale-[1.03]">
                    {card}
                  </Link>
                ) : (
                  <div aria-hidden>{card}</div>
                )}
                </div>
              </div>
            );
          })}
          {/* Fade the posters out toward the bottom edge, like a page that keeps going. */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-surface" />
        </div>

        {/* Mobile: a small fanned stack instead. */}
        <div className="mb-10 flex justify-center lg:hidden" aria-hidden>
          {posters.slice(0, 3).map((p, i) => (
            <div
              key={p.key}
              className="reveal w-28 first:-mr-4 last:-ml-4 even:z-10 even:-translate-y-3"
              style={{ rotate: `${(i - 1) * 7}deg`, "--i": i } as React.CSSProperties}
            >
              <Poster id={p.id} title={p.title} kicker={p.kicker} variant={i} />
            </div>
          ))}
        </div>

        <p className="reveal text-2xl font-semibold tracking-tight text-faint">
          seats<span className="text-xl">*</span>
        </p>
        <h1 className="mt-4 text-center text-[clamp(3.25rem,8vw,6.75rem)] leading-[0.95] font-semibold tracking-[-0.045em]">
          Fill every
          <br />
          seat,{" "}
          <span className="bg-gradient-to-r from-fuchsia-500 via-pink-500 to-orange-400 bg-clip-text pr-1 text-transparent">
            fairly.
          </span>
        </h1>
        <p className="reveal mt-6 max-w-md text-center text-lg text-pretty text-muted" style={{ "--i": 2 } as React.CSSProperties}>
          Set a capacity, share one link. When it&rsquo;s full, people join a waitlist — and when someone drops out,
          the next in line gets the seat automatically.
        </p>
        <Link
          href="/events/new"
          style={{ "--i": 3 } as React.CSSProperties}
          className="reveal mt-9 rounded-full bg-ink px-6 py-3.5 text-lg font-medium text-on-ink shadow-[0_8px_24px_rgba(0,0,0,0.18)] transition hover:-translate-y-0.5 hover:bg-ink/90"
        >
          Create your event
        </Link>
        <Link href="/events" style={{ "--i": 4 } as React.CSSProperties} className="reveal group mt-5 font-medium text-muted transition hover:text-ink">
          Browse events <span className="inline-block transition group-hover:translate-x-0.5">→</span>
        </Link>
      </section>
    </main>
  );
}
