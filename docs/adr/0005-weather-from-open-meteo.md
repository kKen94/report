# 0005. The weather comes from Open-Meteo, and the api asks for it

- **Status:** accepted, 2026-12-27; for who wants it, it gets about where the phone is,
  [0021](0021-the-place-follows-the-phone.md); the report has the hours of all the days now, on a page of their own,
  [0024](0024-oggi-sums-up-and-the-weather-has-its-page.md)
- **Criteria:** D1, D3, P2, W3, M2

## Context

The report needs the hours of the next three days and a week of days, anywhere in the world, with the sunrise and the
sunset. The place changes at a tap, and the page should follow at once.

## Options

1. **[Open-Meteo](https://open-meteo.com/), asked by the api.** No key and no account, the whole world, free for uses
   that are not commercial.
2. **The same, through another tool** that asks for it on a schedule and fills the database. Two systems to keep
   running, and the place lives in both.
3. **The national services.** Often better at home, each with its own format, and none for the next trip.
4. **A paid service.** A key to look after, and a cost.

## Decision

Option 1, every 10 minutes and as soon as the place changes. One integration knows how it is asked and how it answers;
the rest of the api sees hours, days and what the sky does.

## Consequences

- Open-Meteo gets the coordinates of a town, never those of the phone, and the names that are looked for.
- The page has a link to it next to the forecast: its licence, CC BY 4.0, asks for it. A use of the app that earns money
  needs one of its paid plans.
- When it does not answer, the last forecast stays, and the page says how old it is.
- It is a forecast for a point on a grid, so near the hills or the sea it can be a couple of degrees off. In Italy the
  weather stations around put it right ([0015](0015-temperatures-put-right-by-the-stations-around.md)).
