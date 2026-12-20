// Display helpers: dates in the app timezone and a stable per-event accent color.
const TZ = process.env.APP_TIMEZONE || undefined; // undefined = server's local timezone

const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", { timeZone: TZ, ...opts });
const longDate = fmt({ weekday: "long", month: "long", day: "numeric" });
const shortDate = fmt({ weekday: "short", month: "short", day: "numeric" });
const time = fmt({ hour: "numeric", minute: "2-digit" });
const month = fmt({ month: "short" });
const day = fmt({ day: "numeric" });
const weekday = fmt({ weekday: "long" });
const monthDay = fmt({ month: "short", day: "numeric" });
const dayKey = fmt({ year: "numeric", month: "2-digit", day: "2-digit" });

export function when(iso: string) {
  const d = new Date(iso);
  return {
    long: longDate.format(d),
    short: shortDate.format(d),
    time: time.format(d),
    month: month.format(d).toUpperCase(),
    day: day.format(d),
    weekday: weekday.format(d),
    monthDay: monthDay.format(d),
    /** Calendar day in the app timezone, for grouping. */
    key: dayKey.format(d),
  };
}

/** "Today, 7:00 PM" / "Tomorrow, 7:00 PM" / "Wed, Dec 23, 7:00 PM". */
export function relativeWhen(iso: string, now = new Date()) {
  const w = when(iso);
  const today = when(now.toISOString()).key;
  const tomorrow = when(new Date(now.getTime() + 24 * 3600 * 1000).toISOString()).key;
  const day = w.key === today ? "Today" : w.key === tomorrow ? "Tomorrow" : w.short;
  return `${day}, ${w.time}`;
}

/** Hue 0-359 derived from the event id, so each event keeps its own color. */
export function hueOf(id: string) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % 360;
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}
