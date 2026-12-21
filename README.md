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

- Approach: `useTemples` and `useSlots(templeId, date)` (query key holds both) in `src/api/booking.ts`; the slot list shows IST start times and tickets left; picking a slot opens a react-hook-form + zod form whose ticket maximum is min(remaining, 10). A successful booking invalidates the slots query, so 10 left becomes 7 after booking 3.
- Edge cases: full and started slots are disabled with the reason; name trimmed (2-60), phone 10 digits starting 6-9; booking errors keep the values; a slot that fills before submit is rejected by the API, the error is shown and slots refetch; changing the date or temple clears the selected slot; skeleton, empty and error-with-Retry states for temples and slots.
- Libraries: react-hook-form and @hookform/resolvers for the form with the shared zod rules.

### P2: Shareable filters

- Approach: `useSelection` reads `?temple=<id>&date=YYYY-MM-DD` with `useSearchParams`. A user change pushes a history entry, so Back restores the previous selection; slots load through the `['slots', templeId, date]` query key, so a late response for an older selection never replaces the current one.
- Edge cases: an unknown temple falls back to the first temple and a malformed or out-of-range date (outside today to today + 6 in IST) falls back to today, both with replace so history stays clean; missing params are filled in the same way; the selected slot is cleared whenever the selection changes, including on Back.
- Libraries: none new (react-router was already in use).

### P3: Safe submit

- Approach: the form sends an `idempotencyKey` made once per attempt and reused on retries; a new key after success or when any value changes. The mock stores key -> booking and returns the saved booking for a repeated key. A ref guard stops same-tick double clicks; Book is disabled and a status region announces "Booking…" while pending.
- Edge cases: the mock fails a share of requests after saving the booking (`lostResponseShare`), so a retry is real and books once with tickets taken once; the same key with a different payload is rejected (`IDEMPOTENCY_CONFLICT`); failure before the save stores nothing.
- Libraries: none.

### P4: My bookings and cancellation

- Approach: `/my-bookings?phone=` keeps the number in the URL, so a refresh keeps the list. `useBookings` queries by phone; `useCancelBooking` sets the booking to cancelled with `setQueryData` before the call and restores the snapshot on failure.
- Edge cases: phone uses the shared `phoneSchema`; started bookings show "Darshan has started; it can no longer be cancelled" and no cancel button; cancelled bookings have no cancel action; the cancel button is pending while the call runs; empty state links to Book; lookup error has Retry; dates and times use `Asia/Kolkata` and tests use fixed UTC timestamps.
- Libraries: none new (React Query, React Router, zod from setup).

### P5: Accessibility and Malayalam

- Approach: `src/i18n/ml.ts` is typed as `Messages`, so every English key must have a Malayalam string; `LanguageSwitch` is a labelled button group in the header; `LocaleProvider` stores the choice in localStorage and sets `<html lang>`; dates and times use `en-IN` / `ml-IN` in IST. After a booking, focus moves to the success heading (tabIndex -1) inside the `<output>` status that holds the booking ID; booking errors are a `role="alert"`.
- Edge cases: slot button names read "12:00 pm, 10 left" instead of running together; field errors use `aria-describedby` and `aria-invalid`; 44 px targets and a visible focus ring on the switch.
- Libraries: none.

## Pull requests

- [P1: Add slot list and booking form](https://github.com/MIDUNRAJL2000/tdb-booking-frontend/pull/7)
- [P2: Keep temple and date in the URL](https://github.com/MIDUNRAJL2000/tdb-booking-frontend/pull/8)
- [P3: Prevent duplicate bookings on retry and double tap](https://github.com/MIDUNRAJL2000/tdb-booking-frontend/pull/9)
- [P4: Add my bookings with optimistic cancel](https://github.com/MIDUNRAJL2000/tdb-booking-frontend/pull/6)
- [P5: Add Malayalam language and keyboard accessible booking](https://github.com/MIDUNRAJL2000/tdb-booking-frontend/pull/10)

## Decisions and trade-offs

- The mock API is a plain typed module instead of a fake HTTP layer, as the brief asks, so it runs with no extra setup.
- Server data goes through TanStack Query, so loading, error and retry states and cache updates after a booking are handled in one place.
- Times are stored as UTC ISO strings and always shown in IST (`Asia/Kolkata`), whatever the device time zone.
