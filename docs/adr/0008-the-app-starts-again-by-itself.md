# 0008. An open app starts again on a new release by itself

- **Status:** accepted, 2026-12-27
- **Criteria:** A1, A2

## Context

A phone keeps an installed app in memory and gives it back without loading anything, for days. So a new release on the
server does not reach the screen until somebody closes the app, and nobody knows they should. The service worker does
not help: it looks for a newer app when a page loads, and here none does.

## Options

1. **The api says its release in every answer, and the page knows its own.** When the two differ, the app downloads the
   new one and starts again. It costs one header, on the requests the app makes for its report.
2. **The app asks the service worker** each time it comes back, and starts again the next time. One more request at
   every return, and the new release shows one opening late.
3. **A button, "there is a new version".** Clear, and one more thing to do for the person, at every release.

## Decision

Option 1. The build writes the commit in the page (`<meta name="release">`), and the answers under `/api` carry the
api's in `X-Release`. When they differ, the app:

- downloads the new release first, so the page it goes to is already on the phone, and waits for it 10 seconds at most;
- starts again on the same page, at the same height;
- never does it while somebody is touching the screen or a window is open: it looks again a minute later;
- tries once per release until the person comes back, so a server that says something odd cannot make it start over and
  over.

## Consequences

- The app asks for its report every time it comes back, and every minute while somebody looks at it: that is when it
  hears of a new release. The api only reads what it has already, so a request costs it 20 ms and 11 kB.
- One that comes back changes at once: 0.1 seconds on the machine that serves it, in Chrome and on a simulated iPhone,
  and 3 with a network too slow to give a page. One that stays open changes in a minute or two.
- What was being written in an open window is never lost. A page that one day lets somebody write outside a window has
  to say that it is busy too.
- An image whose page does not carry its commit is not built, and the smoke test checks that the page and the api say
  the same one.
