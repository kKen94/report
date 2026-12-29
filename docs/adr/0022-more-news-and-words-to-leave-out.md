# 0022. Twelve news at most, and words to leave out

- **Status:** accepted, 2026-12-28; they are twenty now, [0023](0023-the-days-gone-by-and-the-stories-to-keep.md)
- **Criteria:** N1, N2, W2

## Context

The news were five at most ([0013](0013-a-few-news-that-end.md)), and five are over before the coffee is: who reads them
every morning would like more of them, and none on what they do not care about. The topic written next to a site is of
the whole site, and a rule knows nothing else of a story, so a site on many things gives a story on any of them.

## Options

How many there are:

1. **Twelve.** A few minutes, and they still end.
2. **All of them.** That is a feed, and it has no end.

What to leave out:

1. **The site.** Right when most of what it gives is of no interest, and too much when one thing is not.
2. **Words, in the file of the sites.** A story that has one of them is not there.
3. **«Less of this», on a story.** The app would learn what somebody likes, by a rule that nobody can read.
4. **An AI.** It knows what a story is about, and it waits for one at home
   ([0020](0020-what-an-ai-does-waits-for-one-at-home.md)).

## Decision

Twelve at most, and words in the file of the sites, on lines that begin with `-`.

## Consequences

- A word is looked for in the title and in what the site says of the story, without regard to capitals and accents. It
  counts from its beginning, so `scherm` leaves out «scherma» and also «schermo»: the longer it is, the less it takes
  away. Two words that go together, such as `calcio mercato`, are one.
- It goes by the letters. A story on something that never says its name stays, and one that only mentions it goes.
- Neither the rules nor an assistant see what is left out.
- The day is gathered again as soon as the file is another, in its sites or in its words.
- The words say what somebody does not like, so they are in the file on the server, and never in the repository. When a
  line is wrong, the log says which one, and not what is on it.
- A release from before this one does not know such a line, and does not start with it. To go back to one, take those
  lines out first.
- The newspaper drawn on the page has a line for each story: from six on they are thinner.
