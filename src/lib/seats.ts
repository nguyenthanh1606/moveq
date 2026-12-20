// Domain logic: events, signups, waitlist and automatic promotion on cancel.
import crypto from "node:crypto";
import { all, one, type DB, type Exec } from "./db";

export type RegStatus = "confirmed" | "waitlisted" | "cancelled";

export type EventRow = { id: string; title: string; starts_at: string; capacity: number };
export type Attendee = { id: number; name: string };
export type EventView = {
  event: EventRow;
  confirmed: Attendee[];
  waitlist: Attendee[];
  seatsLeft: number;
  isPast: boolean;
};
export type Ticket = {
  event: EventRow;
  name: string;
  status: RegStatus;
  /** 1-based waitlist position, only when waitlisted. */
  position: number | null;
};

export type SignupResult =
  | { ok: true; token: string; status: "confirmed" | "waitlisted"; position: number | null }
  | { ok: false; error: "not_found" | "closed" | "duplicate" };

const hashToken = (token: string) => crypto.createHash("sha256").update(token).digest("hex");

function newEventId(title: string) {
  const slug = title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  const suffix = crypto.randomBytes(3).toString("hex");
  return slug ? `${slug}-${suffix}` : suffix;
}

export async function createEvent(db: DB, input: { title: string; startsAt: Date; capacity: number }): Promise<string> {
  const id = newEventId(input.title);
  await db.execute({
    sql: "INSERT INTO events (id, title, starts_at, capacity, created_at) VALUES (?, ?, ?, ?, ?)",
    args: [id, input.title, input.startsAt.toISOString(), input.capacity, new Date().toISOString()],
  });
  return id;
}

export type EventSummary = EventRow & { taken: number; waiting: number; firstNames: string[] };

export async function listEvents(db: DB): Promise<EventSummary[]> {
  const rows = await all<EventRow & { taken: number; waiting: number; names: string | null }>(
    db,
    `SELECT e.id, e.title, e.starts_at, e.capacity,
            COUNT(CASE WHEN r.status = 'confirmed' THEN 1 END)  AS taken,
            COUNT(CASE WHEN r.status = 'waitlisted' THEN 1 END) AS waiting,
            (SELECT group_concat(name, char(31)) FROM (
               SELECT name FROM registrations
               WHERE event_id = e.id AND status = 'confirmed' ORDER BY id LIMIT 3)) AS names
     FROM events e LEFT JOIN registrations r ON r.event_id = e.id
     GROUP BY e.id ORDER BY e.starts_at`,
  );
  return rows.map(({ names, ...e }) => ({
    id: e.id,
    title: e.title,
    starts_at: e.starts_at,
    capacity: e.capacity,
    taken: e.taken,
    waiting: e.waiting,
    firstNames: names ? names.split("\u001f") : [],
  }));
}

const findEvent = (db: Exec, id: string) =>
  one<EventRow>(db, "SELECT id, title, starts_at, capacity FROM events WHERE id = ?", [id]);

const attendees = (db: Exec, eventId: string, status: RegStatus) =>
  all<Attendee>(db, "SELECT id, name FROM registrations WHERE event_id = ? AND status = ? ORDER BY id", [
    eventId,
    status,
  ]);

async function waitlistPosition(db: Exec, eventId: string, regId: number) {
  const row = await one<{ n: number }>(
    db,
    "SELECT COUNT(*) AS n FROM registrations WHERE event_id = ? AND status = 'waitlisted' AND id <= ?",
    [eventId, regId],
  );
  return row?.n ?? 0;
}

export async function getEventView(db: DB, id: string, now = new Date()): Promise<EventView | null> {
  const event = await findEvent(db, id);
  if (!event) return null;
  const [confirmed, waitlist] = await Promise.all([
    attendees(db, id, "confirmed"),
    attendees(db, id, "waitlisted"),
  ]);
  return {
    event: plainEvent(event),
    confirmed: confirmed.map(plainAttendee),
    waitlist: waitlist.map(plainAttendee),
    seatsLeft: Math.max(0, event.capacity - confirmed.length),
    isPast: new Date(event.starts_at) <= now,
  };
}

// libSQL rows are array-like objects; copy to plain objects so they can cross into Client Components.
const plainEvent = (e: EventRow): EventRow => ({ id: e.id, title: e.title, starts_at: e.starts_at, capacity: e.capacity });
const plainAttendee = (a: Attendee): Attendee => ({ id: a.id, name: a.name });

/** Runs `fn` in a write transaction (BEGIN IMMEDIATE), committing on success and rolling back on throw. */
async function inWriteTx<T>(db: DB, fn: (tx: Exec) => Promise<T>): Promise<T> {
  const tx = await db.transaction("write");
  try {
    const result = await fn(tx);
    await tx.commit();
    return result;
  } finally {
    tx.close(); // rolls back if not committed
  }
}

/**
 * Confirms the attendee if a seat is free, otherwise appends them to the waitlist.
 * Runs as a write (IMMEDIATE) transaction so the seat count can't change between read and write,
 * even with several server instances writing to the same database.
 */
export async function signUp(
  db: DB,
  eventId: string,
  input: { name: string; email: string; phone: string },
  now = new Date(),
): Promise<SignupResult> {
  const email = input.email.trim().toLowerCase();
  const token = crypto.randomBytes(24).toString("base64url");

  return inWriteTx(db, async (tx): Promise<SignupResult> => {
    const event = await findEvent(tx, eventId);
    if (!event) return { ok: false, error: "not_found" };
    if (new Date(event.starts_at) <= now) return { ok: false, error: "closed" };

    const existing = await one(
      tx,
      "SELECT 1 FROM registrations WHERE event_id = ? AND email = ? AND status != 'cancelled'",
      [eventId, email],
    );
    if (existing) return { ok: false, error: "duplicate" };

    const taken = await one<{ taken: number }>(
      tx,
      "SELECT COUNT(*) AS taken FROM registrations WHERE event_id = ? AND status = 'confirmed'",
      [eventId],
    );
    const status = (taken?.taken ?? 0) < event.capacity ? "confirmed" : "waitlisted";
    const ts = now.toISOString();
    const { lastInsertRowid } = await tx.execute({
      sql: `INSERT INTO registrations (event_id, name, email, phone, status, token_hash, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [eventId, input.name.trim(), email, input.phone, status, hashToken(token), ts, ts],
    });

    const position = status === "waitlisted" ? await waitlistPosition(tx, eventId, Number(lastInsertRowid)) : null;
    return { ok: true, token, status, position };
  });
}

/**
 * Cancels the spot behind a ticket token. If a confirmed seat is freed, the earliest
 * waitlisted attendee is promoted in the same transaction. Cancelling twice is a no-op.
 */
export async function cancel(db: DB, token: string, now = new Date()): Promise<{ ok: boolean; promotedId: number | null }> {
  return inWriteTx(db, async (tx) => {
    const reg = await one<{ id: number; event_id: string; status: RegStatus }>(
      tx,
      "SELECT id, event_id, status FROM registrations WHERE token_hash = ?",
      [hashToken(token)],
    );
    if (!reg || reg.status === "cancelled") return { ok: false, promotedId: null };

    const ts = now.toISOString();
    await tx.execute({ sql: "UPDATE registrations SET status = 'cancelled', updated_at = ? WHERE id = ?", args: [ts, reg.id] });
    if (reg.status !== "confirmed") return { ok: true, promotedId: null };

    const next = await one<{ id: number }>(
      tx,
      "SELECT id FROM registrations WHERE event_id = ? AND status = 'waitlisted' ORDER BY id LIMIT 1",
      [reg.event_id],
    );
    if (next) {
      await tx.execute({ sql: "UPDATE registrations SET status = 'confirmed', updated_at = ? WHERE id = ?", args: [ts, next.id] });
    }
    return { ok: true, promotedId: next?.id ?? null };
  });
}

export async function getTicket(db: DB, token: string): Promise<Ticket | null> {
  const reg = await one<{ id: number; event_id: string; name: string; status: RegStatus }>(
    db,
    "SELECT id, event_id, name, status FROM registrations WHERE token_hash = ?",
    [hashToken(token)],
  );
  if (!reg) return null;
  const event = await findEvent(db, reg.event_id);
  if (!event) return null;
  return {
    event: plainEvent(event),
    name: reg.name,
    status: reg.status,
    position: reg.status === "waitlisted" ? await waitlistPosition(db, reg.event_id, reg.id) : null,
  };
}
