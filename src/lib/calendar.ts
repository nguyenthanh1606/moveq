// Add-to-calendar helpers: an .ics file body and a Google Calendar link for one event.
import type { EventRow } from "./seats";

// shortcut: events have no end time, so every entry lasts 2 hours; add an ends_at column if hosts need it.
const DURATION_MS = 2 * 3600 * 1000;

/** 20261224T190000Z — the UTC form both iCalendar and Google expect. */
const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

const span = (iso: string) => {
  const start = new Date(iso);
  return [stamp(start), stamp(new Date(start.getTime() + DURATION_MS))] as const;
};

const escapeText = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, "\\n");

export function icsFile(event: EventRow, url: string, now = new Date()) {
  const [start, end] = span(event.starts_at);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Seats//EN",
    "BEGIN:VEVENT",
    `UID:${event.id}@seats`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${escapeText(event.title)}`,
    `URL:${url}`,
    `DESCRIPTION:${escapeText(url)}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

export function googleCalendarUrl(event: Pick<EventRow, "title" | "starts_at">, details?: string) {
  const q = new URLSearchParams({ action: "TEMPLATE", text: event.title, dates: span(event.starts_at).join("/") });
  if (details) q.set("details", details);
  return `https://calendar.google.com/calendar/render?${q}`;
}
