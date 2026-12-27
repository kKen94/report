# 0006. The appointments come from the calendars' secret addresses

- **Status:** accepted, 2026-12-27
- **Criteria:** R1, W2, W3

## Context

The appointments are already in a calendar, on the phone. The report has to show them, and there is no reason for it to
change them.

## Options

1. **The calendar's secret address,** an iCal file that Google Calendar and most others give. It only reads. Whoever has
   the address reads that calendar.
2. **The calendar's own API.** It can write too, which is more than is needed, and wants a project registered with the
   maker, a consent and tokens to renew.
3. **A calendar inside the app.** One more place to keep up to date by hand.

## Decision

Option 1: one address per line, in a file on the server that git never sees.

## Consequences

- The app cannot damage a calendar: it has no way to write in one.
- An address is a secret like a password. It is in its file alone: the database knows a calendar by a digest, the log by
  its line in the file, and no error shows it. If somebody sees it, the calendar gives a new one.
- A calendar that does not answer keeps the appointments it gave last, and the page names it.
- Repeated events, exceptions and time zones are read by a library, ical.js, and checked by the specs on made-up
  calendars.
