# 0016. When to leave is asked to TomTom, by car and from home

- **Status:** accepted, 2026-12-28
- **Criteria:** D3, D5, W2, W3, M2

## Context

The agenda says when an appointment begins. What one needs to know before it is when to go out of the door, and that
depends on where one is, on how one goes, and on how the roads are at that hour. The calendars have the address, as
somebody has written it: «Trattoria da Anna, via Verdi 8».

## Options

1. **An open map, on the server.** Nobody else would know the addresses. The times would be the ones of empty roads, and
   there would be the map of a whole country to keep up to date.
2. **[TomTom](https://developer.tomtom.com/), with a key of one's own.** It finds an address, and says when to leave to
   be somewhere at an hour, with the traffic that is usual then and the one there is now. It is free for
   [20,000 requests a month](https://docs.tomtom.com/pricing) of each of the two kinds.
3. **The timetables of the buses and of the trains.** Each town publishes its own, or none.

## Decision

TomTom, by car. The key and the address one leaves from are two lines of a file on the server, and while the file is
empty nothing is asked and nothing is said.

- One leaves from home, or from the appointment before, when that one has an address, has begun by the time to be at the
  next and ends less than two hours earlier.
- To be there ten minutes before, to park. The hour is said to the five minutes, always before. When it is too late for
  that, it is the one they should have left at with the traffic there is now, and the page says that it is time to go.
- For the five nearest appointments of the next 24 hours, asked every hour, and every ten minutes in the last two hours
  before leaving.
- Only while the place of the report is within 40 km of home: on a trip one leaves from somewhere else.
- Of the appointments of a day, the app says the hour of the first one to move for, also while another goes on, or when
  one without a way to go, such as a call, begins before it.
- On the pages always; as a notice on the phone, ten minutes before, only for who switches it on. It is not a part of
  the morning one: some want to hear of the day and not be told to go, and the other way round.

## Consequences

- **TomTom gets the address of home, the ones of the next appointments and the hours.** Never their titles, and never
  where the phone is. Whoever does not want that leaves the file empty.
- **An address that is not understood has no hour to leave at.** An hour for the wrong street is worse than none, so
  what TomTom finds has to be a street or a house, within 150 km of home, and almost surely the one that was written: a
  town alone is not enough. A text without a number, or with a link in it, is not even asked for.
- No answer is saved: it is good for an hour at most, and lives in memory. When TomTom does not answer, the last hour it
  said stays. So it does when there is no way to be there in time any more, until its notice is due: then it is time to
  go.
- Five appointments ask for about 170 routes a day at most, 5,000 a month.
- Whoever goes by bus, by bicycle or on foot cannot use the hour: the page always says that it is by car.
- It has been tried on made-up answers, in the shape the documentation gives, and not with a true key yet. An answer of
  another shape stops in the integration: the log says so, and the page has no hour to leave at.
