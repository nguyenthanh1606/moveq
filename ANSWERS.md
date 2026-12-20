# Part 1: Written answers

## 1. Describe a time the requirements were unclear. What did you do?

The Seats brief required cancellation but left open how an attendee would return to cancel without an account. I chose a personal ticket link that shows the attendee's current status and waitlist position. I also limited each email to one active registration per event. These assumptions kept the flow usable within the scope of the take-home project.

## 2. Tell us about a time AI-generated code was wrong or risky. How did you catch it and what did you do?

The AI-assisted draft proposed an asynchronous flow that counted seats and then inserted a registration. I traced the last-seat case and saw how two database connections could both read the same count before either insert completed. I changed the implementation to use an immediate SQLite transaction and kept promotion in the cancellation transaction. I checked the allocation rules with tests for capacity, promotion, repeated cancellation and a 300-step sequence of sign-ups and cancellations.

## 3. What is the fastest you have shipped something real? What did you choose to skip or defer to get there?

The quickest delivery I can document here is the Seats take-home prototype. The initial implementation and UI commits span about 52 minutes, while later deployment-related commits extend the full Git window to about 1 hour 35 minutes. These intervals do not measure hands-on time. I focused on event creation, sign-up, waitlisting and automatic promotion, and deferred accounts, notifications and event editing.

## 4. How do you keep quality high when AI makes it easy to produce a lot of code quickly?

I keep changes small enough to review against the brief and define the behavior that must stay true before accepting a suggestion. In Seats, that meant checking that confirmed registrations never exceed capacity and that the first waiting attendee is promoted when a seat opens. I run the tests and type checks, then inspect the changed behavior and the relevant UI states. I also record what remains untested so the next review has a clear starting point.

## Links

- Demo: [Seats live demo](https://moveq-rho.vercel.app/)
- GitHub: [Seats source repository](https://github.com/nguyenthanh1606/moveq)
- Project role: Full-stack implementation of the event, registration, waitlist and ticket flows.
