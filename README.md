# Seats

[Live demo](https://moveq-rho.vercel.app/)

Seats is a small event sign-up app. Organizers create events with a fixed capacity, attendees reserve a seat or join the waitlist, and cancelling a confirmed seat automatically promotes the first person waiting.

## Setup

Use Node.js 22.12+ (22.x) or 24.x and npm. The app stores data with `@libsql/client`: a local SQLite file in development, Turso when deployed. Next.js also fetches Geist fonts from Google during development and production builds, so internet access is needed for that step.

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Use **Discover** to browse events and **Create event** to add one. After installation, `npm run dev` starts the app.

The first database access creates `data/seats.db` and seeds four events when the events table is empty. Data persists between restarts. To use another database, set `TURSO_DATABASE_URL` to a `file:` path or a Turso URL (with `TURSO_AUTH_TOKEN` for Turso).

```bash
TURSO_DATABASE_URL=file:data/demo.db npm run dev
```

### Deploy on Vercel

Vercel's disk does not keep data, so a deployment needs a Turso database. Set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` in the Vercel project (the Turso integration in the Vercel Marketplace adds both). The first request creates the tables and seeds the demo events.

For a production build, run `npm run build`, then `npm start`.

### Try the waitlist

1. Create a future event with capacity 1.
2. Register as A, then register as B with a different email. A is confirmed and B sees their waitlist position.
3. Open A's ticket and choose **Cancel my seat**. The dialog cancels automatically after five seconds unless you keep the ticket or close the dialog.
4. Open B's ticket again. It now shows a confirmed seat. Tickets created in the current browser also appear under **Your tickets** on Discover.

The seeded Sunday Run Club is already full. Seeded registrations have no ticket links available for cancellation, so use a new event to exercise the full flow.

### Time settings

Dates are stored as UTC instants. By default, display uses the server's local timezone. `APP_TIMEZONE` changes the display timezone, while the date-time form is interpreted using the local timezone of the browser and server during validation and submission. Keep those timezones aligned when testing. On macOS or Linux, for example,

```bash
TZ=Asia/Ho_Chi_Minh APP_TIMEZONE=Asia/Ho_Chi_Minh npm run dev
```

## Assumptions

- Anyone can create an event or register. There are no accounts.
- A registration requires a name, email and phone number. Phone input accepts a Vietnamese local number or an international number beginning with `+`. Formatting separators are removed.
- An email can have one active registration per event, ignoring case. After cancellation, the attendee can register again at the back of the line.
- The waitlist is first come, first served by insertion order. Leaving the waitlist does not promote anyone. Cancelling a confirmed seat promotes the earliest waiting attendee immediately.
- Each attendee receives a ticket link to view their status and cancel. Anyone with the link can cancel that ticket. The current browser also remembers recent tickets and hosted events.
- Registration closes when the event starts. Past events remain visible. Events cannot be edited or deleted, and capacity is fixed after creation.
- Calendar entries use a two-hour duration because the event form has no end time.

## Decisions and trade-offs

- **Next.js App Router and server actions** keep the UI and mutations in one application. There is no separate public API for other clients.
- **SQLite through libSQL** keeps local setup to a file, and the same code talks to Turso when deployed, so every serverless instance shares one database. Seat allocation and cancellation run in write (`BEGIN IMMEDIATE`) transactions so the count and update happen together. Each transaction takes several round trips to Turso, which adds tens of milliseconds to a sign-up.
- **Insertion order** gives the waitlist a stable order even when registrations arrive in the same millisecond. Cancelled registrations remain in the database, so a later registration gets a new place in line.
- **Shared form validation** gives immediate feedback in the browser and checks submitted values again on the server.
- **QR sharing and calendar export** help small events circulate in person. Event and ticket links can be shown as QR codes, and calendar entries are available through Google Calendar or an `.ics` download.

## Tests

```bash
npm test
npm run typecheck
```

The Vitest suite uses an in-memory libSQL database for seat allocation. It checks confirmation, waitlisting, duplicate emails, cancellation, promotion and repeated cancellation. A 300-step sequence checks that capacity is never exceeded and that a seat is never left free while people wait. These rules were prioritized because mistakes can give two people the same seat or leave a waiting attendee stranded.

Other tests cover form validation and calendar output. The UI does not have automated browser tests.

## Roadmap

All items below are planned. The current app covers the core sign-up and waitlist flow.

### Next

- [ ] Add email and phone sign-in, plus Google and Facebook OAuth for attendee and organizer accounts.
- [ ] Send confirmation, cancellation and promotion emails. Add in-app and push notifications for relevant event updates.
- [ ] Add event descriptions, organizer details, venue and schedule information. Show a **Coming soon** state before registration opens.
- [ ] Add Google Maps venue previews and directions.
- [ ] Let organizers edit or cancel events and manage attendees.

### Later

- [ ] Add an AI assistant for event discovery, introductions, support and ticket booking. Let attendees review booking details before confirming.
- [ ] Add AI-assisted event creation that produces an editable draft for the organizer to review before publishing.
- [ ] Explore recurring events, custom registration questions and RSVP opening and closing times.
- [ ] Explore ticket types, approval workflows and paid tickets.
- [ ] Add organizer QR check-in, attendance reports and attendee exports.
- [ ] Add browser tests for registration and cancellation. Use a shared database if deploying multiple application instances.

### Product references

The following public product documentation informed the roadmap.

- [Meetup event creation](https://help.meetup.com/hc/en-us/articles/39790436736525-Creating-an-event) describes recurring events, questions and RSVP settings.
- [Luma ticket types](https://help.luma.com/p/setting-up-ticket-types) describe ticket types, sales periods and approval.
- [Eventbrite features](https://www.eventbrite.com/organizer/features/all-features/) describe check-in, registration customization and reporting.

## Delivery workflow

1. **Brief analysis** — Identify the required event, sign-up, waitlist and cancellation flows. Record assumptions about open questions.
2. **Research** — Compare relevant event platforms and note ideas for the roadmap.
3. **Plan** — Prioritize the core flow, data rules and tests within the assessment time box.
4. **Mockup** — Sketch the event, registration and ticket states before refining the interface.
5. **Implementation and testing** — Build the flow and run the seat-allocation, validation and calendar tests.
6. **UI refinement** — Review narrow and wide layouts, dialog states and the Discover page.
7. **Review** — Check the implementation against the brief, run tests and type checks, and update the documentation.
8. **Publish** — Prepare the source and deployment instructions, then publish when a deployment target is available.

The Git history records implementation, tests and UI changes. Separate mockup files and the deployment timestamp are not recorded in Git. The live demo is linked above.

## Git time log

These are Git author timestamps on December 20, 2026, in UTC+7, through `6c94886` before this documentation update. The interval between the first and latest commits is **1 hour 34 minutes 43 seconds**. Commit intervals do not measure active work or prove when each workflow step began.

| Author time (UTC+7) | Elapsed from first commit | Commit | Recorded change |
| --- | --- | --- | --- |
| 19:32:05 | 00:00 | `81a81c5` | Set up Next.js + SQLite and seat allocation logic with tests |
| 19:35:36 | 03:31 | `e3bfb03` | Add event, sign-up and ticket pages with Luma-style layout |
| 19:36:13 | 04:08 | `155c90e` | Add README with assumptions, trade-offs and test rationale |
| 19:57:19 | 25:14 | `a102641` | Redesign home as a dated timeline, add share dialog with QR code |
| 19:57:19 | 25:14 | `1da881d` | Require phone at sign-up and validate every field on client and server |
| 19:59:42 | 27:37 | `d937657` | Add landing page with poster wall; move event list to /events |
| 20:03:28 | 31:23 | `871a29f` | Turn /events into a Discover page and follow the system dark theme |
| 20:08:21 | 36:16 | `dd0faf3` | Rebuild event page: themed background, status rows and sign-up dialog |
| 20:24:29 | 52:24 | `5fad198` | Show tickets in a popup, add to calendar, remember yours by cookie |
| 20:55:30 | 01:23:25 | `6e7cb0d` | Move storage to libSQL so the app can run on Vercel with Turso |
| 21:06:48 | 01:34:43 | `6c94886` | Ignore Vercel project link and local env files |

## AI usage notes

The earlier build notes record two changes to the initial approaches.

1. **Seat allocation.** The initial AI-assisted design considered an asynchronous ORM flow that read the seat count before inserting. Separate connections could both see the last available seat. The implementation uses an immediate SQLite transaction to keep the count and insertion together.
2. **Mobile layout.** The first AI-assisted layout used a square event cover that pushed registration down the page on a 375-pixel screen. The cover now uses a 2:1 ratio on small screens and remains square on larger screens.

The seat rules were checked with the automated tests above, including the repeated cancellation and capacity cases. The earlier notes also report a manual pass through sign-up, waitlisting, cancellation and promotion.

## Part 1

See [ANSWERS.md](./ANSWERS.md) for the written answers and source repository link.
