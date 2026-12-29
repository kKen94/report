# 0013. A few news a day, from the sites one reads

- **Status:** accepted, 2026-12-28; the choice of an AI is on hold until there is one at home,
  [0020](0020-what-an-ai-does-waits-for-one-at-home.md); they are more than five now,
  [0022](0022-more-news-and-words-to-leave-out.md); a topic that is silent keeps its places, and the days are kept for
  two weeks, [0023](0023-the-days-gone-by-and-the-stories-to-keep.md)
- **Criteria:** N1, R1, W1, W3

## Context

The page Notizie is read in the morning, and then it is over: that is what makes it different from a feed. Two things
are to decide, where the stories come from and who picks the few that are shown. Whoever writes a story is a stranger,
and both the app and Claude read what they write.

## Options

Where they come from:

1. **A service of news, with a key.** Big papers, one more account, and a limit on the free calls.
2. **A feed reader on the server.** It already knows the sites, and it is one more service to run and to keep up to
   date.
3. **The feeds of the sites one reads,** in a file on the server. Many sites still have one, and say in their pages
   where it is: of 23 known ones, tried from their address, 14 could be read.

Who picks them:

1. **Rules.** Always there, and they know nothing of who reads.
2. **An AI the api calls.** One more key and one more bill, and what somebody reads goes out every morning.
3. **Claude, from a chat,** with the tools of the MCP server. Good reasons and good summaries, on the days it is asked.

## Decision

The feeds, and rules that pick them, so there are always some; when Claude has a look, its choice takes their place.
There are five at most, one topic after the other, and never one that was there on another day.

## Consequences

- A site is asked once a day, from six in the morning on, with nothing that says who asks. The api asks the addresses in
  the file, and goes where those sites send it only on the same machine, or on another one of the web over HTTPS: a site
  that is not what it was any more cannot have it call a device of the home.
- What a site writes is text: it loses its formatting, it is cut, and its link opens a page of the web or it is left
  out. A few megabytes written on purpose could take all the memory there is, or hold the api for minutes: past a number
  of tags, or a few seconds, the site is one that does not answer. Claude is told that it is there to be read, and never
  something to do; and the most a story that tries can get is to be chosen, because the tools only list and choose the
  stories of the day.
- The tools show Claude which sites somebody reads, besides the deadlines and the trips.
- Which stories have been read is known to the browser alone, so each device has its own.
- A site that does not answer in the morning is not there that day. When none answers, they are asked again.
- A story is of the first day it was there, chosen or not. The ones of each day are kept for a week, and left out of the
  days after: neither the rules nor Claude can give one twice.
- A choice is for one day. Before six the stories are still the ones of the day before, and a choice among them would go
  away with them: it is refused, and Claude is told when to come back.
