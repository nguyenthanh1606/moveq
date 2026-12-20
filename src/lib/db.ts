// SQLite connection, schema and seed data for the Seats app.
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

export type DB = Database.Database;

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

export function openDb(file: string): DB {
  if (file !== ":memory:") fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");
  db.exec(SCHEMA);
  return db;
}

const globalForDb = globalThis as unknown as { seatsDb?: DB };

/** App-wide connection, reused across dev hot reloads. Seeds an empty database. */
export function getDb(): DB {
  if (!globalForDb.seatsDb) {
    const db = openDb(process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "seats.db"));
    seedIfEmpty(db);
    globalForDb.seatsDb = db;
  }
  return globalForDb.seatsDb;
}

function seedIfEmpty(db: DB) {
  const { n } = db.prepare("SELECT COUNT(*) AS n FROM events").get() as { n: number };
  if (n > 0) return;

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

  const insertEvent = db.prepare(
    "INSERT INTO events (id, title, starts_at, capacity, created_at) VALUES (?, ?, ?, ?, ?)",
  );
  const insertReg = db.prepare(
    `INSERT INTO registrations (event_id, name, email, phone, status, token_hash, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  db.transaction(() => {
    for (const e of events) {
      insertEvent.run(e.id, e.title, e.starts_at, e.capacity, now);
      for (let i = 0; i < e.people; i++) {
        const name = names[i % names.length];
        const email = `${name.split(" ")[0].toLowerCase()}.${e.id}@example.com`;
        const status = i < e.capacity ? "confirmed" : "waitlisted";
        // Seed tokens are never handed out, so these rows can't be cancelled from the UI.
        insertReg.run(e.id, name, email, `0900${100000 + i}`, status, `seed:${e.id}:${i}`, now, now);
      }
    }
  })();
}
