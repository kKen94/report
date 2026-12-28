# 0003. Every hour is the one of the place

- **Status:** accepted, 2026-12-27; the place can now follow the phone, [0021](0021-the-place-follows-the-phone.md)
- **Criteria:** P1, P2

## Context

A report is read on trips too. There are three clocks: the server's, the phone's and the one of the place the report is
for. They agree at home and nowhere else, and a mistake shows only when it matters: a sunrise at midnight, an
appointment on the wrong day.

## Options

1. **The place's clock, everywhere.** The person chooses the place, and its time zone comes with it.
2. **The phone's clock.** Right most of the time, wrong until the phone finds a network after a flight, and unknown to
   the notice that leaves from the server.
3. **The server's clock.** Simple, and wrong on every trip.

## Decision

Option 1. A moment is kept and sent as an instant, in UTC. What today is, the day of an appointment, the day something
is due by, the hour of the notice and every hour on a page are read in the zone of the place chosen.

## Consequences

- Only one helper in the api and one in the client turn a moment into a day or an hour, and both take the zone: an
  architecture spec fails when another file does it.
- The tests run in the Asia/Kolkata zone, half an hour off the others, so an hour read on the machine's clock fails.
- A deadline is a day with no hour, `YYYY-MM-DD`, so that no zone moves it.
- After landing, the report is right once the place is changed: the app does not follow the person, and does not ask
  where they are.
