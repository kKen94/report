# 0019. A strong wind is told by its gusts

- **Status:** accepted, 2026-12-28
- **Criteria:** D1, D4, D6

## Context

The sentence of the day spoke of the rain, the snow and the fog, and never of the wind. By the sea, in the mountains and
in the north it is what decides whether one goes out: on a coast of the North Atlantic the gusts passed 62 km/h on 30 of
the 91 days of a winter, and in Florence on 7 days of a whole year. Open-Meteo gives two numbers for each hour, the mean
wind and the strongest gust.

## Options

1. **The mean wind,** which most bulletins speak of: in Italy
   [Emilia-Romagna](https://allertameteo.regione.emilia-romagna.it/aggiornamenti/-/asset_publisher/Nb5jHes0zyRl/blog/allerta-meteo-per-vento-come-funziona-e-come-viene-valutata)
   warns from 62 km/h of it, the 8 of Beaufort. On land it is rarely that high, while the gusts already take an
   umbrella, a branch or the door of a car.
2. **The gusts.** What one feels, and what other services warn of: the
   [German one](https://media.frag-den-staat.de/files/foi/17135/Warnkriterien_nach_Staerke_DWD2013.pdf) from 50 km/h,
   then from 65, 90, 105 and 120, and the
   [province of Bolzano](https://www.provincia.bz.it/sicurezza-protezione-civile/protezione-civile/downloads/Rischio_Vento_-_IT.pdf)
   from 50 and from 70.
3. **The warnings themselves.** The best ones, and each country has its own, in a shape of its own.

## Decision

Option 2, with three numbers, which are `WIND` in [constants.ts](../../api/src/constants.ts):

- **a strong wind begins with a gust of 62 km/h.** It is between the first two steps of the German service: at 50 the
  sentence would speak of the wind on many ordinary days;
- **it goes on while the gusts stay over 50,** so an hour that is a little quieter does not end it, only for it to begin
  again;
- **from 90 it is as grave as a storm or a snowfall.**

A wind can last for days, so how grave it is depends on the moment: what counts are the gusts still to come before
midnight or, once it is dark, before six in the morning.

One rule then chooses what the sentence is about, for the wind as for what falls. From the worst, the order is a storm,
the snow, a severe wind, the rain, a strong wind, the fog, a few drops. What is still to come goes first when it is
worse than what there is, which goes beside it: «Neve dalle 15. Intanto c’è vento forte», «Vento forte dalle 12 alle 19.
Intanto due gocce». If nothing worse is on its way, the sentence says until when it lasts. What begins after 20 waits
for the afternoon, unless it is a storm, the snow or a severe wind.

- The sentence and the morning notice say its hours, and its gusts to the ten: «Vento forte dalle 14 alle 18. Raffiche a
  90 all’ora». Before it begins they are the gusts until the next morning, and from then on all the ones to come.
- Under its title, the notice has every other strong wind of the day and, when the title is about the wind, what falls.
- In the app, the list of what comes next says when it begins and when it drops, and each of its hours has the gusts of
  its own, to the unit.
- The evening says «Domani vento forte» of a day with two hours of it between 7 and 21, or a single severe one. When
  that day is of rain only a severe one is said, and of a day of storms or snow neither is.

## Consequences

- When it rains and blows together, the sentence is about the rain, and the gusts take the place of the advice: an
  umbrella is not one.
- The sentence has room for two things. On a day with three, such as a rain, a snowfall after it and a wind, it says the
  worst one and what goes on in the meantime; the page has them all, hour by hour.
- It is a forecast, and not a warning. On the day of a warning, the one to listen to is who gives it.
- A forecast saved by an older release has no gusts: there is no wind until the next one, ten minutes later.
- Checked by the specs of `wind`, `headlines` and `notice-text` in `api/__tests__/helpers/`, on made-up days.
