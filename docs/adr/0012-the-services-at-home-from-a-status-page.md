# 0012. The services at home come from a status page

- **Status:** accepted, 2026-12-28
- **Criteria:** H1, R1, W2

## Context

The page Casa says what is not working at home. Whoever has a server has something that watches it already, and here it
is [Uptime Kuma](https://github.com/louislam/uptime-kuma): it knows the addresses, it tries again before it says that a
service is down, and it sends its own alarms. It has no documented api: there is a login over a WebSocket, a page of
metrics behind a key, and the status pages, which are made to be read without a login.

## Options

1. **The api asks each service.** Nothing else is needed, but the addresses of the whole network would be in the
   configuration of an app that has little to do with them, and there would be two answers to the same question.
2. **The metrics, with a key.** Every monitor at once, with its address, and one more secret to keep. The groups and the
   names are the ones of whoever maintains the server, not of who reads the page.
3. **A status page.** It is where one chooses what to show, how to call it and how to group it. It carries no address
   and needs no key, and its two requests have kept their shape since version 1.23.

## Decision

Option 3. The configuration is one address, the one a browser opens, and each group of the page is a window of the
house: lit when nothing in it is down.

## Consequences

- What the page shows is decided in Uptime Kuma, without a release of report.
- The two requests are not a documented api: an answer of another shape stops in the integration, and the page says that
  nobody knows how home is.
- The status page gives the last 100 checks. When a service has been down for longer, the api remembers since when, as
  long as it runs.
- A monitor that is paused writes no more checks, and nothing in the answers says so. When the checks of a service have
  stopped the page says that nobody looks at it, and not that it is down, nor that it is well.
- Nothing is saved: after a restart the first look asks again, within a second.
- When Uptime Kuma itself does not answer, the page and the morning notice say so, and no window is lit.
- Whoever gets the alarms of Uptime Kuma on the phone may not need them twice. Without a status page nothing in the app
  asks for one: Casa is the page of the parcels alone, and while these are on hold too it has no tile, and waits with
  the rest ([0020](0020-what-an-ai-does-waits-for-one-at-home.md)).
