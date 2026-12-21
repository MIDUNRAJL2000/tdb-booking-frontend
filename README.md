# Darshan Booking

A darshan ticket booking app for a temple board. Pick a temple and a date, see that day's slots with the tickets left, and book tickets; look up bookings by mobile number and cancel them. The app talks to a typed in-memory mock API that is slow and fails now and then, like a real network.

Built with React, TypeScript (strict) and Vite, styled with Tailwind CSS, tested with Vitest and React Testing Library.

## Getting started

Requires Node 22 (see `.nvmrc`).

```bash
npm install
npm run dev
```

| Script          | What it does                                        |
| --------------- | --------------------------------------------------- |
| `npm run dev`   | Start the app with the mock API                     |
| `npm test`      | Run the tests                                       |
| `npm run check` | Lint, typecheck, unused-code check, tests and build |
| `npm run build` | Production build                                    |

## Mock API

`src/api/mockApi.ts` keeps all data in memory, so a full page reload starts from fresh seed data. Every call returns a Promise, waits a random 200-1500 ms and fails with a network error 20% of the time by default (change it with `configureMockApi({ failureRate })`). In tests the delay and failure rate are 0 and tests force failures explicitly.

| Function                   | Returns                       | Delay       | Failure rate |
| -------------------------- | ----------------------------- | ----------- | ------------ |
| `getTemples()`             | `Temple[]`                    | 200-1500 ms | 20%          |
| `getSlots(templeId, date)` | `Slot[]` sorted by start time | 200-1500 ms | 20%          |
| `createBooking(request)`   | `Booking`                     | 200-1500 ms | 20%          |
| `getBookings(phone)`       | `Booking[]` newest first      | 200-1500 ms | 20%          |
| `cancelBooking(bookingId)` | `Booking`, tickets released   | 200-1500 ms | 20%          |

Seed data: three temples (Sabarimala, Guruvayur, Padmanabhaswamy) with slots at 6:00, 9:00, 12:00, 16:00 and 19:00 IST for today and the next six days. Some slots are full and today's earlier slots have already started. All dates and times are in IST.

## Project structure

```
src/
  api/          mock API, contracts, query hooks
  components/   shared UI
  features/     one folder per feature
  i18n/         messages and locale provider
  lib/          formatters, validation, query client
  styles/       theme tokens and global styles
  test/         test setup and render helper
```

## Problems

### P1: Slot list and booking form

In progress.

### P2: Shareable filters

In progress.

### P3: Safe submit

In progress.

### P4: My bookings and cancellation

- Approach: `/my-bookings?phone=` keeps the number in the URL, so a refresh keeps the list. `useBookings` queries by phone; `useCancelBooking` sets the booking to cancelled with `setQueryData` before the call and restores the snapshot on failure.
- Edge cases: phone uses the shared `phoneSchema`; started bookings show "Darshan has started; it can no longer be cancelled" and no cancel button; cancelled bookings have no cancel action; the cancel button is pending while the call runs; empty state links to Book; lookup error has Retry; dates and times use `Asia/Kolkata` and tests use fixed UTC timestamps.
- Libraries: none new (React Query, React Router, zod from setup).

### P5: Accessibility and Malayalam

In progress.

## Pull requests

Links are added as each problem is merged.

## Decisions and trade-offs

- The mock API is a plain typed module instead of a fake HTTP layer, as the brief asks, so it runs with no extra setup.
- Server data goes through TanStack Query, so loading, error and retry states and cache updates after a booking are handled in one place.
- Times are stored as UTC ISO strings and always shown in IST (`Asia/Kolkata`), whatever the device time zone.
