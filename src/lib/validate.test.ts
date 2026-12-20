// Tests for form validation: every field's rules, since the same parser guards client and server.
import { describe, expect, it } from "vitest";
import { normalizePhone, parseEventForm, parseSignupForm } from "./validate";

const form = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};
const now = new Date("2026-12-20T10:00:00");

describe("normalizePhone", () => {
  it.each([
    ["0901234567", "0901234567"],
    ["0901 234 567", "0901234567"],
    ["090-123-4567", "0901234567"],
    ["(090) 123.4567", "0901234567"],
    ["+84 901 234 567", "+84901234567"],
    ["+1 (415) 555-0100", "+14155550100"],
  ])("accepts %s", (raw, expected) => expect(normalizePhone(raw)).toBe(expected));

  it.each(["", "12345", "090123456", "09012345678", "0901abc567", "84901234567", "+84", "+84 901 234 567 890 12"])(
    "rejects %s",
    (raw) => expect(normalizePhone(raw)).toBeNull(),
  );
});

describe("parseSignupForm", () => {
  it("returns trimmed, normalized values", () => {
    expect(parseSignupForm(form({ name: "  Linh   Tran ", email: " linh@example.com ", phone: "0901 234 567" }))).toEqual({
      ok: true,
      value: { name: "Linh Tran", email: "linh@example.com", phone: "0901234567" },
    });
  });

  it("reports every invalid field at once", () => {
    const res = parseSignupForm(form({ name: "", email: "nope", phone: "123" }));
    expect(res.ok).toBe(false);
    if (!res.ok) expect(Object.keys(res.errors).sort()).toEqual(["email", "name", "phone"]);
  });

  it("treats missing fields as empty, not as a crash", () => {
    expect(parseSignupForm(new FormData()).ok).toBe(false);
  });
});

describe("parseEventForm", () => {
  const valid = { title: "Design Crit", startsAt: "2026-12-24T19:00", capacity: "12" };

  it("accepts a valid event", () => {
    const res = parseEventForm(form(valid), now);
    expect(res).toMatchObject({ ok: true, value: { title: "Design Crit", capacity: 12 } });
  });

  it.each([
    [{ title: "" }, "title"],
    [{ title: "ab" }, "title"],
    [{ title: "x".repeat(121) }, "title"],
    [{ startsAt: "" }, "startsAt"],
    [{ startsAt: "2026-12-19T19:00" }, "startsAt"],
    [{ startsAt: "2030-01-01T19:00" }, "startsAt"],
    [{ capacity: "" }, "capacity"],
    [{ capacity: "0" }, "capacity"],
    [{ capacity: "2.5" }, "capacity"],
    [{ capacity: "-3" }, "capacity"],
    [{ capacity: "10001" }, "capacity"],
  ])("rejects %o", (override, field) => {
    const res = parseEventForm(form({ ...valid, ...override }), now);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(Object.keys(res.errors)).toEqual([field]);
  });
});
