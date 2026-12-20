// Small presentational pieces shared by the pages: event cover, date chip, avatars, fields.
import { googleCalendarUrl } from "@/lib/calendar";
import { hueOf, initials, when } from "@/lib/format";
import type { EventRow } from "@/lib/seats";

/** Cover gradient for a hue; split into image + colour so the OG image renderer can read it too. */
export function coverBackground(h: number) {
  return {
    backgroundImage: `radial-gradient(circle at 78% 18%, hsl(${(h + 40) % 360} 95% 78%), transparent 55%), radial-gradient(circle at 12% 95%, hsl(${(h + 330) % 360} 90% 60%), transparent 60%)`,
    backgroundColor: `hsl(${h} 70% 48%)`,
  };
}

/** Generated cover art in the event's own color, standing in for an uploaded image. */
export function Cover({ id, title, size = "lg" }: { id: string; title: string; size?: "lg" | "sm" | "thumb" }) {
  const bg = coverBackground(hueOf(id));
  if (size === "sm") {
    return <div aria-hidden className="size-16 shrink-0 rounded-lg ring-1 ring-ink/10" style={bg} />;
  }
  if (size === "thumb") {
    return (
      <div aria-hidden className="flex aspect-square w-full items-end rounded-lg p-2 ring-1 ring-ink/10" style={bg}>
        <span className="line-clamp-3 text-[11px] leading-tight font-semibold text-white drop-shadow-sm">{title}</span>
      </div>
    );
  }
  return (
    <div
      className="relative flex aspect-[2/1] w-full md:aspect-square items-end overflow-hidden rounded-2xl p-6 shadow-sm ring-1 ring-ink/10"
      style={bg}
    >
      <p className="text-[1.65rem] leading-[1.1] font-semibold tracking-tight text-balance text-white drop-shadow-sm">
        {title}
      </p>
    </div>
  );
}

/**
 * Framed poster for the landing page. Four layouts rotate by index so the wall of posters
 * doesn't look like one template repeated.
 */
export function Poster({ id, title, kicker, variant }: { id: string; title: string; kicker: string; variant: number }) {
  // Step the hue by slot so neighbouring posters never share a colour, even when ids hash close together.
  const h = (hueOf(id) + variant * 67) % 360;
  const v = variant % 4;
  const inner =
    v === 0 ? (
      <div
        className="flex size-full flex-col justify-end p-[8cqw]"
        style={{
          background: `radial-gradient(circle at 75% 20%, hsl(${(h + 40) % 360} 95% 78%), transparent 55%), hsl(${h} 70% 48%)`,
        }}
      >
        <p className="text-[6cqw] font-medium tracking-wider text-white/80 uppercase">{kicker}</p>
        <p className="text-[13cqw] leading-[0.95] font-bold tracking-tight text-white uppercase">{title}</p>
      </div>
    ) : v === 1 ? (
      <div className="flex size-full flex-col justify-between p-[8cqw]" style={{ background: `hsl(${h} 80% 88%)` }}>
        <p className="text-[15cqw] leading-[0.9] font-black tracking-[-0.04em]" style={{ color: `hsl(${h} 60% 25%)` }}>
          {title}
        </p>
        <p className="font-mono text-[6cqw]" style={{ color: `hsl(${h} 40% 35%)` }}>
          {kicker}
        </p>
      </div>
    ) : v === 2 ? (
      <div className="flex size-full flex-col items-center justify-center bg-[#161618] p-[8cqw] text-center">
        <p className="text-[6cqw] tracking-[0.3em] uppercase" style={{ color: `hsl(${h} 90% 70%)` }}>
          {kicker}
        </p>
        <p className="mt-[3cqw] text-[12cqw] leading-none font-semibold text-white italic">{title}</p>
      </div>
    ) : (
      <div
        className="flex size-full flex-col justify-end p-[8cqw]"
        style={{
          background: `repeating-linear-gradient(135deg, hsl(${h} 85% 60%) 0 8cqw, hsl(${(h + 25) % 360} 90% 66%) 8cqw 16cqw)`,
        }}
      >
        <p className="w-fit bg-white text-[#131517] px-[3cqw] py-[1.5cqw] text-[11cqw] leading-none font-extrabold tracking-tight uppercase">
          {title}
        </p>
        <p className="mt-[2cqw] w-fit bg-ink px-[3cqw] py-[1cqw] font-mono text-[5.5cqw] text-on-ink">{kicker}</p>
      </div>
    );
  return (
    <div className="rounded-[14%] bg-surface p-[5%] shadow-[0_12px_40px_rgba(0,0,0,0.10)] ring-1 ring-ink/10">
      <div className="@container aspect-square overflow-hidden rounded-[10%]">{inner}</div>
    </div>
  );
}

export function DateChip({ iso }: { iso: string }) {
  const w = when(iso);
  return (
    <div className="flex w-11 shrink-0 flex-col overflow-hidden rounded-lg bg-surface text-center ring-1 ring-line">
      <span className="bg-ink/[0.04] py-px text-[9px] font-semibold tracking-wider text-muted">{w.month}</span>
      <span className="py-0.5 text-[17px] leading-tight font-medium">{w.day}</span>
    </div>
  );
}

export function Avatar({ name, seed, size = "md" }: { name: string; seed: string; size?: "sm" | "md" }) {
  const h = hueOf(seed);
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-full font-semibold ${size === "sm" ? "size-6 text-[9px] tracking-tighter" : "size-7 text-[11px]"}`}
      style={{ background: `hsl(${h} 70% 90%)`, color: `hsl(${h} 55% 32%)` }}
    >
      {initials(name)}
    </span>
  );
}

export function Field({
  label,
  error,
  ...input
}: { label: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-ink/80">{label}</span>
      <input
        {...input}
        aria-invalid={error ? true : undefined}
        className="w-full rounded-lg bg-surface px-3 py-2.5 text-[15px] ring-1 ring-line transition outline-none placeholder:text-faint focus:ring-2 focus:ring-ink/70 aria-invalid:ring-danger"
      />
      {error && <span className="mt-1 block text-[13px] text-danger">{error}</span>}
    </label>
  );
}

/** Google Calendar link plus an .ics download for Apple Calendar, Outlook and the rest. */
export function AddToCalendar({ event, details }: { event: EventRow; details?: string }) {
  const pill = "flex-1 rounded-lg bg-ink/[0.05] px-3 py-2 text-center text-sm font-medium transition hover:bg-ink/[0.09]";
  return (
    <div>
      <p className="text-sm font-medium">Add to calendar</p>
      <div className="mt-2 flex gap-2">
        <a href={googleCalendarUrl(event, details)} target="_blank" rel="noopener noreferrer" className={pill}>
          Google
        </a>
        <a href={`/events/${event.id}/calendar`} download className={pill}>
          Apple / Outlook
        </a>
      </div>
    </div>
  );
}
