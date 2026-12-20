# Seats

A small event sign-up app: organizers create events with limited capacity, attendees sign up, a full
event puts new attendees on a waitlist, and when someone cancels the first person in line is promoted
automatically.

The UI takes cues from [Luma](https://luma.com): a two-column event page with a cover, a calendar date
chip and a "Registration" card, and a per-event accent color.

## Run it

Requires Node 20.9+.

```bash
npm install
npm run dev
```

Open http://localhost:3000 for the landing page, or /events for the list. On first start, the SQLite database is created at `data/seats.db` and
seeded with four events: one with seats left, one full with a waitlist, one mostly empty, and one in
the past. Delete the `data/` folder to start fresh.

```bash
npm test          # domain tests (Vitest)
npm run typecheck
```

### Try the main flow
1. Open **Sunday Run Club** (full). Sign up and you land on your ticket page showing your waitlist position.
2. **Create event** with capacity 1. Sign up as A (confirmed), then as B (waitlisted).
3. Open A's ticket link and **Cancel my seat**. B's ticket now says "You're in", and the event page shows B as going.

## Assumptions

- **No accounts.** Anyone can create an event, and anyone can sign up. Auth for organizers was out of scope for the time box.
- **Cancelling uses a private ticket link.** After signing up, each attendee gets a link (`/t/<token>`) where they can see their status and cancel. Without a login, this stops anyone else from cancelling someone's seat just by knowing their email. Only a SHA-256 hash of the token is stored.
- **One active sign-up per email per event**, compared case-insensitively. An attendee who cancels can sign up again but goes to the back of the line.
- **Waitlisted people can cancel too.** They leave the line and everyone behind them moves up. Only cancelling a *confirmed* seat promotes someone.
- **Promotion is instant and automatic.** The promoted attendee doesn't have to accept. They see it on their ticket page. There is no email notification.
- **Waitlist order is first come, first served**, by insertion order (an autoincrement id, not a timestamp, so two sign-ups in the same millisecond can't tie).
- **Sign-up asks for name, email and phone**, and all three are required. Phone accepts a Vietnamese local number (`0901 234 567`) or an international one (`+84 901 234 567`). Spaces, dots, dashes and parentheses are stripped before saving.
- **The public page shows names only**, never emails or phone numbers.
- **Sign-ups close when the event starts.** Past events stay visible and read-only.
- **Capacity can't be changed after creation**, and events can't be edited or deleted. This keeps the invariant simple: a seat only frees up through a cancellation.
- **Times use the server's timezone** for both input (`datetime-local`) and display. Set `APP_TIMEZONE` (e.g. `Asia/Ho_Chi_Minh`) to override it.

## Key decisions and trade-offs

- **Next.js (App Router) + server actions.** One codebase and one process. Forms work without client-side state, and there's no separate API to keep in sync. The trade-off: there's no public REST API, so another client couldn't use the same backend without adding one.
- **SQLite via `better-sqlite3`, raw SQL, no ORM.** There are two tables, and running the app needs nothing installed. The important part is that `better-sqlite3` is synchronous and every sign-up/cancel runs in a `BEGIN IMMEDIATE` transaction. Two requests can't both read "1 seat left" and both take it: within one process the transaction can't interleave, and across processes `IMMEDIATE` takes the write lock before the seat count is read. A Postgres version would use `SELECT … FOR UPDATE` on the event row.
- **The database enforces the rules as well as the code.** A partial unique index on `(event_id, email) WHERE status != 'cancelled'` blocks duplicate sign-ups even if application code has a bug. `CHECK` constraints cover capacity and status.
- **Cancelled rows are kept (soft status), not deleted**, so there's an audit trail and re-joining works.
- **One validator per form, used twice.** `src/lib/validate.ts` runs in the browser for instant feedback: a field is checked on blur, re-checked while you fix it, and an invalid submit is blocked. The same code runs again in the server action, which is the real trust boundary, so the client and server can't disagree.
- **Domain logic lives in `src/lib/seats.ts`** and takes the DB handle as an argument. The tests run against an in-memory SQLite database with the real schema, with no mocks.

## Tests and why these

`src/lib/seats.test.ts` targets the seat-allocation rules because a bug there is invisible in the UI but costly in real life: overbooking a room, or someone losing a seat they were promised.

- Confirm until full, then waitlist with the correct position.
- Cancel a confirmed seat → the **first** waitlisted person is promoted, and the rest move up.
- Leaving the waitlist promotes nobody and keeps the order.
- A double-submitted cancel, or an unknown token, changes nothing. This guards against a double click promoting two people.
- Duplicate email (case-insensitive) is rejected, and re-joining after cancel is allowed.
- No sign-ups on past or unknown events.
- **Invariant test:** 300 random sign-ups and cancels. After every step, confirmed ≤ capacity, and nobody is waiting while a seat is free.

`src/lib/validate.test.ts` covers every field rule: phone formats accepted and rejected, trimming and normalisation, past and far-future dates, and non-integer, zero and oversized capacity. It runs in both the browser and the server, so one bug there shows up in two places.

Not tested automatically: UI components. I checked them by hand in the browser.

## Extra feature: share with QR code

Every event card and event page has a **Share** button. It opens a dialog with the event link (one-click copy) and a QR code. I picked this because small events usually get promoted in person or on a printed poster, where scanning beats typing a URL. It's also cheap: one small dependency (`qrcode`) and no backend changes.

## Not done / next steps

- **Organizer accounts.** Today anyone can create events. Next would be magic-link auth, and an organizer view to edit, cancel or remove attendees.
- **Email:** confirmation with the ticket link, and a "you've been promoted" notice. Right now a lost ticket link can't be recovered: the duplicate-email check tells the user to use their link, but there's no way to resend it.
- **Rate limiting / bot protection** on sign-up, since it's an open form.
- **Editing capacity.** Raising it should promote from the waitlist, and lowering it needs a policy decision.
- **Timezones per event**, instead of the server timezone.
- **Promotion should probably be time-boxed** for real events ("confirm within 24h or it passes on"). The brief asks for automatic promotion, so I kept it instant.
- **Deployment:** SQLite on a single node is fine for this scale. For multiple instances, move to Postgres.

## Time spent

TODO: fill in actual time.

## AI usage notes

TODO: rewrite in your own words. Moments from this build:

1. **Dependency versions.** The first install pulled Next.js 15, and `npm audit` flagged a high-severity advisory for that range. It also picked TypeScript 7 by default, which Next's tooling doesn't target yet. I upgraded to Next 16 and pinned TypeScript 5 instead of accepting the defaults.
2. **Concurrency approach.** The obvious path was an ORM with an async "read count, then insert" transaction. On SQLite that can still interleave between connections unless the lock is taken up front. I switched to synchronous `better-sqlite3` with `BEGIN IMMEDIATE`, and backed it with a partial unique index so the database rejects duplicates on its own.
3. **Mobile layout.** The first event page used a square cover on all screen sizes. In the browser at 375px it pushed the registration form below the fold, so the cover is now 2:1 on mobile.

Checked by hand rather than trusted: the full sign-up → waitlist → cancel → promotion flow in a real browser, the case-insensitive duplicate check, and that the ticket page sends `noindex` and `no-referrer` so the token URL doesn't leak.

## Part 1 answers

See [ANSWERS.md](ANSWERS.md).
