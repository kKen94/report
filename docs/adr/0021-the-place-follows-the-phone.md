# 0021. The place follows the phone, for who wants it

- **Status:** accepted, 2026-12-28
- **Criteria:** P1, P2, P3, W3

## Context

The place of a report is chosen by its name, and the app did not ask where a person is
([0003](0003-every-hour-is-the-place-s.md)). Whoever moves has to remember to change it, and on the day they forget the
whole report is of somewhere else. The phone knows where it is, and can say it. Three things are to decide: when it says
it, how much of it is kept and goes outside, and what the place is called, because a phone says a point on the map and
no name.

## Options

When the phone says it:

1. **While the app is open,** after the person's yes: when it opens, and every ten minutes while it is in view. When
   they have gone by in the meantime, as soon as it comes back.
2. **Always.** No app on the web can. It takes one made for the phone alone, or a second app that sends the position to
   the server, which would then know every step.

What the place is called:

1. **[Photon](https://photon.komoot.io/),** which knows the names of OpenStreetMap. It asks for no key and for fair use,
   and promises nothing.
2. **[Nominatim](https://operations.osmfoundation.org/policies/nominatim/),** the service of the foundation behind those
   names. It asks apps not to send periodic requests.
3. **A list of towns inside the api.** Nobody is asked. It is large, and one more thing to keep up to date.
4. **No name.** The weather is right, and who reads it cannot tell whether the place is.

## Decision

The first of each. In the settings «Dove mi trovo» stands next to the places to choose from: with it the report goes
where that device is, and a place chosen by its name turns it off.

## Consequences

- **About a kilometre is all that is known.** The api rounds the point to a hundredth of a degree before it keeps it, or
  asks anybody about it. Open-Meteo, Meteo-Hub and Photon get the rounded one, and an assistant gets none.
- **Only the last point is kept.** The next one takes its place, and the forecast for the old one goes too. A copy of
  the database has the one of its night.
- A move of less than two kilometres is no move, so most times nobody outside is asked.
- **The morning notice is for the last place the app was opened in,** and the settings say so.
- The report is one for all the devices: the one that is followed moves it for the others too.
- The browser asks the person first, and an iPhone
  [keeps the yes for a day](https://bugs.webkit.org/show_bug.cgi?id=275479) unless its settings say yes for every site.
  Who says no is not asked again until they touch the button.
- When Photon does not answer, or knows no name, the place is «qui», and the next time it is asked again. When
  Open-Meteo does not say what time it is there, the report stays where it was.
- A reverse proxy that forbids `geolocation` in a `Permissions-Policy` takes the position away from the app.
