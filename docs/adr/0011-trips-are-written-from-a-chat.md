# 0011. Trips are written from a chat, and their light is computed

- **Status:** accepted, 2026-12-28; on hold until there is an AI at home,
  [0020](0020-what-an-ai-does-waits-for-one-at-home.md)
- **Criteria:** T1, T2, P1, W1, W3

## Context

A trip is in booking mails, in notes and in the head of who leaves: a place, two dates, where to sleep, until when it
can be cancelled. The page Viaggi needs it in one shape, months ahead, and has to read well in a plane. A forecast
reaches a week, so on most days there is none for the days of the trip.

## Options

For writing a trip:

1. **A form in the app.** Many fields on a small screen, for something written a few times a year.
2. **Reading the bookings from the mail.** Nothing to write, but the app would hold a key to a mailbox, to find one mail
   in thousands, each site with a shape of its own.
3. **From a chat with Claude,** as the deadlines are: five more tools on the MCP server. Claude can read the mail or the
   notes with the permissions it already has, and gives the app the result alone.

For the sunrise and the sunset there:

1. **From Open-Meteo,** on the days it forecasts. Weeks before the trip there is nothing.
2. **Computed on the phone** from the day and the point on the map, with the short formula of
   [NOAA](https://gml.noaa.gov/grad/solcalc/calcdetails.html).

## Decision

- **The third way of writing.** The rules on the dates are in the api, and a wrong trip comes back to Claude with what
  is wrong. The answers carry the days of the week and the number of the nights, so a wrong date is seen in the chat. A
  trip told again keeps the stays that are not named again, since bookings are made one at a time; a stay that changes,
  or goes, is sent with the whole list of the stays.
- **The place of a trip is a town.** The point on the map of a country, or of a large island, is in its middle, often on
  a mountain: the weather there is nobody's. A country is not found, and Claude asks where they arrive.
- **The computed light.** Checked over a year against Open-Meteo in nine places, it is off by less than 3 minutes up to
  the 60th parallel and by less than 5 in Fairbanks; nearer to the poles, by tens of minutes only around the few days
  when the sun stops setting, or rising. On the days of the forecast its own hours win.

## Consequences

- Claude reads and writes the trips, with their notes: what is in them goes to who runs the chat. The appointments, the
  weather and the place stay out of its reach.
- The place of the next trip is asked of Open-Meteo once an hour, so Open-Meteo knows of it too.
- The forecasts are kept for places nobody has chosen: their table no longer refers to the one of the places.
- The page needs nothing but the report, which the phone keeps whole. Its light and its weather are of the next trip;
  the places to sleep and the last days to cancel are there for all of them.
- Checked by `api/__tests__/helpers/trip-rules.helper.spec.ts`, `api/__tests__/mcp/` and
  `client/src/__tests__/helpers/sun.helper.spec.ts`.
