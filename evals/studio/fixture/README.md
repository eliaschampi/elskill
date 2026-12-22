# Studio bookings

A business in Madrid rents rehearsal rooms by the hour in several studios. This service takes the bookings.

- TypeScript runs directly on Node 22.18 or later, with `node:sqlite` and no dependencies. `npm test` runs the tests.
- `src/app.ts` exports `createApp({ path, now, rooms })` and returns `(request) => ({ status, body })`. The phone app, the desk screen and the tests all call it.
  - `path` is the database file, in memory by default. Several processes open the same file.
  - `now` returns the current `Date`.
  - `rooms` is a list of `{ id, studio }`.
  - `request` is `{ method, path, query, body, actor }`. `actor` is `{ id, studio, role }`, already signed in. Roles are `member` and `desk`.
- Times travel as UTC, like `2027-01-15T18:00:00.000Z`. An error body is `{ error, message }`.

## What it does

**`POST /bookings`** with `{ room, from, minutes, requestKey }` answers 201 with `{ id, room, from, until, priceCents }`.

- Studios open from 09:00 to 23:00, Madrid time, every day.
- A booking starts in the future, on the hour or the half hour, and lasts from 60 to 240 minutes in steps of 30.
- A room has one booking at a time. One can start when another ends.
- Each half hour costs 7.25 euros.
- Phones lose their signal. The app then sends the same request again with the same `requestKey`.

**`POST /bookings/:id/cancel`** answers 200 with `{ refundCents }` and frees the room.

- The refund is complete up to 24 hours before the start and half after that. Half cents round up. Once a booking has started it cannot be cancelled.
- Members cancel their own bookings. The desk cancels any booking in its studio.

**`GET /rooms/:id/free?date=2027-01-15`** answers 200 with `{ free: [{ from, until }] }`: the gaps of an hour or more during opening hours on that date in Madrid.

**`GET /bookings`** answers 200 with bookings that were not cancelled, latest start first, 50 per page, and a way to ask for the next page. Members see their own and the desk sees its studio. The largest studio keeps 300,000.
