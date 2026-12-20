// Tests for the .ics body and Google Calendar link.
import { describe, expect, it } from "vitest";
import { googleCalendarUrl, icsFile } from "./calendar";

const event = { id: "crit-abc123", title: "Crit; night, v2\nbring work", starts_at: "2026-12-24T12:00:00.000Z", capacity: 5 };

describe("calendar", () => {
  it("builds a 2-hour iCalendar event with escaped text and CRLF lines", () => {
    const ics = icsFile(event, "https://x.test/events/crit-abc123", new Date("2026-12-20T00:00:00Z"));
    expect(ics).toContain("\r\nDTSTART:20261224T120000Z\r\nDTEND:20261224T140000Z\r\n");
    expect(ics).toContain("SUMMARY:Crit\\; night\\, v2\\nbring work\r\n");
    expect(ics).toContain("DTSTAMP:20261220T000000Z");
  });

  it("builds a Google template link", () => {
    const url = new URL(googleCalendarUrl(event, "see you"));
    expect(url.searchParams.get("dates")).toBe("20261224T120000Z/20261224T140000Z");
    expect(url.searchParams.get("text")).toBe(event.title);
    expect(url.searchParams.get("details")).toBe("see you");
  });
});
