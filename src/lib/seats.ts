// Domain logic: events, signups, waitlist and automatic promotion on cancel.
import crypto from "node:crypto";
import type { DB } from "./db";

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

export function createEvent(db: DB, input: { title: string; startsAt: Date; capacity: number }): string {
  const id = newEventId(input.title);
  db.prepare("INSERT INTO events (id, title, starts_at, capacity, created_at) VALUES (?, ?, ?, ?, ?)").run(
    id,
    input.title,
    input.startsAt.toISOString(),
    input.capacity,
    new Date().toISOString(),
  );
  return id;
}

export type EventSummary = EventRow & { taken: number; waiting: number; firstNames: string[] };

export function listEvents(db: DB): EventSummary[] {
  const rows = db
    .prepare(
      `SELECT e.id, e.title, e.starts_at, e.capacity,
              COUNT(CASE WHEN r.status = 'confirmed' THEN 1 END)  AS taken,
              COUNT(CASE WHEN r.status = 'waitlisted' THEN 1 END) AS waiting,
              (SELECT group_concat(name, char(31)) FROM (
                 SELECT name FROM registrations
                 WHERE event_id = e.id AND status = 'confirmed' ORDER BY id LIMIT 3)) AS names
       FROM events e LEFT JOIN registrations r ON r.event_id = e.id
       GROUP BY e.id ORDER BY e.starts_at`,
    )
    .all() as (EventRow & { taken: number; waiting: number; names: string | null })[];
  return rows.map(({ names, ...e }) => ({ ...e, firstNames: names ? names.split("\u001f") : [] }));
}

function findEvent(db: DB, id: string) {
  return db.prepare("SELECT id, title, starts_at, capacity FROM events WHERE id = ?").get(id) as
    | EventRow
    | undefined;
}

function attendees(db: DB, eventId: string, status: RegStatus) {
  return db
    .prepare("SELECT id, name FROM registrations WHERE event_id = ? AND status = ? ORDER BY id")
    .all(eventId, status) as Attendee[];
}

function waitlistPosition(db: DB, eventId: string, regId: number) {
  const { n } = db
    .prepare("SELECT COUNT(*) AS n FROM registrations WHERE event_id = ? AND status = 'waitlisted' AND id <= ?")
    .get(eventId, regId) as { n: number };
  return n;
}

export function getEventView(db: DB, id: string, now = new Date()): EventView | null {
  const event = findEvent(db, id);
  if (!event) return null;
  const confirmed = attendees(db, id, "confirmed");
  return {
    event,
    confirmed,
    waitlist: attendees(db, id, "waitlisted"),
    seatsLeft: Math.max(0, event.capacity - confirmed.length),
    isPast: new Date(event.starts_at) <= now,
  };
}

/**
 * Confirms the attendee if a seat is free, otherwise appends them to the waitlist.
 * Runs as an IMMEDIATE transaction so the seat count can't change between read and write,
 * even with several processes writing to the same database file.
 */
export function signUp(
  db: DB,
  eventId: string,
  input: { name: string; email: string; phone: string },
  now = new Date(),
): SignupResult {
  const email = input.email.trim().toLowerCase();
  const token = crypto.randomBytes(24).toString("base64url");

  return db.transaction((): SignupResult => {
    const event = findEvent(db, eventId);
    if (!event) return { ok: false, error: "not_found" };
    if (new Date(event.starts_at) <= now) return { ok: false, error: "closed" };

    const existing = db
      .prepare("SELECT 1 FROM registrations WHERE event_id = ? AND email = ? AND status != 'cancelled'")
      .get(eventId, email);
    if (existing) return { ok: false, error: "duplicate" };

    const { taken } = db
      .prepare("SELECT COUNT(*) AS taken FROM registrations WHERE event_id = ? AND status = 'confirmed'")
      .get(eventId) as { taken: number };
    const status = taken < event.capacity ? "confirmed" : "waitlisted";
    const ts = now.toISOString();
    const { lastInsertRowid } = db
      .prepare(
        `INSERT INTO registrations (event_id, name, email, phone, status, token_hash, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(eventId, input.name.trim(), email, input.phone, status, hashToken(token), ts, ts);

    const position = status === "waitlisted" ? waitlistPosition(db, eventId, Number(lastInsertRowid)) : null;
    return { ok: true, token, status, position };
  }).immediate();
}

/**
 * Cancels the spot behind a ticket token. If a confirmed seat is freed, the earliest
 * waitlisted attendee is promoted in the same transaction. Cancelling twice is a no-op.
 */
export function cancel(db: DB, token: string, now = new Date()): { ok: boolean; promotedId: number | null } {
  return db.transaction(() => {
    const reg = db
      .prepare("SELECT id, event_id, status FROM registrations WHERE token_hash = ?")
      .get(hashToken(token)) as { id: number; event_id: string; status: RegStatus } | undefined;
    if (!reg || reg.status === "cancelled") return { ok: false, promotedId: null };

    const ts = now.toISOString();
    db.prepare("UPDATE registrations SET status = 'cancelled', updated_at = ? WHERE id = ?").run(ts, reg.id);
    if (reg.status !== "confirmed") return { ok: true, promotedId: null };

    const next = db
      .prepare("SELECT id FROM registrations WHERE event_id = ? AND status = 'waitlisted' ORDER BY id LIMIT 1")
      .get(reg.event_id) as { id: number } | undefined;
    if (next) {
      db.prepare("UPDATE registrations SET status = 'confirmed', updated_at = ? WHERE id = ?").run(ts, next.id);
    }
    return { ok: true, promotedId: next?.id ?? null };
  }).immediate();
}

export function getTicket(db: DB, token: string): Ticket | null {
  const reg = db
    .prepare("SELECT id, event_id, name, status FROM registrations WHERE token_hash = ?")
    .get(hashToken(token)) as { id: number; event_id: string; name: string; status: RegStatus } | undefined;
  if (!reg) return null;
  const event = findEvent(db, reg.event_id);
  if (!event) return null;
  return {
    event,
    name: reg.name,
    status: reg.status,
    position: reg.status === "waitlisted" ? waitlistPosition(db, reg.event_id, reg.id) : null,
  };
}
