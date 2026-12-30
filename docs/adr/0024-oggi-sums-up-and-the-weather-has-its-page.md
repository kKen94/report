# 0024. Oggi sums up, and the weather has a page of its own

- **Status:** accepted, 2026-12-30
- **Criteria:** D1, D2, D7, D8, N4

## Context

Oggi had all of the weather: under the sentence and the line there were the next twelve hours and the days of the week,
below the tiles of the other pages. It was long, and each detail more on the weather would have made it longer. A day of
the week had its two temperatures, and no way to know at what time it rains on Thursday.

The tiles said how much there was behind them, in small letters: twenty stories, four minutes. Who opens the app in the
morning wants to know which one to read.

## Options

Where the weather goes:

1. **It stays in Oggi,** which then is a page on the weather, with a few links to the others.
2. **On a sheet over Oggi.** No other page to make room for; but it has no address, and a tap beside it closes it.
3. **On a page of its own.** The bar at the bottom of a phone has five sections then, as many as fit on a narrow one.

What a tile says:

1. **How much there is.** It is always true, and says nothing one would do something about.
2. **The main thing there:** the next appointment, the nearest deadline, what does not work at home, one story.

Which story is the main one:

1. **The newest.** It is of whoever wrote last.
2. **The one the most sites tell.** Nobody has decided that it matters, but more than one has written about it, and a
   rule can count them.
3. **The one an AI says.** It waits for one at home ([0020](0020-what-an-ai-does-waits-for-one-at-home.md)).

## Decision

The weather has a page, Meteo, the second of the five sections. Oggi keeps the card with the sky, the sentence, the line
and what comes next; under it each tile says the main thing of its page in large letters, and opens it. The main story
is the one the most sites tell, and it is the first one on its page too. Without one it is the first of the turn, as
before ([0023](0023-the-days-gone-by-and-the-stories-to-keep.md)).

## Consequences

- The line of the day is on both pages. On Oggi the sentence follows the finger; on Meteo the temperature does, with the
  wind, what falls, the damp, the rays, the sun and the moon, and the hour stays there for five seconds, as there is
  more to read.
- A day opens on its hours, which on a phone begin at the one the sun rises in, with the ones before a scroll away, and
  on what there is to know: what falls and when, the wind, how it feels, the damp, the rays, the light. So do the days
  of a trip.
- Open-Meteo is asked for more of each hour, in the same call: how it feels, how much falls, the wind and where it comes
  from, the damp, the UV index. The stations put right how it feels as much as the temperature
  ([0015](0015-temperatures-put-right-by-the-stations-around.md)).
- The report has the hours of all of its seven days, where it had three, so it is twice as heavy: about 40 kB, and 30
  more for the next trip. It is text, which a proxy that compresses the answers makes nine times smaller.
- Two titles tell the same story when they share two words or more, of four letters at least, and those are half of what
  the shorter one says; a word that is rare that morning says more than one that is everywhere. It was tried on the
  feeds of 49 sites, on 17 mornings: on five of them a story was told by more than one site, and four times out of five
  it was the one to put first.
- A report kept on the phone by an older release has none of the new measures: Meteo shows what there is, and the rest
  comes with the next one.
