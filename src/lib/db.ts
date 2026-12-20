// libSQL connection (local SQLite file in dev, Turso when deployed), schema and seed data for the Seats app.
import { createClient, type Client, type InArgs, type Transaction } from "@libsql/client";
import fs from "node:fs";
import path from "node:path";

export type DB = Client;
/** Anything that runs statements: the client itself or an open transaction. */
export type Exec = Client | Transaction;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS events (
  id         TEXT PRIMARY KEY,
  title      TEXT NOT NULL,
  starts_at  TEXT NOT NULL,
  capacity   INTEGER NOT NULL CHECK (capacity > 0),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS registrations (
  id         INTEGER PRIMARY KEY AUTOINCREMENT, -- insertion order = waitlist order
  event_id   TEXT NOT NULL REFERENCES events(id),
  name       TEXT NOT NULL,
  email      TEXT NOT NULL,                     -- stored trimmed + lowercased
  phone      TEXT NOT NULL,                     -- stored as digits with optional leading +
  status     TEXT NOT NULL CHECK (status IN ('confirmed', 'waitlisted', 'cancelled')),
  token_hash TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- One active signup per email per event; cancelled rows don't block re-joining.
CREATE UNIQUE INDEX IF NOT EXISTS one_active_signup
  ON registrations (event_id, email) WHERE status != 'cancelled';
CREATE INDEX IF NOT EXISTS registrations_by_event
  ON registrations (event_id, status, id);
`;

/** Rows typed by the caller; every query here reads columns from the schema above. */
export async function all<T>(db: Exec, sql: string, args: InArgs = []): Promise<T[]> {
  return (await db.execute({ sql, args })).rows as unknown as T[];
}

export async function one<T>(db: Exec, sql: string, args: InArgs = []): Promise<T | undefined> {
  return (await all<T>(db, sql, args))[0];
}

/** `url`: ":memory:", "file:path.db" or a Turso "libsql://…" URL. */
export async function openDb(url: string, authToken?: string): Promise<DB> {
  if (url.startsWith("file:")) fs.mkdirSync(path.dirname(url.slice("file:".length)), { recursive: true });
  const db = createClient({ url, authToken });
  await db.executeMultiple(SCHEMA);
  return db;
}

const globalForDb = globalThis as unknown as { seatsDb?: Promise<DB> };

/** App-wide client, reused across dev hot reloads. Seeds an empty database. */
export function getDb(): Promise<DB> {
  globalForDb.seatsDb ??= (async () => {
    const db = await openDb(
      process.env.TURSO_DATABASE_URL ?? `file:${path.join(process.cwd(), "data", "seats.db")}`,
      process.env.TURSO_AUTH_TOKEN,
    );
    await seedIfEmpty(db);
    return db;
  })().catch((e: unknown) => {
    globalForDb.seatsDb = undefined; // retry on the next request instead of caching the failure
    throw e;
  });
  return globalForDb.seatsDb;
}

async function seedIfEmpty(db: DB) {
  const row = await one<{ n: number }>(db, "SELECT COUNT(*) AS n FROM events");
  if (row && row.n > 0) return;

  const day = 24 * 60 * 60 * 1000;
  const at = (days: number, hour: number) => {
    const d = new Date(Date.now() + days * day);
    d.setHours(hour, 0, 0, 0);
    return d.toISOString();
  };
  const now = new Date().toISOString();
  const events = [
    { id: "design-crit-night", title: "Design Crit Night", starts_at: at(3, 19), capacity: 12, people: 7 },
    { id: "sunday-run-club", title: "Sunday Run Club: 5K by the River", starts_at: at(5, 6), capacity: 4, people: 7 },
    { id: "rust-for-ts-devs", title: "Rust for TypeScript Developers", starts_at: at(9, 18), capacity: 30, people: 3 },
    { id: "pho-and-product", title: "Phở & Product: Founders Breakfast", starts_at: at(-4, 8), capacity: 8, people: 8 },
  ];
  const names = ["Linh Tran", "Minh Pham", "An Nguyen", "Bao Le", "Chi Vo", "Duc Hoang", "Ha Do", "Khoa Bui"];

  // One batch = one transaction and one round trip to Turso. OR IGNORE: two cold starts may seed at once.
  await db.batch(
    events.flatMap((e) => [
      {
        sql: "INSERT OR IGNORE INTO events (id, title, starts_at, capacity, created_at) VALUES (?, ?, ?, ?, ?)",
        args: [e.id, e.title, e.starts_at, e.capacity, now],
      },
      ...Array.from({ length: e.people }, (_, i) => {
        const name = names[i % names.length];
        const email = `${name.split(" ")[0].toLowerCase()}.${e.id}@example.com`;
        const status = i < e.capacity ? "confirmed" : "waitlisted";
        // Seed tokens are never handed out, so these rows can't be cancelled from the UI.
        return {
          sql: `INSERT OR IGNORE INTO registrations (event_id, name, email, phone, status, token_hash, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          args: [e.id, name, email, `0900${100000 + i}`, status, `seed:${e.id}:${i}`, now, now],
        };
      }),
    ]),
    "write",
  );
}
