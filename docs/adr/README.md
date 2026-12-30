# Architecture decisions (ADR)

An ADR (Architecture Decision Record) is one page per decision: the context, the options, the choice and the
consequences. It avoids reopening, or silently undoing, a choice whose reason has been lost.

- **The number never changes.** A decision that changes is not rewritten: a new one is written, and the old one becomes
  "superseded by NNNN".
- **Statuses:** _proposed_ (waiting for a yes), _accepted_, _on hold_ (accepted, and waiting for something else),
  _superseded by NNNN_, _rejected_.
- **The criteria** cited in the ADRs (D1, W2…) are the ones in
  [idea, criteria and constraints](../idea-criteria-constraints.md).

| No.                                                           | Decision                                                       | Status               |
| ------------------------------------------------------------- | -------------------------------------------------------------- | -------------------- |
| [0001](0001-the-same-base-as-menu.md)                         | The same base as menu, with its checks from the first commit   | accepted, 2026-12-27 |
| [0002](0002-who-gets-in.md)                                   | Who gets in: the proxy's login for the app, a token for Claude | accepted, 2026-12-27 |
| [0003](0003-every-hour-is-the-place-s.md)                     | Every hour is the one of the place                             | accepted, 2026-12-27 |
| [0004](0004-sentences-by-rules.md)                            | The sentences are written by rules, not by an AI               | accepted, 2026-12-27 |
| [0005](0005-weather-from-open-meteo.md)                       | The weather comes from Open-Meteo, and the api asks for it     | accepted, 2026-12-27 |
| [0006](0006-calendars-by-secret-address.md)                   | The appointments come from the calendars' secret addresses     | accepted, 2026-12-27 |
| [0007](0007-releases-reach-the-server.md)                     | Releases reach the server by themselves                        | accepted, 2026-12-27 |
| [0008](0008-the-app-starts-again-by-itself.md)                | An open app starts again on a new release by itself            | accepted, 2026-12-27 |
| [0009](0009-public-code-private-data.md)                      | The code is public, the data is not                            | accepted, 2026-12-27 |
| [0010](0010-every-page-opens-from-the-phone.md)               | Every page opens from the phone                                | accepted, 2026-12-28 |
| [0011](0011-trips-are-written-from-a-chat.md)                 | Trips are written from a chat, and their light is computed     | on hold, by 0020     |
| [0012](0012-the-services-at-home-from-a-status-page.md)       | The services at home come from a status page                   | accepted, 2026-12-28 |
| [0013](0013-a-few-news-that-end.md)                           | A few news a day, from the sites one reads                     | accepted, 2026-12-28 |
| [0014](0014-parcels-from-the-mails.md)                        | Parcels come from the mails, and Claude reads them             | on hold, by 0020     |
| [0015](0015-temperatures-put-right-by-the-stations-around.md) | The temperatures are put right by the stations around          | accepted, 2026-12-28 |
| [0016](0016-when-to-leave-by-car-from-home.md)                | When to leave is asked to TomTom, by car and from home         | accepted, 2026-12-28 |
| [0017](0017-what-there-is-to-eat-from-menu.md)                | What there is to eat comes from menu                           | superseded by 0018   |
| [0018](0018-what-there-is-to-eat-stays-in-menu.md)            | What there is to eat stays in menu                             | accepted, 2026-12-28 |
| [0019](0019-a-strong-wind-is-told-by-its-gusts.md)            | A strong wind is told by its gusts                             | accepted, 2026-12-28 |
| [0020](0020-what-an-ai-does-waits-for-one-at-home.md)         | What an AI does waits for one at home                          | accepted, 2026-12-28 |
| [0021](0021-the-place-follows-the-phone.md)                   | The place follows the phone, for who wants it                  | accepted, 2026-12-28 |
| [0022](0022-more-news-and-words-to-leave-out.md)              | Twelve news at most, and words to leave out                    | accepted, 2026-12-28 |
| [0023](0023-the-days-gone-by-and-the-stories-to-keep.md)      | Twenty news at most, the days gone by, and the stories to keep | accepted, 2026-12-29 |
| [0024](0024-oggi-sums-up-and-the-weather-has-its-page.md)     | Oggi sums up, and the weather has a page of its own            | accepted, 2026-12-30 |

The map of the modules, their dependencies and the folders are in [architecture](../architecture.md).

## Template for a new ADR

Copy it into the file `NNNN-short-title.md`, with the next number, and add a row to the table.

```markdown
# NNNN. Short title, as a sentence

- **Status:** proposed, YYYY-MM-DD
- **Criteria:** the ones the decision touches, for example D1, W2

## Context

The problem and what limits the choice, with numbers where there are any.

## Options

1. **The first,** with what it gives and what it costs.
2. **The second.**

## Decision

Option N, and why.

## Consequences

- What becomes easier, what becomes harder, and what checks that it holds.
```
