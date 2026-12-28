# 0015. The temperatures are put right by the stations around

- **Status:** accepted, 2026-12-28
- **Criteria:** D1, D3, W3, M2

## Context

A forecast is made for a point on a grid ([0005](0005-weather-from-open-meteo.md)): one hour in six, the temperature it
gives for now is off by more than two degrees. Meanwhile thousands of weather stations, the regions' and the
volunteers', measure how warm it is, and in Italy [Meteo-Hub](https://meteohub.agenziaitaliameteo.it/) gathers them for
everybody.

## Options

Each one tried on the same hours: eight days of December 2026, with 352 official stations in ten parts of Italy, each in
turn standing for the place, and hidden from the others.

| What says the temperature of now                  | Average error | Off by more than 2° |
| ------------------------------------------------- | ------------- | ------------------- |
| The forecast alone                                | 1.19°         | 17%                 |
| The average of five forecasts                     | 1.19°         | 18%                 |
| The measure of the nearest station                | 1.59°         | 26%                 |
| The forecast, put right by the stations around it | 0.96°         | 12%                 |

Under 300 metres, where most towns are, the last one goes from 1.15° to 0.88°.

## Decision

The last one. What a station measures is true of the point it is in; how wrong the forecast is there is much the same
all around. So the api looks at the 12 nearest stations within 25 km, and asks Open-Meteo what it said for each of them.
The average of the errors, where the near stations and the ones as high as the place count for more, is what the
forecast is put right by. One that says something else than all the others is left out, and with fewer than three
nothing changes.

How wrong the forecast is now says little of tomorrow, so the correction fades: after three hours the gain is less than
half, and after twelve it is nearly gone.

## Consequences

- **The page says it,** next to where the weather comes from, with how many stations they were and a link: their
  licence, CC BY, asks for the source.
- Only the temperatures change. Of the rain, a station knows what has already fallen.
- **Only in Italy, and just across its borders:** Meteo-Hub has no stations elsewhere, and there the forecast is as it
  was. It is asked all the same in the whole rectangle of map that Italy is in, as far as Zurich, Sarajevo and Tunis;
  beyond it nobody is asked. At the airports, the only stations with open data everywhere, there was little to gain.
- Meteo-Hub gets a square of 50 km around the town, and Open-Meteo the points of the stations. Both already had, or can
  work out, the town, and never where the phone is.
- Open-Meteo counts a request for each point: about 2,000 a day, of the 10,000 that are free.
- When the stations do not answer, the last correction holds for three hours while it fades, and then the forecast is
  alone. Each request may take three seconds, because somebody may be waiting for the place they have just chosen.
- Some stations say -273° when they are broken. One that is off by more than 10° is never believed, however many agree.
- The numbers are of a week in December, without a storm or a heat wave. A town whose forecast is already good gains
  little.
