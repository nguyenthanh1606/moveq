// Small presentational pieces shared by the pages: event cover, date chip, avatars, fields.
import { hueOf, initials, when } from "@/lib/format";

/** Generated cover art in the event's own color, standing in for an uploaded image. */
export function Cover({ id, title, size = "lg" }: { id: string; title: string; size?: "lg" | "sm" | "thumb" }) {
  const h = hueOf(id);
  const bg = {
    background: `radial-gradient(circle at 78% 18%, hsl(${(h + 40) % 360} 95% 78%), transparent 55%),
                 radial-gradient(circle at 12% 95%, hsl(${(h + 330) % 360} 90% 60%), transparent 60%),
                 hsl(${h} 70% 48%)`,
  };
  if (size === "sm") {
    return <div aria-hidden className="size-16 shrink-0 rounded-lg ring-1 ring-black/5" style={bg} />;
  }
  if (size === "thumb") {
    return (
      <div aria-hidden className="flex aspect-square w-full items-end rounded-lg p-2 ring-1 ring-black/5" style={bg}>
        <span className="line-clamp-3 text-[11px] leading-tight font-semibold text-white drop-shadow-sm">{title}</span>
      </div>
    );
  }
  return (
    <div
      className="relative flex aspect-[2/1] w-full md:aspect-square items-end overflow-hidden rounded-2xl p-6 shadow-sm ring-1 ring-black/5"
      style={bg}
    >
      <p className="text-[1.65rem] leading-[1.1] font-semibold tracking-tight text-balance text-white drop-shadow-sm">
        {title}
      </p>
    </div>
  );
}

export function DateChip({ iso }: { iso: string }) {
  const w = when(iso);
  return (
    <div className="flex w-11 shrink-0 flex-col overflow-hidden rounded-lg bg-white text-center ring-1 ring-line">
      <span className="bg-black/[0.04] py-px text-[9px] font-semibold tracking-wider text-muted">{w.month}</span>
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
        className="w-full rounded-lg bg-white px-3 py-2.5 text-[15px] ring-1 ring-line transition outline-none placeholder:text-faint focus:ring-2 focus:ring-ink/70 aria-invalid:ring-red-400"
      />
      {error && <span className="mt-1 block text-[13px] text-red-600">{error}</span>}
    </label>
  );
}
