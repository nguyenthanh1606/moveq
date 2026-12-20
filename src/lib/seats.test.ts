// Tests for the seat-allocation rules: confirm vs waitlist, promotion order, and invariants.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { openDb, type DB } from "./db";
import { cancel, createEvent, getEventView, getTicket, signUp } from "./seats";

const future = new Date(Date.now() + 7 * 24 * 3600 * 1000);
let db: DB;

async function join(eventId: string, who: string) {
  const res = await signUp(db, eventId, { name: who, email: `${who}@example.com`, phone: "0901234567" });
  if (!res.ok) throw new Error(`signup failed for ${who}: ${res.error}`);
  return res;
}
const names = (list: { name: string }[]) => list.map((a) => a.name);

beforeEach(async () => {
  db = await openDb(":memory:");
});
afterEach(() => db.close());

describe("signUp", () => {
  it("confirms while seats are left, then waitlists with a position", async () => {
    const id = await createEvent(db, { title: "Meetup", startsAt: future, capacity: 2 });
    expect(await join(id, "a")).toMatchObject({ status: "confirmed", position: null });
    expect(await join(id, "b")).toMatchObject({ status: "confirmed", position: null });
    expect(await join(id, "c")).toMatchObject({ status: "waitlisted", position: 1 });
    expect(await join(id, "d")).toMatchObject({ status: "waitlisted", position: 2 });

    const view = (await getEventView(db, id))!;
    expect(view.seatsLeft).toBe(0);
    expect(names(view.confirmed)).toEqual(["a", "b"]);
    expect(names(view.waitlist)).toEqual(["c", "d"]);
  });

  it("rejects the same email twice (case-insensitive) but allows rejoining after cancel", async () => {
    const id = await createEvent(db, { title: "Meetup", startsAt: future, capacity: 5 });
    const first = await signUp(db, id, { name: "Ann", email: "ann@example.com", phone: "0901234567" });
    expect(await signUp(db, id, { name: "Ann", email: " ANN@example.com ", phone: "0901234567" })).toEqual({ ok: false, error: "duplicate" });

    if (!first.ok) throw new Error("expected ok");
    await cancel(db, first.token);
    expect(await signUp(db, id, { name: "Ann", email: "ann@example.com", phone: "0901234567" })).toMatchObject({ ok: true });
  });

  it("refuses signups for past or unknown events", async () => {
    const id = await createEvent(db, { title: "Old", startsAt: new Date(Date.now() - 1000), capacity: 5 });
    expect(await signUp(db, id, { name: "x", email: "x@example.com", phone: "0901234567" })).toEqual({ ok: false, error: "closed" });
    expect(await signUp(db, "nope", { name: "x", email: "x@example.com", phone: "0901234567" })).toEqual({ ok: false, error: "not_found" });
  });
});

describe("cancel", () => {
  it("promotes the first person on the waitlist and moves everyone else up", async () => {
    const id = await createEvent(db, { title: "Meetup", startsAt: future, capacity: 1 });
    const a = await join(id, "a");
    const b = await join(id, "b");
    const c = await join(id, "c");

    expect((await cancel(db, a.token)).ok).toBe(true);

    expect(await getTicket(db, b.token)).toMatchObject({ status: "confirmed", position: null });
    expect(await getTicket(db, c.token)).toMatchObject({ status: "waitlisted", position: 1 });
    expect(await getTicket(db, a.token)).toMatchObject({ status: "cancelled" });
  });

  it("leaving the waitlist promotes nobody and keeps the order", async () => {
    const id = await createEvent(db, { title: "Meetup", startsAt: future, capacity: 1 });
    await join(id, "a");
    const b = await join(id, "b");
    const c = await join(id, "c");

    expect(await cancel(db, b.token)).toEqual({ ok: true, promotedId: null });
    const view = (await getEventView(db, id))!;
    expect(names(view.confirmed)).toEqual(["a"]);
    expect((await getTicket(db, c.token))?.position).toBe(1);
  });

  it("is a no-op for an unknown token or a second cancel", async () => {
    const id = await createEvent(db, { title: "Meetup", startsAt: future, capacity: 1 });
    const a = await join(id, "a");
    await join(id, "b");
    expect((await cancel(db, "not-a-real-token")).ok).toBe(false);
    expect((await cancel(db, a.token)).ok).toBe(true);
    // A double submit must not cancel or promote anyone else.
    expect(await cancel(db, a.token)).toEqual({ ok: false, promotedId: null });
    expect(names((await getEventView(db, id))!.confirmed)).toEqual(["b"]);
  });
});

it("never overbooks and never leaves a seat empty while people wait (random sequence)", async () => {
  const id = await createEvent(db, { title: "Busy", startsAt: future, capacity: 3 });
  const tokens: string[] = [];
  let seed = 42;
  const rand = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;

  for (let step = 0; step < 300; step++) {
    if (tokens.length === 0 || rand() < 0.6) {
      tokens.push((await join(id, `p${step}`)).token);
    } else {
      await cancel(db, tokens.splice(Math.floor(rand() * tokens.length), 1)[0]);
    }
    const v = (await getEventView(db, id))!;
    expect(v.confirmed.length).toBeLessThanOrEqual(3);
    if (v.waitlist.length > 0) expect(v.confirmed.length).toBe(3);
  }
});
