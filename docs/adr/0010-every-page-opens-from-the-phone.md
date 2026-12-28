# 0010. Every page opens from the phone

- **Status:** accepted, 2026-12-28
- **Criteria:** A1, A2

## Context

The first release asked the server for every page it opened, and used the copy on the phone when the server did not
answer in 3 seconds. That showed an expired login and a new release at once, but it made the opening depend on whatever
answered. Tried in a browser, with the app and the last report whole on the phone:

- a proxy with no app behind it, as while a release replaces the container, showed its own error instead of the app;
- the same proxy, when it answers 404, had Angular's service worker remove the app from the phone;
- on a weak line, after a release, the new page arrived and its scripts did not: a blank screen, for as long as they
  took;
- everywhere else the page waited for the server, to get what it already had.

## Options

1. **From the phone, always**, which is what Angular's service worker does when nothing is said. The login and a new
   release are seen a moment later, from the first answer of the api.
2. **From the server first, with the net mended:** errors that count as no answer, and within the 3 seconds also the
   files of a new release. The opening still waits for the server, and the rules on what is a good answer grow with
   every kind of proxy.

## Decision

Option 1. The app is there at once, with the last report, and what is new arrives while one reads.

- **The login:** the api's first answer is then a 401. The page says so and leads to the login, asking the server for
  itself (`?ngsw-bypass`).
- **A new release:** the first answer says it, and the app starts again on it
  ([0008](0008-the-app-starts-again-by-itself.md)).
- **The net:** our script around Angular's ([service-worker.js](../../client/public/service-worker.js)) takes an error
  in place of the list of a release's files for no answer, and opens from the phone what Angular's would leave to the
  network after a release that came down in part: the pages and their files, of the last release that is there whole.

## Consequences

- With an expired login the last report is on the screen, and entering again takes one more tap. It was already so for
  whoever comes back to an open app, which is what a phone does most of the time.
- A release is on the screen a second or two after the opening, not with it.
- A browser that opens the app for the first time has no copy yet, and gets every page from the server.
