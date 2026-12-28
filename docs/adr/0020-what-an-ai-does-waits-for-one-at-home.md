# 0020. What an AI does waits for one at home

- **Status:** accepted, 2026-12-28
- **Criteria:** D3, R2, R3, W1, W3

## Context

The deadlines, the trips and the parcels are written by an assistant, a program with an AI that a person talks to,
through the MCP server ([0011](0011-trips-are-written-from-a-chat.md), [0014](0014-parcels-from-the-mails.md)). It can
choose the news too ([0013](0013-a-few-news-that-end.md)). The one it was tried with is a service: its account, its
price and its terms are somebody else's, and so are the computers that read where one sleeps and what one buys. The
pages of the money and of the health need an AI more than any other, and what they are about should not leave the house.

## Options

1. **The assistant of a service, now.** Everything works today, and half of the pages depend on it.
2. **Forms in the app.** No AI, and everything is written by hand, on a phone.
3. **An AI that runs at home,** on a computer of one's own. It takes a machine that can hold one, and until there is one
   those pages have nothing in them.

## Decision

Option 3, with the door left where it is. What needs no AI works by itself: the sentence of the day
([0004](0004-sentences-by-rules.md)), the agenda, when to leave, the services at home, and the news, which a rule picks.
What needs one is on hold, and says so.

- With an empty token the MCP server is off, and the report says that there is no assistant.
- Each page on hold has three parts: why it is, what it waits for, and what there will be in it. On the first page they
  are links at the end, out of the way of what works.
- What has been written before is shown in any case, and a page that has something in it is not on hold.
- Soldi and Salute have their page, their colour and their drawing, and nothing else.

## Consequences

- Whoever runs a report of their own can connect the assistant they like: with a token everything is there, and nothing
  asks which one it is.
- Until then what is due goes in the calendar, and the page says so.
- An empty token is a choice and no mistake: the api starts, its log says that the MCP server is off, and the smoke test
  passes and says the same.
- An AI at home does not open Soldi and Salute by itself: the decisions of [0009](0009-public-code-private-data.md) come
  first.
