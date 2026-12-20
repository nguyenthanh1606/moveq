// Tests for the seat-allocation rules: confirm vs waitlist, promotion order, and invariants.
import { beforeEach, describe, expect, it } from "vitest";
import { openDb, type DB } from "./db";
import { cancel, createEvent, getEventView, getTicket, signUp } from "./seats";

const future = new Date(Date.now() + 7 * 24 * 3600 * 1000);
let db: DB;

function join(eventId: string, who: string) {
  const res = signUp(db, eventId, { name: who, email: `${who}@example.com`, phone: "0901234567" });
  if (!res.ok) throw new Error(`signup failed for ${who}: ${res.error}`);
  return res;
}
const names = (list: { name: string }[]) => list.map((a) => a.name);

beforeEach(() => {
  db = openDb(":memory:");
});

describe("signUp", () => {
  it("confirms while seats are left, then waitlists with a position", () => {
    const id = createEvent(db, { title: "Meetup", startsAt: future, capacity: 2 });
    expect(join(id, "a")).toMatchObject({ status: "confirmed", position: null });
    expect(join(id, "b")).toMatchObject({ status: "confirmed", position: null });
    expect(join(id, "c")).toMatchObject({ status: "waitlisted", position: 1 });
    expect(join(id, "d")).toMatchObject({ status: "waitlisted", position: 2 });

    const view = getEventView(db, id)!;
    expect(view.seatsLeft).toBe(0);
    expect(names(view.confirmed)).toEqual(["a", "b"]);
    expect(names(view.waitlist)).toEqual(["c", "d"]);
  });

  it("rejects the same email twice (case-insensitive) but allows rejoining after cancel", () => {
    const id = createEvent(db, { title: "Meetup", startsAt: future, capacity: 5 });
    const first = signUp(db, id, { name: "Ann", email: "ann@example.com", phone: "0901234567" });
    expect(signUp(db, id, { name: "Ann", email: " ANN@example.com ", phone: "0901234567" })).toEqual({ ok: false, error: "duplicate" });

    if (!first.ok) throw new Error("expected ok");
    cancel(db, first.token);
    expect(signUp(db, id, { name: "Ann", email: "ann@example.com", phone: "0901234567" })).toMatchObject({ ok: true });
  });

  it("refuses signups for past or unknown events", () => {
    const id = createEvent(db, { title: "Old", startsAt: new Date(Date.now() - 1000), capacity: 5 });
    expect(signUp(db, id, { name: "x", email: "x@example.com", phone: "0901234567" })).toEqual({ ok: false, error: "closed" });
    expect(signUp(db, "nope", { name: "x", email: "x@example.com", phone: "0901234567" })).toEqual({ ok: false, error: "not_found" });
  });
});

describe("cancel", () => {
  it("promotes the first person on the waitlist and moves everyone else up", () => {
    const id = createEvent(db, { title: "Meetup", startsAt: future, capacity: 1 });
    const a = join(id, "a");
    const b = join(id, "b");
    const c = join(id, "c");

    expect(cancel(db, a.token).ok).toBe(true);

    expect(getTicket(db, b.token)).toMatchObject({ status: "confirmed", position: null });
    expect(getTicket(db, c.token)).toMatchObject({ status: "waitlisted", position: 1 });
    expect(getTicket(db, a.token)).toMatchObject({ status: "cancelled" });
  });

  it("leaving the waitlist promotes nobody and keeps the order", () => {
    const id = createEvent(db, { title: "Meetup", startsAt: future, capacity: 1 });
    join(id, "a");
    const b = join(id, "b");
    const c = join(id, "c");

    expect(cancel(db, b.token)).toEqual({ ok: true, promotedId: null });
    const view = getEventView(db, id)!;
    expect(names(view.confirmed)).toEqual(["a"]);
    expect(getTicket(db, c.token)?.position).toBe(1);
  });

  it("is a no-op for an unknown token or a second cancel", () => {
    const id = createEvent(db, { title: "Meetup", startsAt: future, capacity: 1 });
    const a = join(id, "a");
    join(id, "b");
    expect(cancel(db, "not-a-real-token").ok).toBe(false);
    expect(cancel(db, a.token).ok).toBe(true);
    // A double submit must not cancel or promote anyone else.
    expect(cancel(db, a.token)).toEqual({ ok: false, promotedId: null });
    expect(names(getEventView(db, id)!.confirmed)).toEqual(["b"]);
  });
});

it("never overbooks and never leaves a seat empty while people wait (random sequence)", () => {
  const id = createEvent(db, { title: "Busy", startsAt: future, capacity: 3 });
  const tokens: string[] = [];
  let seed = 42;
  const rand = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;

  for (let step = 0; step < 300; step++) {
    if (tokens.length === 0 || rand() < 0.6) {
      tokens.push(join(id, `p${step}`).token);
    } else {
      cancel(db, tokens.splice(Math.floor(rand() * tokens.length), 1)[0]);
    }
    const v = getEventView(db, id)!;
    expect(v.confirmed.length).toBeLessThanOrEqual(3);
    if (v.waitlist.length > 0) expect(v.confirmed.length).toBe(3);
  }
});
