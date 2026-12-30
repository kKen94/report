# 0023. Twenty news at most, the days gone by, and the stories to keep

- **Status:** accepted, 2026-12-29; the story the most sites tell goes before the turns,
  [0024](0024-oggi-sums-up-and-the-weather-has-its-page.md)
- **Criteria:** N1, N3, A1, W3

## Context

In the days after Christmas a page with sites on four topics had five stories, all of the same one. The rule took what
had come out since the day before, one topic after the other, and when a topic had nothing the others took its places
([0013](0013-a-few-news-that-end.md)). The sites on work and on the home write little on a holiday, and the ones on
anything at all never stop: the page was full, and of what nobody had asked for.

Who reads the page also wants more than twelve ([0022](0022-more-news-and-words-to-leave-out.md)), the ones of the days
before, and a way to keep a story for later.

## Options

When a topic has nothing new:

1. **Its places go to the others.** The page is full, of what writes the most.
2. **Its places stay empty.** The topics are the right ones, and on a holiday there is next to nothing.
3. **It has what is left of its week.** A story that was never on the page is new to who reads, as long as it says when
   it came out.

How far back one can go:

1. **Not at all,** as until now.
2. **Two weeks.** The api already keeps one, so as not to give a story twice.
3. **For ever.** An archive nobody reads, which only grows.

Where a story to keep goes:

1. **In the browser,** as what has been read is. Each device would have its own, and a new phone none.
2. **On the server, whole.** The same on every device, in the copies of the database too, and there when its day is not
   any more.
3. **In a service for reading later.** One more account, which learns what somebody reads.

## Decision

Twenty at most, and each topic has its turns: what is new first, then what is left of its week. The days of the last two
weeks can be opened, and a story that is saved is kept whole on the server until it is taken off.

## Consequences

- Tried on the feeds of 49 sites, as they were on 29 December 2026: on each of the five mornings from Christmas on there
  are twenty stories, five for each of the four topics. With the last day alone two of those mornings had fewer, 16 and
  14, and one of the topics had two.
- A topic has fewer only when its sites have nothing left of the week. Then its places go to the others, as before: a
  topic with two sites is a poor one on a holiday, and a site on anything at all gives stories on anything.
- Of a topic, the site that has given the fewest goes first: the one that writes every hour does not take all the turns.
- A story older than the day before says which day it is of, next to its topic.
- The page still ends. Its top, its drawing and the tile of Oggi speak of the last day alone, whatever day is open.
- The days gone by and the saved stories are not in the report: they are asked for when somebody opens them, so they
  need the network. Saving a story does not: it is a tick, and leaves as soon as it can.
- One that is taken off is remembered for a day, so a tap by mistake can be undone when its day is not there any more.
- What somebody saves says what they care about. It is in the database, and an assistant does not see it.
